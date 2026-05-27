import { useState, useEffect, useCallback } from 'react';
import { getDoctors, createDoctor, updateDoctorStatus, getDoctorAvailability } from '../api/axios';
import { useToast } from '../components/Toast';

const DAYS = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];
const EMPTY = { firstName:'', lastName:'', email:'', phone:'', specialization:'', licenseNumber:'',
  yearsOfExperience:'', consultationFee:'', workStartTime:'09:00', workEndTime:'17:00', workingDays:[] };

function AvailabilityModal({ doctor, onClose }) {
  const [date, setDate]   = useState(new Date().toISOString().split('T')[0]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    try {
      const res = await getDoctorAvailability(doctor.id, date + 'T00:00:00');
      setSlots(res.data.data || []);
    } catch { toast('Could not load availability. Make sure working hours are set.', 'error'); setSlots([]); }
    finally { setLoading(false); }
  }, [doctor.id, date]);

  useEffect(() => { load(); }, [load]);

  const available = slots.filter(s => s.available);
  const booked    = slots.filter(s => !s.available);
  const fmt = t => new Date(t).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit', hour12:true });

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:580 }}>
        <div className="modal-header">
          <div>
            <h2>Doctor Availability</h2>
            <p style={{ fontSize:13, color:'var(--text-sub)', marginTop:2 }}>{doctor.fullName} — {doctor.specialization}</p>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {/* Date picker */}
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <label style={{ fontSize:13, fontWeight:600, color:'var(--text-sub)', whiteSpace:'nowrap' }}>Select date:</label>
            <input data-testid="availability-date-input" type="date" value={date}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => setDate(e.target.value)}
              style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none', flex:1 }} />
          </div>

          {/* Summary bar */}
          {slots.length > 0 && (
            <div style={{ display:'flex', gap:10 }}>
              <div style={{ flex:1, padding:'12px 16px', borderRadius:8, background:'#e6faf6', textAlign:'center' }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700, color:'var(--teal)' }}>{available.length}</div>
                <div style={{ fontSize:12, color:'var(--teal-dim)', fontWeight:600 }}>Available</div>
              </div>
              <div style={{ flex:1, padding:'12px 16px', borderRadius:8, background:'#fff0f0', textAlign:'center' }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700, color:'var(--coral)' }}>{booked.length}</div>
                <div style={{ fontSize:12, color:'#e05252', fontWeight:600 }}>Booked</div>
              </div>
              <div style={{ flex:1, padding:'12px 16px', borderRadius:8, background:'var(--gray-1)', textAlign:'center' }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700 }}>{slots.length}</div>
                <div style={{ fontSize:12, color:'var(--text-sub)', fontWeight:600 }}>Total Slots</div>
              </div>
            </div>
          )}

          {/* Slot grid */}
          {loading ? <div className="spinner" style={{ margin:'20px auto' }} /> : slots.length === 0 ? (
            <div style={{ textAlign:'center', padding:'24px', color:'var(--text-sub)', fontSize:14, background:'var(--off-white)', borderRadius:8 }}>
              No slots found. Make sure the doctor has working hours configured.
            </div>
          ) : (
            <div data-testid="availability-slots">
              <div style={{ fontSize:12, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>
                Time Slots for {new Date(date+'T12:00:00').toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(90px,1fr))', gap:8 }}>
                {slots.map(slot => (
                  <div key={slot.startTime} data-testid={`slot-${fmt(slot.startTime).replace(/\s/g,'')}`}
                    style={{
                      padding:'10px 8px', borderRadius:8, textAlign:'center',
                      border: slot.available ? '1.5px solid var(--teal)' : '1.5px solid #ffd5d5',
                      background: slot.available ? 'var(--teal-glow)' : '#fff8f8',
                      color: slot.available ? 'var(--teal-dim)' : '#e05252',
                    }}>
                    <div style={{ fontSize:13, fontWeight:700 }}>{fmt(slot.startTime)}</div>
                    <div style={{ fontSize:10, marginTop:3, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>
                      {slot.available ? '✓ Open' : '✕ Booked'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function Doctors() {
  const toast = useToast();
  const [doctors, setDoctors]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [spec, setSpec]         = useState('');
  const [page, setPage]         = useState(0);
  const [total, setTotal]       = useState(0);
  const [addModal, setAddModal] = useState(false);
  const [form, setForm]         = useState(EMPTY);
  const [saving, setSaving]     = useState(false);
  const [availDoctor, setAvailDoctor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDoctors({ specialization: spec||undefined, page, size:10 });
      setDoctors(res.data.data.content);
      setTotal(res.data.data.totalElements);
    } catch { toast('Failed to load doctors', 'error'); }
    finally { setLoading(false); }
  }, [spec, page]);

  useEffect(() => { load(); }, [load]);

  const ch = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const toggleDay = d => setForm(f => ({
    ...f, workingDays: f.workingDays.includes(d) ? f.workingDays.filter(x=>x!==d) : [...f.workingDays, d]
  }));

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      await createDoctor({ ...form, yearsOfExperience: Number(form.yearsOfExperience), consultationFee: Number(form.consultationFee) });
      toast('Doctor registered'); setAddModal(false); setForm(EMPTY); load();
    } catch (err) { toast(err.response?.data?.message||'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const toggleStatus = async (id, current) => {
    const next = current==='AVAILABLE' ? 'ON_LEAVE' : 'AVAILABLE';
    try { await updateDoctorStatus(id, next); toast('Status updated'); load(); }
    catch { toast('Failed', 'error'); }
  };

  const statusBadge = s => {
    const m = { AVAILABLE:'badge-green', ON_LEAVE:'badge-amber', INACTIVE:'badge-gray' };
    return <span className={`badge ${m[s]||'badge-gray'}`}>{s.replace('_',' ')}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Doctors</h1><p>{total} doctors registered</p></div>
        <div style={{ display:'flex', gap:10 }}>
          <div className="search-bar">
            <span className="search-icon">⌕</span>
            <input placeholder="Filter by specialization…" value={spec} onChange={e => { setSpec(e.target.value); setPage(0); }} />
          </div>
          <button className="btn btn-primary" data-testid="add-doctor-btn" onClick={() => setAddModal(true)}>+ Add Doctor</button>
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        {loading ? <div className="spinner" /> : doctors.length === 0 ? (
          <div className="empty-state"><div className="icon">🩺</div><h3>No doctors found</h3></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Specialization</th><th>Experience</th><th>Fee</th><th>Hours</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {doctors.map(d => (
                  <tr key={d.id} data-testid={`doctor-${d.id}`}>
                    <td><strong>{d.fullName}</strong><br/><span style={{ fontSize:11, color:'var(--text-sub)' }}>{d.email}</span></td>
                    <td><span className="badge badge-blue">{d.specialization}</span></td>
                    <td>{d.yearsOfExperience} yrs</td>
                    <td>${d.consultationFee}</td>
                    <td style={{ fontSize:12 }}>{d.workStartTime ? `${d.workStartTime}–${d.workEndTime}` : '—'}</td>
                    <td>{statusBadge(d.status)}</td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button data-testid={`availability-btn-${d.id}`} className="btn btn-ghost btn-sm"
                          onClick={() => setAvailDoctor(d)}>📅 Availability</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleStatus(d.id, d.status)}>
                          {d.status==='AVAILABLE' ? 'Set Leave' : 'Set Active'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > 10 && (
          <div style={{ padding:'14px 24px', display:'flex', justifyContent:'space-between', borderTop:'1px solid var(--gray-1)' }}>
            <span style={{ fontSize:13, color:'var(--text-sub)' }}>Page {page+1} of {Math.ceil(total/10)}</span>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn btn-ghost btn-sm" disabled={page===0} onClick={() => setPage(p=>p-1)}>← Prev</button>
              <button className="btn btn-ghost btn-sm" disabled={(page+1)*10>=total} onClick={() => setPage(p=>p+1)}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Availability modal */}
      {availDoctor && <AvailabilityModal doctor={availDoctor} onClose={() => setAvailDoctor(null)} />}

      {/* Add doctor modal */}
      {addModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setAddModal(false)}>
          <div className="modal">
            <div className="modal-header"><h2>Register Doctor</h2><button className="modal-close" onClick={() => setAddModal(false)}>×</button></div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>First Name *</label><input name="firstName" value={form.firstName} onChange={ch} required /></div>
                  <div className="field"><label>Last Name *</label><input name="lastName" value={form.lastName} onChange={ch} required /></div>
                </div>
                <div className="field"><label>Email *</label><input name="email" type="email" value={form.email} onChange={ch} required /></div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>Phone *</label><input name="phone" value={form.phone} onChange={ch} placeholder="+1xxxxxxxxxx" required /></div>
                  <div className="field"><label>Specialization *</label><input name="specialization" value={form.specialization} onChange={ch} required /></div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>License # *</label><input name="licenseNumber" value={form.licenseNumber} onChange={ch} required /></div>
                  <div className="field"><label>Fee ($)</label><input name="consultationFee" type="number" min="0" value={form.consultationFee} onChange={ch} /></div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16 }}>
                  <div className="field"><label>Experience (yrs)</label><input name="yearsOfExperience" type="number" min="0" value={form.yearsOfExperience} onChange={ch} /></div>
                  <div className="field"><label>Start Time</label><input name="workStartTime" type="time" value={form.workStartTime} onChange={ch} /></div>
                  <div className="field"><label>End Time</label><input name="workEndTime" type="time" value={form.workEndTime} onChange={ch} /></div>
                </div>
                <div>
                  <label style={{ fontSize:13, fontWeight:500, color:'var(--text-sub)', display:'block', marginBottom:8 }}>Working Days</label>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                    {DAYS.map(d => (
                      <button key={d} type="button" onClick={() => toggleDay(d)}
                        style={{ padding:'5px 12px', borderRadius:99, fontSize:12, fontWeight:600, cursor:'pointer', transition:'all 0.15s',
                          border: form.workingDays.includes(d) ? '1.5px solid var(--teal)' : '1.5px solid var(--gray-1)',
                          background: form.workingDays.includes(d) ? 'var(--teal-glow)' : 'white',
                          color: form.workingDays.includes(d) ? 'var(--teal)' : 'var(--text-sub)' }}>
                        {d.slice(0,3)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Register Doctor'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
