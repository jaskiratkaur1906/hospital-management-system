import { useState, useEffect, useCallback } from 'react';
import { getPatients, createPatient, updatePatient, deletePatient } from '../api/axios';
import { useToast } from '../components/Toast';

const EMPTY = { firstName:'', lastName:'', email:'', phone:'', dateOfBirth:'', gender:'MALE', address:'', bloodGroup:'', allergies:'' };

export default function Patients() {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [page, setPage]         = useState(0);
  const [total, setTotal]       = useState(0);
  const [modal, setModal]       = useState(null);   // null | 'create' | 'edit'
  const [form, setForm]         = useState(EMPTY);
  const [saving, setSaving]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPatients({ q: search || undefined, page, size: 10 });
      setPatients(res.data.data.content);
      setTotal(res.data.data.totalElements);
    } catch { toast('Failed to load patients', 'error'); }
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(EMPTY); setModal('create'); };
  const openEdit   = p => { setForm({ ...p, dateOfBirth: p.dateOfBirth || '' }); setModal('edit'); };
  const closeModal = () => { setModal(null); setForm(EMPTY); };

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      if (modal === 'create') {
        await createPatient(form);
        toast('Patient registered successfully');
      } else {
        await updatePatient(form.id, form);
        toast('Patient updated');
      }
      closeModal(); load();
    } catch (err) {
      toast(err.response?.data?.message || 'Save failed', 'error');
    } finally { setSaving(false); }
  };

  const deactivate = async id => {
    if (!confirm('Deactivate this patient?')) return;
    try { await deletePatient(id); toast('Patient deactivated'); load(); }
    catch { toast('Failed', 'error'); }
  };

  const ch = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Patients</h1>
          <p>{total} total patients registered</p>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <div className="search-bar">
            <span className="search-icon">⌕</span>
            <input placeholder="Search name, email, phone…" value={search}
              onChange={e => { setSearch(e.target.value); setPage(0); }} />
          </div>
          <button className="btn btn-primary" onClick={openCreate}>+ Register Patient</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? <div className="spinner" /> : patients.length === 0 ? (
          <div className="empty-state">
            <div className="icon">👥</div>
            <h3>No patients found</h3>
            <p>Register your first patient to get started</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th><th>Email</th><th>Phone</th>
                  <th>DOB</th><th>Gender</th><th>Blood</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.fullName}</strong></td>
                    <td style={{ color:'var(--text-sub)' }}>{p.email}</td>
                    <td>{p.phone}</td>
                    <td>{p.dateOfBirth}</td>
                    <td>{p.gender}</td>
                    <td><span className="badge badge-blue">{p.bloodGroup || '—'}</span></td>
                    <td>
                      <span className={`badge ${p.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => deactivate(p.id)}>✕</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > 10 && (
          <div style={{ padding:'16px 24px', display:'flex', justifyContent:'space-between', alignItems:'center', borderTop:'1px solid var(--gray-1)' }}>
            <span style={{ fontSize:13, color:'var(--text-sub)' }}>Page {page+1} of {Math.ceil(total/10)}</span>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn btn-ghost btn-sm" disabled={page===0} onClick={() => setPage(p=>p-1)}>← Prev</button>
              <button className="btn btn-ghost btn-sm" disabled={(page+1)*10>=total} onClick={() => setPage(p=>p+1)}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <h2>{modal==='create' ? 'Register Patient' : 'Edit Patient'}</h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>First Name *</label><input name="firstName" value={form.firstName} onChange={ch} required /></div>
                  <div className="field"><label>Last Name *</label><input name="lastName" value={form.lastName} onChange={ch} required /></div>
                </div>
                <div className="field"><label>Email *</label><input name="email" type="email" value={form.email} onChange={ch} required /></div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>Phone *</label><input name="phone" value={form.phone} onChange={ch} placeholder="+1xxxxxxxxxx" required /></div>
                  <div className="field"><label>Date of Birth *</label><input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={ch} required /></div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>Gender</label>
                    <select name="gender" value={form.gender} onChange={ch}>
                      <option value="MALE">Male</option><option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option><option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                    </select>
                  </div>
                  <div className="field"><label>Blood Group</label><input name="bloodGroup" value={form.bloodGroup} onChange={ch} placeholder="A+, B-, O+…" /></div>
                </div>
                <div className="field"><label>Address</label><input name="address" value={form.address} onChange={ch} /></div>
                <div className="field"><label>Allergies</label><input name="allergies" value={form.allergies} onChange={ch} placeholder="e.g. Penicillin, Peanuts" /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Patient'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
