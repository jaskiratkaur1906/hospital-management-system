import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPatients, getDoctors } from '../api/axios';
import { useNavigate } from 'react-router-dom';

function StatCard({ icon, label, value, bg, onClick }) {
  return (
    <div className="stat-card" onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      onMouseEnter={e => onClick && (e.currentTarget.style.transform = 'translateY(-2px)')}
      onMouseLeave={e => (e.currentTarget.style.transform = 'none')}>
      <div className="stat-icon" style={{ background: bg }}>
        <span style={{ fontSize: 22 }}>{icon}</span>
      </div>
      <div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700 }}>{value}</h3>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 2 }}>{label}</p>
      </div>
    </div>
  );
}

function QuickAction({ icon, title, desc, to }) {
  const navigate = useNavigate();
  return (
    <div onClick={() => navigate(to)}
      style={{ display:'flex', alignItems:'flex-start', gap:12, padding:16,
        borderRadius:'var(--radius-sm)', border:'1.5px solid var(--gray-1)',
        background:'var(--off-white)', cursor:'pointer', transition:'all 0.15s' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor='var(--teal)'; e.currentTarget.style.background='var(--teal-glow)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor='var(--gray-1)'; e.currentTarget.style.background='var(--off-white)'; }}>
      <span style={{ fontSize:26 }}>{icon}</span>
      <div>
        <div style={{ fontSize:14, fontWeight:600 }}>{title}</div>
        <div style={{ fontSize:12, color:'var(--text-sub)', marginTop:2 }}>{desc}</div>
      </div>
    </div>
  );
}

function AdminDashboard({ username }) {
  const [counts, setCounts] = useState({ patients:'—', doctors:'—' });
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([getPatients({size:1}), getDoctors({size:1})]).then(([p,d]) => {
      setCounts({ patients: p.data.data.totalElements, doctors: d.data.data.totalElements });
    }).catch(()=>{});
  }, []);
  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700 }}>
          Welcome, <span style={{ color:'var(--coral)' }}>{username}</span> 👋
        </h1>
        <p style={{ color:'var(--text-sub)', marginTop:4, fontSize:14 }}>
          <span style={{ background:'#fff0f0', color:'var(--coral)', padding:'2px 10px', borderRadius:99, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>Administrator</span>
          &nbsp; Full system access
        </p>
      </div>
      <div className="stats-grid">
        <StatCard icon="👥" label="Total Patients"   value={counts.patients} bg="#e8f4fd" onClick={() => navigate('/patients')} />
        <StatCard icon="🩺" label="Active Doctors"   value={counts.doctors}  bg="#e6faf6" onClick={() => navigate('/doctors')} />
        <StatCard icon="📅" label="Appointments"     value="—" bg="#fff7e6" onClick={() => navigate('/appointments')} />
        <StatCard icon="📋" label="Medical Records"  value="—" bg="#fff0f0" onClick={() => navigate('/records')} />
      </div>
      <div className="card" style={{ marginBottom:20 }}>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700, marginBottom:18 }}>Quick Actions</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px,1fr))', gap:12 }}>
          <QuickAction icon="👥" title="Register Patient"    desc="Add a new patient" to="/patients" />
          <QuickAction icon="🩺" title="Add Doctor"          desc="Register a new doctor" to="/doctors" />
          <QuickAction icon="📅" title="Book Appointment"    desc="Schedule an appointment" to="/appointments" />
          <QuickAction icon="📋" title="Add Medical Record"  desc="Record a visit" to="/records" />
        </div>
      </div>
      <div className="card" style={{ background:'var(--navy)', border:'none' }}>
        <p style={{ color:'var(--gray-2)', fontSize:13 }}>
          🏥 &nbsp; Backend at <code style={{ color:'var(--teal)', background:'rgba(0,201,167,0.1)', padding:'1px 6px', borderRadius:4 }}>localhost:8080</code>
          &nbsp;·&nbsp; <code style={{ color:'var(--sky)', background:'rgba(79,195,247,0.1)', padding:'1px 6px', borderRadius:4 }}>localhost:8080/swagger-ui.html</code>
        </p>
      </div>
    </div>
  );
}

