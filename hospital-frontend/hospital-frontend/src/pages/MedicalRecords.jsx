import { useState, useEffect, useCallback } from 'react';
import { getPatients, getDoctors, createRecord, getPatientHistory } from '../api/axios';
import { useToast } from '../components/Toast';

const EMPTY = { patientId:'', doctorId:'', appointmentId:'', diagnosis:'', prescription:'', treatmentPlan:'', labResults:'', followUpRequired:false, followUpDate:'' };

export default function MedicalRecords() {
  const toast = useToast();
  const [records, setRecords]   = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const [patientId, setPatientId] = useState('');
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(EMPTY);
  const [saving, setSaving]     = useState(false);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    Promise.all([getPatients({size:100}), getDoctors({size:100})]).then(([p,d]) => {
      setPatients(p.data.data.content);
      setDoctors(d.data.data.content);
    });
  }, []);

  const loadHistory = useCallback(async () => {
    if (!patientId) { setRecords([]); return; }
    setLoading(true);
    try {
      const res = await getPatientHistory(patientId, { size:50 });
      setRecords(res.data.data.content);
    } catch { toast('Failed to load history', 'error'); }
    finally { setLoading(false); }
  }, [patientId]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const ch = e => setForm(f => ({ ...f, [e.target.name]: e.target.type==='checkbox' ? e.target.checked : e.target.value }));

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      await createRecord({ ...form, patientId:Number(form.patientId), doctorId:Number(form.doctorId),
        appointmentId: form.appointmentId ? Number(form.appointmentId) : null,
        followUpDate: form.followUpDate ? form.followUpDate+'T00:00:00' : null });
      toast('Medical record saved'); setModal(false); setForm(EMPTY); loadHistory();
    } catch (err) { toast(err.response?.data?.message||'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const fmt = dt => dt ? new Date(dt).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) : '—';
  const selectedPatient = patients.find(p => String(p.id) === String(patientId));

  return (
    <div>
      <div className="page-header">
        <div><h1>Patient History</h1><p>Medical records, diagnoses, and treatment history</p></div>
        <button data-testid="add-record-btn" className="btn btn-primary" onClick={() => setModal(true)}>+ Add Record</button>
      </div>

      {/* Patient selector */}
      <div className="card" style={{ marginBottom:20, padding:'16px 24px', display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
        <span style={{ fontSize:14, fontWeight:500, color:'var(--text-sub)', whiteSpace:'nowrap' }}>View history for:</span>
        <select data-testid="history-patient-select"
          style={{ padding:'9px 14px', borderRadius:'var(--radius-sm)', border:'1.5px solid var(--gray-1)', fontSize:14, minWidth:280, outline:'none', flex:1, maxWidth:380 }}
          value={patientId} onChange={e => setPatientId(e.target.value)}>
          <option value="">— Select a patient —</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.fullName} · {p.email}</option>)}
        </select>
        {selectedPatient && (
          <div style={{ display:'flex', gap:12 }}>
            {selectedPatient.bloodGroup && <span className="badge badge-blue">🩸 {selectedPatient.bloodGroup}</span>}
            {selectedPatient.allergies  && <span className="badge badge-red">⚠ {selectedPatient.allergies}</span>}
          </div>
        )}
      </div>

      {/* History */}
      {!patientId ? (
        <div className="card"><div className="empty-state"><div className="icon">📋</div><h3>Select a patient above</h3><p>View their complete medical history</p></div></div>
      ) : loading ? <div className="spinner" /> : records.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="icon">📋</div><h3>No records yet</h3><p>Add the first medical record for this patient</p></div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {records.map((r, i) => (
            <div key={r.id} data-testid={`record-${r.id}`} className="card"
              style={{ padding:0, overflow:'hidden', borderLeft: i===0 ? '3px solid var(--teal)' : '3px solid var(--gray-1)' }}>
              <div style={{ padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer' }}
                onClick={() => setExpanded(expanded===r.id ? null : r.id)}>
                <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:44, height:44, borderRadius:10,
                    background: i===0 ? 'var(--teal-glow)' : 'var(--gray-1)',
                    display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                    {i===0 ? '🩺' : '📋'}
                  </div>
                  <div>
                    <div style={{ fontWeight:700, fontSize:15 }}>{r.diagnosis}</div>
                    <div style={{ fontSize:12, color:'var(--text-sub)', marginTop:3 }}>
                      {fmt(r.visitDate)} &nbsp;·&nbsp; {r.doctorName}
                    </div>
                  </div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  {i===0 && <span className="badge badge-green">Latest</span>}
                  {r.followUpRequired && <span className="badge badge-amber">Follow-up needed</span>}
                  <span style={{ color:'var(--text-sub)' }}>{expanded===r.id ? '▲' : '▼'}</span>
                </div>
              </div>
              {expanded===r.id && (
                <div style={{ borderTop:'1px solid var(--gray-1)', padding:'16px 20px', background:'var(--off-white)' }}>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12 }}>
                    {[['💊 Prescription',r.prescription],['🗒️ Treatment Plan',r.treatmentPlan],
                      ['🔬 Lab Results',r.labResults],['📅 Follow-up',r.followUpDate?fmt(r.followUpDate):null]].map(([label,val])=>(
                      <div key={label} style={{ background:'white', padding:'12px', borderRadius:8, border:'1px solid var(--gray-1)' }}>
                        <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:6 }}>{label}</div>
                        <div style={{ fontSize:13, color:val?'var(--text-main)':'var(--gray-3)' }}>{val||'None recorded'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add record modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header"><h2>Add Medical Record</h2><button className="modal-close" onClick={() => setModal(false)}>×</button></div>
            <form onSubmit={save} data-testid="record-form">
              <div className="modal-body">
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  <div className="field"><label>Patient *</label>
                    <select data-testid="record-patient-select" name="patientId" value={form.patientId} onChange={ch} required>
                      <option value="">Select…</option>
                      {patients.map(p=><option key={p.id} value={p.id}>{p.fullName}</option>)}
                    </select>
                  </div>
                  <div className="field"><label>Doctor *</label>
                    <select data-testid="record-doctor-select" name="doctorId" value={form.doctorId} onChange={ch} required>
                      <option value="">Select…</option>
                      {doctors.map(d=><option key={d.id} value={d.id}>{d.fullName}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field"><label>Diagnosis *</label>
                  <input data-testid="record-diagnosis-input" name="diagnosis" value={form.diagnosis} onChange={ch} required placeholder="Primary diagnosis" />
                </div>
                <div className="field"><label>Prescription</label>
                  <input name="prescription" value={form.prescription} onChange={ch} placeholder="Medications prescribed…" />
                </div>
                <div className="field"><label>Treatment Plan</label>
                  <input name="treatmentPlan" value={form.treatmentPlan} onChange={ch} placeholder="Recommended treatment…" />
                </div>
                <div className="field"><label>Lab Results</label>
                  <input name="labResults" value={form.labResults} onChange={ch} placeholder="Test results…" />
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <input type="checkbox" name="followUpRequired" id="fu" checked={form.followUpRequired} onChange={ch} style={{ width:16, height:16 }} />
                  <label htmlFor="fu" style={{ fontSize:14, cursor:'pointer' }}>Follow-up required</label>
                  {form.followUpRequired && (
                    <input type="date" name="followUpDate" value={form.followUpDate} onChange={ch}
                      style={{ marginLeft:'auto', padding:'6px 10px', border:'1.5px solid var(--gray-1)', borderRadius:8, fontSize:13 }} />
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" data-testid="save-record-btn" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
