import { useState, useEffect } from 'react';
import { getPatientHistory } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import api from '../api/axios';

export default function MyRecords() {
  const { user } = useAuth();
  const toast = useToast();
  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [notLinked, setNotLinked] = useState(false);

  useEffect(() => {
    const pid = user?.patientId;
    if (pid) { loadRecords(pid); return; }
    api.get('/patients/by-email', { params: { email: user?.username } })
      .then(r => loadRecords(r.data.data.id))
      .catch(() => { setNotLinked(true); setLoading(false); });
  }, []);

  const loadRecords = async (pid) => {
    setLoading(true);
    try {
      const res = await getPatientHistory(pid, { size:50 });
      setRecords(res.data.data.content);
    } catch { toast('Could not load records', 'error'); }
    finally { setLoading(false); }
  };

  const fmt = dt => dt ? new Date(dt).toLocaleDateString('en-US', {
    year:'numeric', month:'long', day:'numeric'
  }) : '—';

  if (loading) return <div className="spinner" />;

  if (notLinked) return (
    <div>
      <div className="page-header"><div><h1>My Medical History</h1></div></div>
      <div className="card" style={{ textAlign:'center', padding:'48px 32px' }}>
        <div style={{ fontSize:48, marginBottom:16 }}>🔗</div>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:20, marginBottom:10 }}>No patient record linked</h2>
        <p style={{ color:'var(--text-sub)', fontSize:14, lineHeight:1.7, maxWidth:420, margin:'0 auto 20px' }}>
          Your account isn't linked to a patient record yet.<br/>
          Please contact reception and ask them to register you using: <strong>{user?.username}</strong>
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
          <h1>My Medical History</h1>
          <p>{records.length} record{records.length !== 1 ? 's' : ''} on file</p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="icon">📋</div>
            <h3>No records yet</h3>
            <p>Your medical records will appear here after your first visit</p>
          </div>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {records.map((r, i) => (
            <div key={r.id} className="card" style={{ padding:0, overflow:'hidden',
              borderLeft: i===0 ? '3px solid var(--teal)' : '3px solid var(--gray-1)' }}>

              {/* Header */}
              <div style={{ padding:'18px 22px', display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer' }}
                onClick={() => setExpanded(expanded===r.id ? null : r.id)}>
                <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:44, height:44, borderRadius:10,
                    background: i===0 ? 'var(--teal-glow)' : 'var(--gray-1)',
                    display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>
                    {i===0 ? '🩺' : '📋'}
                  </div>
                  <div>
                    <div style={{ fontWeight:600, fontSize:15 }}>{r.diagnosis}</div>
                    <div style={{ fontSize:12, color:'var(--text-sub)', marginTop:3 }}>
                      {fmt(r.visitDate)} &nbsp;·&nbsp; {r.doctorName}
                    </div>
                  </div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  {i===0 && <span className="badge badge-green">Latest</span>}
                  {r.followUpRequired && <span className="badge badge-amber">Follow-up needed</span>}
                  <span style={{ color:'var(--text-sub)', fontSize:18 }}>{expanded===r.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {/* Expanded details */}
              {expanded===r.id && (
                <div style={{ borderTop:'1px solid var(--gray-1)', padding:'18px 22px', background:'var(--off-white)' }}>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:14 }}>
                    {[
                      ['💊 Prescription',   r.prescription],
                      ['🗒️ Treatment Plan', r.treatmentPlan],
                      ['🔬 Lab Results',    r.labResults],
                      ['📅 Follow-up Date', r.followUpDate ? fmt(r.followUpDate) : null],
                    ].map(([label, val]) => (
                      <div key={label} style={{ background:'white', padding:'12px 16px', borderRadius:'var(--radius-sm)', border:'1px solid var(--gray-1)' }}>
                        <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--text-sub)', marginBottom:6 }}>{label}</div>
                        <div style={{ fontSize:14, color: val ? 'var(--text-main)' : 'var(--gray-3)' }}>{val || 'None recorded'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
