import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Doctors from './pages/Doctors';
import Appointments from './pages/Appointments';
import MedicalRecords from './pages/MedicalRecords';
import MyAppointments from './pages/MyAppointments';
import MyRecords from './pages/MyRecords';

// Guards access by role — redirects to / if not allowed
function RoleRoute({ allowed, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (allowed && !allowed.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        {/* Everyone */}
        <Route index element={<Dashboard />} />

        {/* Admin + Doctor + Receptionist */}
        <Route path="/patients" element={
          <RoleRoute allowed={['ADMIN','DOCTOR','RECEPTIONIST']}>
            <Patients />
          </RoleRoute>
        } />
        <Route path="/records" element={
          <RoleRoute allowed={['ADMIN','DOCTOR']}>
            <MedicalRecords />
          </RoleRoute>
        } />

        {/* Admin + Receptionist */}
        <Route path="/appointments" element={
          <RoleRoute allowed={['ADMIN','DOCTOR','RECEPTIONIST']}>
            <Appointments />
          </RoleRoute>
        } />

        {/* Admin only */}
        <Route path="/doctors" element={
          <RoleRoute allowed={['ADMIN','RECEPTIONIST','DOCTOR']}>
            <Doctors />
          </RoleRoute>
        } />

        {/* Patient only */}
        <Route path="/my-appointments" element={
          <RoleRoute allowed={['PATIENT','ADMIN']}>
            <MyAppointments />
          </RoleRoute>
        } />
        <Route path="/my-records" element={
          <RoleRoute allowed={['PATIENT','ADMIN']}>
            <MyRecords />
          </RoleRoute>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