function DoctorDashboard({ username }) {
  const navigate = useNavigate();
  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700 }}>
          Good day, Dr. <span style={{ color:'var(--teal)' }}>{username}</span> 👨‍⚕️
        </h1>
        <p style={{ color:'var(--text-sub)', marginTop:4, fontSize:14 }}>
          <span style={{ background:'#e6faf6', color:'var(--teal)', padding:'2px 10px', borderRadius:99, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>Doctor</span>
          &nbsp; Manage your schedule and patient records
        </p>
      </div>
      <div className="stats-grid">
        <StatCard icon="📅" label="My Appointments" value="—" bg="#e6faf6" onClick={() => navigate('/appointments')} />
        <StatCard icon="📋" label="Records Created" value="—" bg="#e8f4fd" onClick={() => navigate('/records')} />
        <StatCard icon="👥" label="My Patients"     value="—" bg="#fff7e6" onClick={() => navigate('/patients')} />
      </div>
      <div className="card" style={{ marginBottom:20 }}>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700, marginBottom:18 }}>Quick Actions</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px,1fr))', gap:12 }}>
          <QuickAction icon="📅" title="View My Schedule"   desc="See today's appointments" to="/appointments" />
          <QuickAction icon="📋" title="Add Medical Record" desc="Document a patient visit" to="/records" />
          <QuickAction icon="👥" title="View Patients"      desc="Browse patient records" to="/patients" />
        </div>
      </div>
      <div className="card" style={{ background:'linear-gradient(135deg,#0A1628,#1a2d4f)', border:'none' }}>
        <div style={{ display:'flex', gap:16, alignItems:'center' }}>
          <span style={{ fontSize:40 }}>🩺</span>
          <div>
            <div style={{ color:'white', fontFamily:'var(--font-display)', fontWeight:700, fontSize:16 }}>Doctor Portal</div>
            <div style={{ color:'var(--gray-2)', fontSize:13, marginTop:4, lineHeight:1.6 }}>
              Use <strong style={{ color:'var(--teal)' }}>My Schedule</strong> to view appointments, <strong style={{ color:'var(--teal)' }}>Medical Records</strong> to document visits.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReceptionistDashboard({ username }) {
  const [counts, setCounts] = useState({ patients:'—', doctors:'—' });
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([getPatients({size:1}), getDoctors({size:1})]).then(([p,d]) => {
      setCounts({ patients: p.data.data.totalElements, doctors: d.data.data.totalElements });
    }).catch(()=>{});
  }, []);
  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700 }}>
          Hello, <span style={{ color:'var(--amber)' }}>{username}</span> 👋
        </h1>
        <p style={{ color:'var(--text-sub)', marginTop:4, fontSize:14 }}>
          <span style={{ background:'#fff7e6', color:'#c47f00', padding:'2px 10px', borderRadius:99, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>Receptionist</span>
          &nbsp; Manage patients and appointments
        </p>
      </div>
      <div className="stats-grid">
        <StatCard icon="👥" label="Total Patients"    value={counts.patients} bg="#e8f4fd" onClick={() => navigate('/patients')} />
        <StatCard icon="🩺" label="Available Doctors" value={counts.doctors}  bg="#e6faf6" onClick={() => navigate('/doctors')} />
        <StatCard icon="📅" label="Appointments"      value="—" bg="#fff7e6" onClick={() => navigate('/appointments')} />
      </div>
      <div className="card" style={{ marginBottom:20 }}>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700, marginBottom:18 }}>Quick Actions</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px,1fr))', gap:12 }}>
          <QuickAction icon="👥" title="Register Patient"   desc="Add a new patient" to="/patients" />
          <QuickAction icon="📅" title="Book Appointment"   desc="Schedule for a patient" to="/appointments" />
          <QuickAction icon="🩺" title="Check Availability" desc="See doctor schedules" to="/doctors" />
        </div>
      </div>
    </div>
  );
}

function PatientDashboard({ username }) {
  const navigate = useNavigate();
  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700 }}>
          Welcome, <span style={{ color:'var(--sky)' }}>{username}</span> 👋
        </h1>
        <p style={{ color:'var(--text-sub)', marginTop:4, fontSize:14 }}>
          <span style={{ background:'#e8f4fd', color:'#1a7fc1', padding:'2px 10px', borderRadius:99, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>Patient</span>
          &nbsp; Manage your appointments and view your medical history
        </p>
      </div>

      {/* 3 action cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:16, marginBottom:24 }}>
        {[
          { icon:'➕', title:'Book Appointment',   desc:'Schedule a visit with a doctor', to:'/my-appointments', bg:'linear-gradient(135deg,#0A1628,#1a2d4f)', accent:'var(--teal)', textColor:'white' },
          { icon:'📅', title:'My Appointments',    desc:'View upcoming and past bookings', to:'/my-appointments', bg:'linear-gradient(135deg,#e8f4fd,#d0eaf8)', accent:'#1a7fc1', textColor:'var(--text-main)' },
          { icon:'📋', title:'My Medical History', desc:'Access diagnoses and records',   to:'/my-records',      bg:'linear-gradient(135deg,#e6faf6,#c8f2eb)', accent:'#00a688', textColor:'var(--text-main)' },
        ].map(c => (
          <div key={c.title} onClick={() => navigate(c.to)}
            style={{ padding:24, borderRadius:'var(--radius-md)', background:c.bg, cursor:'pointer', transition:'transform 0.15s', border:'1px solid rgba(255,255,255,0.5)' }}
            onMouseEnter={e => (e.currentTarget.style.transform='translateY(-3px)')}
            onMouseLeave={e => (e.currentTarget.style.transform='none')}>
            <div style={{ fontSize:32, marginBottom:12 }}>{c.icon}</div>
            <div style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700, color:c.accent }}>{c.title}</div>
            <div style={{ fontSize:13, color: c.textColor === 'white' ? 'var(--gray-2)' : 'var(--text-sub)', marginTop:6 }}>{c.desc}</div>
            <div style={{ marginTop:14, fontSize:13, fontWeight:600, color:c.accent }}>Go →</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ background:'var(--navy)', border:'none' }}>
        <div style={{ display:'flex', gap:16, alignItems:'center' }}>
          <span style={{ fontSize:36 }}>💊</span>
          <div>
            <div style={{ color:'white', fontWeight:700, fontFamily:'var(--font-display)', fontSize:16 }}>Your Patient Portal</div>
            <div style={{ color:'var(--gray-2)', fontSize:13, marginTop:4, lineHeight:1.6 }}>
              Book appointments directly, view your schedule, and access your full medical history all in one place.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const role = user?.role;
  const username = user?.username;
  if (role === 'ADMIN')        return <AdminDashboard username={username} />;
  if (role === 'DOCTOR')       return <DoctorDashboard username={username} />;
  if (role === 'RECEPTIONIST') return <ReceptionistDashboard username={username} />;
  return <PatientDashboard username={username} />;
}
