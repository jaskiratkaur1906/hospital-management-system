import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const NAV_BY_ROLE = {
  ADMIN: [
    { to: '/',             icon: '⬡',  label: 'Dashboard' },
    { to: '/patients',     icon: '👥', label: 'Patients' },
    { to: '/doctors',      icon: '🩺', label: 'Doctors' },
    { to: '/appointments', icon: '📅', label: 'Appointments' },
    { to: '/records',      icon: '📋', label: 'Medical Records' },
  ],
  DOCTOR: [
    { to: '/',             icon: '⬡',  label: 'My Dashboard' },
    { to: '/appointments', icon: '📅', label: 'My Schedule' },
    { to: '/records',      icon: '📋', label: 'Medical Records' },
    { to: '/patients',     icon: '👥', label: 'Patients' },
  ],
  RECEPTIONIST: [
    { to: '/',             icon: '⬡',  label: 'Dashboard' },
    { to: '/patients',     icon: '👥', label: 'Patients' },
    { to: '/appointments', icon: '📅', label: 'Appointments' },
    { to: '/doctors',      icon: '🩺', label: 'Doctors' },
  ],
  PATIENT: [
    { to: '/',             icon: '⬡',  label: 'My Overview' },
    { to: '/my-appointments', icon: '📅', label: 'My Appointments' },
    { to: '/my-records',      icon: '📋', label: 'My Medical History' },
  ],
};

const ROLE_COLOR = {
  ADMIN:        '#FF6B6B',
  DOCTOR:       '#00C9A7',
  RECEPTIONIST: '#FFB347',
  PATIENT:      '#4FC3F7',
};

const ROLE_LABEL = {
  ADMIN: 'Administrator',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  PATIENT: 'Patient',
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role || 'PATIENT';
  const nav  = NAV_BY_ROLE[role] || NAV_BY_ROLE.PATIENT;
  const roleColor = ROLE_COLOR[role] || '#4FC3F7';

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">+</div>
        <div>
          <div className="logo-name">CityHospital</div>
          <div className="logo-sub">Management System</div>
        </div>
      </div>

      {/* Role badge */}
      <div className="sidebar-user">
        <div className="user-avatar" style={{ background: roleColor, color: '#0A1628' }}>
          {user?.username?.[0]?.toUpperCase()}
        </div>
        <div>
          <div className="user-name">{user?.username}</div>
          <div className="user-role" style={{ color: roleColor }}>{ROLE_LABEL[role]}</div>
        </div>
      </div>

      {/* Role portal label */}
      <div className="portal-label" style={{ borderColor: roleColor + '40', color: roleColor }}>
        {ROLE_LABEL[role]} Portal
      </div>

      <nav className="sidebar-nav">
        {nav.map(({ to, icon, label }) => (
          <NavLink
            key={to} to={to} end={to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <span>↩</span> Sign Out
        </button>
      </div>
    </aside>
  );
}
