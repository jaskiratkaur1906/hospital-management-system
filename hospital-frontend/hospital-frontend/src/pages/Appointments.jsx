import { useState, useEffect, useCallback } from 'react';
import { getDoctors, getPatients, bookAppointment, cancelAppointment,
         completeAppointment, getPatientAppts, getDoctorAvailability } from '../api/axios';
import { useToast } from '../components/Toast';

const STATUS_BADGE = {
  SCHEDULED:'badge-blue', CONFIRMED:'badge-green', COMPLETED:'badge-green',
  CANCELLED:'badge-red',  NO_SHOW:'badge-gray'
};
const TYPES = ['GENERAL_CHECKUP','CONSULTATION','FOLLOW_UP','EMERGENCY','SPECIALIST'];

// ── Slot grid shown after selecting doctor + date ─────────
function SlotPicker({ doctorId, date, onSelect, selectedSlot }) {
  const [slots, setSlots]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (!doctorId || !date) return;
    setLoading(true); setError('');
    const iso = date + 'T00:00:00';
    getDoctorAvailability(doctorId, iso)
      .then(r => setSlots(r.data.data || []))
      .catch(() => setError('Could not load slots. Make sure doctor has working hours set.'))
      .finally(() => setLoading(false));
  }, [doctorId, date]);

  if (!doctorId || !date) return null;
  if (loading) return <div style={{ padding:'12px 0', color:'var(--text-sub)', fontSize:13 }}>Loading available slots…</div>;
  if (error)   return <div style={{ padding:'10px', background:'#fff0f0', borderRadius:8, fontSize:13, color:'var(--coral)' }}>{error}</div>;
  if (!slots.length) return <div style={{ padding:'10px', background:'var(--gray-1)', borderRadius:8, fontSize:13, color:'var(--text-sub)' }}>No slots found for this date.</div>;

  const available = slots.filter(s => s.available);
  const booked    = slots.filter(s => !s.available);

  return (
    <div data-testid="slot-picker">
      <div style={{ fontSize:13, fontWeight:600, color:'var(--text-sub)', marginBottom:10 }}>
        Available slots — <span style={{ color:'var(--teal)' }}>{available.length} open</span>
        {booked.length > 0 && <span style={{ color:'var(--coral)', marginLeft:8 }}>{booked.length} booked</span>}
      </div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
        {slots.map(slot => {
          const time  = new Date(slot.startTime).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit', hour12:true });
          const isSelected = selectedSlot === slot.startTime;
          return (
            <button key={slot.startTime} type="button"
              data-testid={`slot-${time.replace(/\s/g,'')}`}
              disabled={!slot.available}
              onClick={() => slot.available && onSelect(slot.startTime)}
              style={{
                padding:'7px 14px', borderRadius:8, fontSize:13, fontWeight:600,
                border: isSelected ? '2px solid var(--teal)' : '1.5px solid var(--gray-1)',
                background: isSelected ? 'var(--teal)' : slot.available ? 'white' : '#f8f8f8',
                color: isSelected ? 'var(--navy)' : slot.available ? 'var(--text-main)' : 'var(--gray-3)',
                cursor: slot.available ? 'pointer' : 'not-allowed',
                textDecoration: !slot.available ? 'line-through' : 'none',
                transition:'all 0.15s',
              }}>
              {time}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Appointments() {
  const toast = useToast();
  const [appts, setAppts]       = useState([]);
  const [doctors, setDoctors]   = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [filterPatientId, setFilterPatientId] = useState('');
  const [modal, setModal]       = useState(false);
  const [cancelId, setCancelId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [completeId, setCompleteId] = useState(null);
  const [completeNotes, setCompleteNotes] = useState('');
  const [saving, setSaving]     = useState(false);

  // Booking form state
  const [bPatient, setBPatient] = useState('');
  const [bDoctor,  setBDoctor]  = useState('');
  const [bDate,    setBDate]    = useState('');
  const [bSlot,    setBSlot]    = useState('');
  const [bType,    setBType]    = useState('GENERAL_CHECKUP');
  const [bReason,  setBReason]  = useState('');

  useEffect(() => {
    Promise.all([getDoctors({ size:100 }), getPatients({ size:100 })]).then(([d,p]) => {
      setDoctors(d.data.data.content);
      setPatients(p.data.data.content);
    });
  }, []);

  const loadAppts = useCallback(async (pid) => {
    if (!pid) { setAppts([]); return; }
    setLoading(true);
    try {
      const res = await getPatientAppts(pid, { size:50, sortBy:'appointmentTime', sortDir:'desc' });
      setAppts(res.data.data.content);
    } catch { toast('Failed to load appointments', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAppts(filterPatientId); }, [filterPatientId]);

  const resetBooking = () => {
    setBPatient(''); setBDoctor(''); setBDate(''); setBSlot(''); setBType('GENERAL_CHECKUP'); setBReason('');
  };

  const book = async e => {
    e.preventDefault();
    if (!bSlot) { toast('Please select a time slot', 'error'); return; }
    setSaving(true);
    try {
      await bookAppointment({
        patientId: Number(bPatient), doctorId: Number(bDoctor),
        appointmentTime: bSlot.replace('Z','').split('.')[0],
        type: bType, reason: bReason,
      });
      toast('Appointment booked successfully!');
      setModal(false); resetBooking();
      if (filterPatientId === bPatient) loadAppts(bPatient);
    } catch (err) {
      toast(err.response?.data?.message || 'Booking failed', 'error');
    } finally { setSaving(false); }
  };

  const doCancel = async () => {
    if (!cancelReason.trim()) return;
    try {
      await cancelAppointment(cancelId, { reason: cancelReason });
      toast('Appointment cancelled');
      setCancelId(null); setCancelReason('');
      loadAppts(filterPatientId);
    } catch { toast('Failed to cancel', 'error'); }
  };

  const doComplete = async () => {
    if (!completeNotes.trim()) return;
    try {
      await completeAppointment(completeId, { notes: completeNotes });
      toast('Appointment completed');
      setCompleteId(null); setCompleteNotes('');
      loadAppts(filterPatientId);
    } catch { toast('Failed', 'error'); }
  };

  const fmt = dt => dt ? new Date(dt).toLocaleString('en-US', {
    weekday:'short', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'
  }) : '—';

  const upcoming = appts.filter(a => ['SCHEDULED','CONFIRMED'].includes(a.status));
  const past     = appts.filter(a => !['SCHEDULED','CONFIRMED'].includes(a.status));

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div><h1>Appointments</h1><p>Book, manage, and track patient appointments</p></div>
        <button className="btn btn-primary" data-testid="book-appointment-btn" onClick={() => { resetBooking(); setModal(true); }}>
          + Book Appointment
        </button>
      </div>

      {/* Patient filter */}
      <div className="card" style={{ marginBottom:20, padding:'16px 24px', display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
        <span style={{ fontSize:14, fontWeight:500, color:'var(--text-sub)', whiteSpace:'nowrap' }}>View appointments for:</span>
        <select data-testid="filter-patient-select"
          style={{ padding:'9px 14px', borderRadius:'var(--radius-sm)', border:'1.5px solid var(--gray-1)', fontSize:14, minWidth:260, outline:'none', flex:1, maxWidth:360 }}
          value={filterPatientId} onChange={e => setFilterPatientId(e.target.value)}>
          <option value="">— Select a patient —</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.fullName} · {p.email}</option>)}
        </select>
        {filterPatientId && (
          <span style={{ fontSize:13, color:'var(--text-sub)' }}>
            {appts.length} total · <span style={{ color:'var(--teal)', fontWeight:600 }}>{upcoming.length} upcoming</span>
          </span>
        )}
      </div>

      {/* Appointments list */}
      {!filterPatientId ? (
        <div className="card">
          <div className="empty-state"><div className="icon">📅</div><h3>Select a patient above</h3><p>Choose a patient to view their appointments</p></div>
        </div>
      ) : loading ? <div className="spinner" /> : appts.length === 0 ? (
        <div className="card">
          <div className="empty-state"><div className="icon">📅</div><h3>No appointments found</h3><p>Book the first appointment for this patient</p></div>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <div style={{ marginBottom:24 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-sub)', marginBottom:12 }}>Upcoming</div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {upcoming.map(a => (
                  <div key={a.id} data-testid={`appt-${a.id}`} className="card"
                    style={{ padding:'16px 20px', display:'flex', alignItems:'center', gap:16, borderLeft:'3px solid var(--teal)' }}>
                    <div style={{ width:46, height:46, borderRadius:10, background:'var(--teal-glow)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>📅</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:15 }}>{a.doctorName}</div>
                      <div style={{ fontSize:13, color:'var(--text-sub)', marginTop:2 }}>{a.doctorSpecialization} · {fmt(a.appointmentTime)}</div>
                      {a.reason && <div style={{ fontSize:12, color:'var(--text-sub)', marginTop:4, fontStyle:'italic' }}>"{a.reason}"</div>}
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
                      <span className={`badge ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                      <div style={{ display:'flex', gap:6 }}>
                        <button data-testid={`complete-btn-${a.id}`} className="btn btn-ghost btn-sm" onClick={() => setCompleteId(a.id)}>✓ Complete</button>
                        <button data-testid={`cancel-btn-${a.id}`}   className="btn btn-danger btn-sm" onClick={() => setCancelId(a.id)}>✕ Cancel</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div>
              <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-sub)', marginBottom:12 }}>Past</div>
              <div className="card" style={{ padding:0 }}>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Date</th><th>Doctor</th><th>Type</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>
                      {past.map(a => (
                        <tr key={a.id} data-testid={`appt-past-${a.id}`}>
                          <td style={{ whiteSpace:'nowrap' }}>{fmt(a.appointmentTime)}</td>
                          <td><strong>{a.doctorName}</strong><br/><span style={{ fontSize:11, color:'var(--text-sub)' }}>{a.doctorSpecialization}</span></td>
                          <td style={{ fontSize:12 }}>{a.type?.replace(/_/g,' ')}</td>
                          <td><span className={`badge ${STATUS_BADGE[a.status]}`}>{a.status}</span></td>
                          <td style={{ fontSize:13, color:'var(--text-sub)', maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.notes||'—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Book Modal ── */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth:560 }}>
            <div className="modal-header">
              <h2>Book Appointment</h2>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={book} data-testid="book-form">
              <div className="modal-body" style={{ gap:18 }}>

                {/* Step 1: Patient */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>① Patient</div>
                  <div className="field" style={{ margin:0 }}>
                    <select data-testid="book-patient-select" value={bPatient} required
                      onChange={e => setBPatient(e.target.value)}
                      style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }}>
                      <option value="">Select patient…</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                    </select>
                  </div>
                </div>

                {/* Step 2: Doctor + Date */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>② Doctor & Date</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                    <div className="field" style={{ margin:0 }}>
                      <select data-testid="book-doctor-select" value={bDoctor} required
                        onChange={e => { setBDoctor(e.target.value); setBSlot(''); }}
                        style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }}>
                        <option value="">Select doctor…</option>
                        {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName} — {d.specialization}</option>)}
                      </select>
                    </div>
                    <div className="field" style={{ margin:0 }}>
                      <input data-testid="book-date-input" type="date" value={bDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={e => { setBDate(e.target.value); setBSlot(''); }}
                        style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }} />
                    </div>
                  </div>
                </div>

                {/* Step 3: Slot picker */}
                {bDoctor && bDate && (
                  <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                    <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>③ Available Time Slots</div>
                    <SlotPicker doctorId={bDoctor} date={bDate} selectedSlot={bSlot} onSelect={setBSlot} />
                    {bSlot && (
                      <div style={{ marginTop:10, fontSize:13, color:'var(--teal)', fontWeight:600 }}>
                        ✓ Selected: {new Date(bSlot).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' })}
                      </div>
                    )}
                  </div>
                )}

                {/* Step 4: Type + Reason */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>④ Visit Details</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                    <div className="field" style={{ margin:0 }}>
                      <select data-testid="book-type-select" value={bType} onChange={e => setBType(e.target.value)}
                        style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }}>
                        {TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
                      </select>
                    </div>
                    <div className="field" style={{ margin:0 }}>
                      <input data-testid="book-reason-input" placeholder="Reason for visit…" value={bReason}
                        onChange={e => setBReason(e.target.value)}
                        style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }} />
                    </div>
                  </div>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" data-testid="confirm-book-btn" className="btn btn-primary" disabled={saving || !bSlot}>
                  {saving ? 'Booking…' : '✓ Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Cancel Modal ── */}
      {cancelId && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setCancelId(null)}>
          <div className="modal">
            <div className="modal-header"><h2>Cancel Appointment</h2><button className="modal-close" onClick={() => setCancelId(null)}>×</button></div>
            <div className="modal-body">
              <div className="field">
                <label>Reason for cancellation *</label>
                <input data-testid="cancel-reason-input" value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)} placeholder="Enter reason…" autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setCancelId(null)}>Back</button>
              <button data-testid="confirm-cancel-btn" className="btn btn-danger" onClick={doCancel} disabled={!cancelReason.trim()}>Confirm Cancellation</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Complete Modal ── */}
      {completeId && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setCompleteId(null)}>
          <div className="modal">
            <div className="modal-header"><h2>Complete Appointment</h2><button className="modal-close" onClick={() => setCompleteId(null)}>×</button></div>
            <div className="modal-body">
              <div className="field">
                <label>Doctor's notes *</label>
                <input value={completeNotes} onChange={e => setCompleteNotes(e.target.value)} placeholder="Enter visit notes…" autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setCompleteId(null)}>Back</button>
              <button className="btn btn-primary" onClick={doComplete} disabled={!completeNotes.trim()}>Mark Complete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
