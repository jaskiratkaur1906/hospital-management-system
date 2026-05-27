import { useState, useEffect } from 'react';
import { getPatientAppts, bookAppointment, cancelAppointment, getDoctors, getDoctorAvailability } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import api from '../api/axios';

const STATUS_BADGE = {
  SCHEDULED:'badge-blue', CONFIRMED:'badge-green', COMPLETED:'badge-green',
  CANCELLED:'badge-red', NO_SHOW:'badge-gray'
};
const TYPES = ['GENERAL_CHECKUP','CONSULTATION','FOLLOW_UP','EMERGENCY','SPECIALIST'];

// ── Slot picker ───────────────────────────────────────────
function SlotPicker({ doctorId, date, onSelect, selectedSlot }) {
  const [slots, setSlots]     = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!doctorId || !date) return;
    setLoading(true);
    getDoctorAvailability(doctorId, date + 'T00:00:00')
      .then(r => setSlots(r.data.data || []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [doctorId, date]);

  if (!doctorId || !date) return null;
  if (loading) return <div style={{ fontSize:13, color:'var(--text-sub)', padding:'8px 0' }}>Loading slots…</div>;

  const available = slots.filter(s => s.available);
  if (!slots.length) return (
    <div style={{ padding:10, background:'#fff7e6', borderRadius:8, fontSize:13, color:'#c47f00' }}>
      No slots found for this date. Try another date or doctor.
    </div>
  );

  return (
    <div>
      <div style={{ fontSize:12, fontWeight:600, color:'var(--text-sub)', marginBottom:8 }}>
        {available.length} slots available
      </div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
        {slots.map(slot => {
          const time = new Date(slot.startTime).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' });
          const isSelected = selectedSlot === slot.startTime;
          return (
            <button key={slot.startTime} type="button" disabled={!slot.available}
              onClick={() => slot.available && onSelect(slot.startTime)}
              style={{
                padding:'7px 14px', borderRadius:8, fontSize:13, fontWeight:600,
                border: isSelected ? '2px solid var(--teal)' : '1.5px solid var(--gray-1)',
                background: isSelected ? 'var(--teal)' : slot.available ? 'white' : '#f8f8f8',
                color: isSelected ? 'var(--navy)' : slot.available ? 'var(--text-main)' : 'var(--gray-3)',
                cursor: slot.available ? 'pointer' : 'not-allowed',
                textDecoration: !slot.available ? 'line-through' : 'none',
                transition:'all 0.15s',
              }}>{time}</button>
          );
        })}
      </div>
      {selectedSlot && (
        <div style={{ marginTop:8, fontSize:13, color:'var(--teal)', fontWeight:600 }}>
          ✓ Selected: {new Date(selectedSlot).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' })}
        </div>
      )}
    </div>
  );
}

export default function MyAppointments() {
  const { user } = useAuth();
  const toast = useToast();
  const [appts, setAppts]       = useState([]);
  const [doctors, setDoctors]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [patientId, setPatientId] = useState(user?.patientId || null);
  const [notLinked, setNotLinked] = useState(false);
  const [modal, setModal]       = useState(false);
  const [cancelId, setCancelId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [saving, setSaving]     = useState(false);

  // Booking form
  const [bDoctor, setBDoctor] = useState('');
  const [bDate,   setBDate]   = useState('');
  const [bSlot,   setBSlot]   = useState('');
  const [bType,   setBType]   = useState('GENERAL_CHECKUP');
  const [bReason, setBReason] = useState('');

  // Auto-resolve patientId
  useEffect(() => {
    getDoctors({ size:100 }).then(r => setDoctors(r.data.data.content)).catch(()=>{});

    if (patientId) { loadAppts(patientId); return; }
    api.get('/patients/by-email', { params: { email: user?.username } })
      .then(r => { setPatientId(r.data.data.id); loadAppts(r.data.data.id); })
      .catch(() => { setNotLinked(true); setLoading(false); });
  }, []);

  const loadAppts = async (pid) => {
    setLoading(true);
    try {
      //const res = await getPatientAppts(pid, { size:50, sortBy:'appointmentTime', sortDir:'desc' });
      
      const res = await getPatientAppts(pid, { size:50 });
      
    setAppts(res.data.data.content);
    } catch { toast('Could not load appointments', 'error'); }
    finally { setLoading(false); }
  };

  const book = async e => {
    e.preventDefault();
    if (!bSlot) { toast('Please select a time slot', 'error'); return; }
    setSaving(true);
    try {
      await bookAppointment({
        patientId: Number(patientId),
        doctorId:  Number(bDoctor),
        appointmentTime: bSlot.replace('Z','').split('.')[0],
        type: bType, reason: bReason,
      });
      toast('Appointment booked!');
      setModal(false); setBDoctor(''); setBDate(''); setBSlot(''); setBType('GENERAL_CHECKUP'); setBReason('');
      loadAppts(patientId);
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
      loadAppts(patientId);
    } catch { toast('Failed to cancel', 'error'); }
  };

  const fmt = dt => dt ? new Date(dt).toLocaleString('en-US', {
    weekday:'short', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'
  }) : '—';

  const upcoming = appts.filter(a => ['SCHEDULED','CONFIRMED'].includes(a.status));
  const past     = appts.filter(a => !['SCHEDULED','CONFIRMED'].includes(a.status));

  if (loading) return <div className="spinner" />;

  if (notLinked) return (
    <div>
      <div className="page-header"><div><h1>My Appointments</h1></div></div>
      <div className="card" style={{ textAlign:'center', padding:'48px 32px' }}>
        <div style={{ fontSize:48, marginBottom:16 }}>🔗</div>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:20, marginBottom:10 }}>Account not linked yet</h2>
        <p style={{ color:'var(--text-sub)', fontSize:14, lineHeight:1.7, maxWidth:420, margin:'0 auto 20px' }}>
          Your login account isn't linked to a patient record yet.<br/>
          Please ask the receptionist to register you as a patient using:<br/>
          <strong style={{ color:'var(--text-main)' }}>{user?.username}</strong> as your email.
        </p>
        <div style={{ display:'inline-block', background:'var(--teal-glow)', color:'var(--teal)', padding:'10px 20px', borderRadius:'var(--radius-sm)', fontSize:13, fontWeight:600, border:'1px solid rgba(0,201,167,0.3)' }}>
          📞 Contact Reception to get set up
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p>{upcoming.length} upcoming · {past.length} past</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          + Book Appointment
        </button>
      </div>

      {appts.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:'48px 32px' }}>
          <div style={{ fontSize:48, marginBottom:16 }}>📅</div>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:18, marginBottom:8 }}>No appointments yet</h3>
          <p style={{ color:'var(--text-sub)', fontSize:14, marginBottom:20 }}>Book your first appointment with a doctor</p>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Book Appointment</button>
        </div>
      ) : (
        <>
          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div style={{ marginBottom:24 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-sub)', marginBottom:12 }}>
                Upcoming ({upcoming.length})
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {upcoming.map(a => (
                  <div key={a.id} className="card" style={{ padding:'16px 20px', display:'flex', alignItems:'center', gap:16, borderLeft:'3px solid var(--teal)' }}>
                    <div style={{ width:48, height:48, borderRadius:12, background:'var(--teal-glow)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, flexShrink:0 }}>📅</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:15 }}>{a.doctorName}</div>
                      <div style={{ fontSize:13, color:'var(--text-sub)', marginTop:2 }}>{a.doctorSpecialization} · {fmt(a.appointmentTime)}</div>
                      {a.reason && <div style={{ fontSize:12, color:'var(--text-sub)', marginTop:4, fontStyle:'italic' }}>"{a.reason}"</div>}
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
                      <span className={`badge ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                      <button className="btn btn-danger btn-sm" onClick={() => setCancelId(a.id)}>Cancel</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Past */}
          {past.length > 0 && (
            <div>
              <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-sub)', marginBottom:12 }}>
                Past ({past.length})
              </div>
              <div className="card" style={{ padding:0 }}>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Date</th><th>Doctor</th><th>Type</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>
                      {past.map(a => (
                        <tr key={a.id}>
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
          <div className="modal" style={{ maxWidth:540 }}>
            <div className="modal-header">
              <h2>Book Appointment</h2>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={book}>
              <div className="modal-body" style={{ gap:16 }}>

                {/* Doctor */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>① Select Doctor</div>
                  <select value={bDoctor} required onChange={e => { setBDoctor(e.target.value); setBSlot(''); }}
                    style={{ width:'100%', padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }}>
                    <option value="">Choose a doctor…</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName} — {d.specialization}</option>)}
                  </select>
                </div>

                {/* Date */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>② Pick a Date</div>
                  <input type="date" value={bDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => { setBDate(e.target.value); setBSlot(''); }}
                    style={{ width:'100%', padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }} />
                </div>

                {/* Slots */}
                {bDoctor && bDate && (
                  <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                    <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>③ Choose a Time</div>
                    <SlotPicker doctorId={bDoctor} date={bDate} selectedSlot={bSlot} onSelect={setBSlot} />
                  </div>
                )}

                {/* Details */}
                <div style={{ background:'var(--off-white)', borderRadius:10, padding:'14px 16px' }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:10 }}>④ Visit Details</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                    <select value={bType} onChange={e => setBType(e.target.value)}
                      style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }}>
                      {TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
                    </select>
                    <input placeholder="Reason for visit…" value={bReason} onChange={e => setBReason(e.target.value)}
                      style={{ padding:'9px 14px', borderRadius:8, border:'1.5px solid var(--gray-1)', fontSize:14, outline:'none' }} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !bSlot}>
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
                <input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Enter reason…" autoFocus />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setCancelId(null)}>Back</button>
              <button className="btn btn-danger" onClick={doCancel} disabled={!cancelReason.trim()}>Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
