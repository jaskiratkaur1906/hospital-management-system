import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { register as apiRegister } from '../api/axios';
import './Login.css';

export default function Login() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const [mode, setMode]       = useState('login');
  const [regRole, setRegRole] = useState('');        // 'PATIENT' | 'DOCTOR'
  const [form, setForm]       = useState({ username:'', password:'' });
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.username, form.password);
        navigate('/');
      } else {
        await apiRegister(form);
        setSuccess('Account created! You can now sign in.');
        setMode('login');
        setRegRole('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Check your credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      {/* Left branding panel */}
      <div className="login-left">
        <div className="login-left-inner">
          <div className="brand">
            <div className="brand-mark">+</div>
            <span className="brand-name">CityHospital</span>
          </div>
          <h1>Patient care, <br/><em>streamlined.</em></h1>
          <p>Manage patients, appointments, and medical records from a single unified platform.</p>
          <div className="feature-list">
            {['Appointment booking with conflict detection','Real-time doctor availability','Full patient medical history','Role-based access for all staff'].map(f => (
              <div key={f} className="feature-item">
                <span className="feature-check">✓</span> {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right auth panel */}
      <div className="login-right">
        <div className="login-card">
          <div className="tab-row">
            <button className={`tab ${mode==='login' ? 'active' : ''}`} onClick={() => { setMode('login'); setRegRole(''); setError(''); setSuccess(''); }}>Sign In</button>
            <button className={`tab ${mode==='register' ? 'active' : ''}`} onClick={() => { setMode('register'); setRegRole(''); setError(''); setSuccess(''); }}>Register</button>
          </div>

          {/* ── LOGIN MODE ── */}
          {mode === 'login' && (
            <>
              <h2>Welcome back</h2>
              <p className="form-sub">Sign in to your account to continue</p>
              <form onSubmit={submit} className="login-form">
                <div className="field"><label>Username</label>
                  <input name="username" value={form.username} onChange={change} placeholder="Enter your username" required autoFocus />
                </div>
                <div className="field"><label>Password</label>
                  <input name="password" type="password" value={form.password} onChange={change} placeholder="Enter your password" required />
                </div>
                {error   && <div className="form-error">⚠ {error}</div>}
                {success && <div className="form-success">✓ {success}</div>}
                <button type="submit" className="btn btn-primary submit-btn" disabled={loading}>
                  {loading ? '...' : 'Sign In →'}
                </button>
              </form>
            </>
          )}

          {/* ── REGISTER MODE — Step 1: pick role ── */}
          {mode === 'register' && !regRole && (
            <>
              <h2>Create account</h2>
              <p className="form-sub">Who are you registering as?</p>
              <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:8 }}>

                {/* Patient option */}
                <button onClick={() => setRegRole('PATIENT')}
                  style={{ padding:'18px 20px', borderRadius:'var(--radius-md)', border:'2px solid var(--gray-1)',
                    background:'var(--off-white)', textAlign:'left', cursor:'pointer', transition:'all 0.15s', display:'flex', alignItems:'center', gap:14 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--sky)'; e.currentTarget.style.background='#e8f4fd'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--gray-1)'; e.currentTarget.style.background='var(--off-white)'; }}>
                  <span style={{ fontSize:32 }}>👤</span>
                  <div>
                    <div style={{ fontWeight:700, fontSize:15, color:'var(--text-main)' }}>I'm a Patient</div>
                    <div style={{ fontSize:13, color:'var(--text-sub)', marginTop:2 }}>Create a patient account to view your appointments and records</div>
                  </div>
                  <span style={{ marginLeft:'auto', fontSize:20, color:'var(--gray-2)' }}>→</span>
                </button>

                {/* Doctor option — shows info instead of form */}
                <button onClick={() => setRegRole('DOCTOR')}
                  style={{ padding:'18px 20px', borderRadius:'var(--radius-md)', border:'2px solid var(--gray-1)',
                    background:'var(--off-white)', textAlign:'left', cursor:'pointer', transition:'all 0.15s', display:'flex', alignItems:'center', gap:14 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--teal)'; e.currentTarget.style.background='var(--teal-glow)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--gray-1)'; e.currentTarget.style.background='var(--off-white)'; }}>
                  <span style={{ fontSize:32 }}>🩺</span>
                  <div>
                    <div style={{ fontWeight:700, fontSize:15, color:'var(--text-main)' }}>I'm a Doctor</div>
                    <div style={{ fontSize:13, color:'var(--text-sub)', marginTop:2 }}>Find out how to get access to the system</div>
                  </div>
                  <span style={{ marginLeft:'auto', fontSize:20, color:'var(--gray-2)' }}>→</span>
                </button>
              </div>
            </>
          )}

          {/* ── REGISTER MODE — Step 2a: Patient form ── */}
          {mode === 'register' && regRole === 'PATIENT' && (
            <>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
                <button onClick={() => setRegRole('')} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'var(--text-sub)', lineHeight:1 }}>←</button>
                <div>
                  <h2 style={{ marginBottom:0 }}>Patient Registration</h2>
                  <p className="form-sub" style={{ margin:0 }}>Create your patient account</p>
                </div>
              </div>
              <form onSubmit={submit} className="login-form">
                <div className="field"><label>Username (use your email)</label>
                  <input name="username" value={form.username} onChange={change} placeholder="e.g. john.doe@email.com" required autoFocus />
                </div>
                <div className="field"><label>Password</label>
                  <input name="password" type="password" value={form.password} onChange={change} placeholder="Choose a password" required />
                </div>
                {error && <div className="form-error">⚠ {error}</div>}
                <button type="submit" className="btn btn-primary submit-btn" disabled={loading}>
                  {loading ? 'Creating account…' : 'Create Patient Account →'}
                </button>
              </form>
              <div className="demo-hint">
                💡 Use your <strong>email as your username</strong> so the system can link your appointments and records automatically.
              </div>
            </>
          )}

          {/* ── REGISTER MODE — Step 2b: Doctor info ── */}
          {mode === 'register' && regRole === 'DOCTOR' && (
            <>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
                <button onClick={() => setRegRole('')} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'var(--text-sub)', lineHeight:1 }}>←</button>
                <div>
                  <h2 style={{ marginBottom:0 }}>Doctor Access</h2>
                  <p className="form-sub" style={{ margin:0 }}>How to get your account</p>
                </div>
              </div>

              <div style={{ background:'var(--teal-glow)', border:'1px solid rgba(0,201,167,0.25)', borderRadius:'var(--radius-md)', padding:'20px' }}>
                <div style={{ fontSize:28, marginBottom:12 }}>🩺</div>
                <div style={{ fontWeight:700, fontSize:15, color:'var(--text-main)', marginBottom:8 }}>
                  Doctor accounts are created by the administrator
                </div>
                <p style={{ fontSize:13, color:'var(--text-sub)', lineHeight:1.7, marginBottom:16 }}>
                  For security, doctor accounts cannot be self-registered. Please contact the hospital administration team who will:
                </p>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {['Register your profile in the Doctors section','Create your account with DOCTOR role','Provide you with your login credentials'].map((s,i) => (
                    <div key={i} style={{ display:'flex', gap:10, alignItems:'flex-start', fontSize:13, color:'var(--text-main)' }}>
                      <span style={{ width:20, height:20, borderRadius:'50%', background:'var(--teal)', color:'var(--navy)',
                        display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, flexShrink:0, marginTop:1 }}>{i+1}</span>
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop:16, padding:'14px', background:'var(--off-white)', borderRadius:'var(--radius-sm)', border:'1px solid var(--gray-1)', fontSize:13, color:'var(--text-sub)' }}>
                📞 Contact: <strong style={{ color:'var(--text-main)' }}>reception@cityhospital.com</strong> or call the admin desk
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
