import axios from 'axios';

const api = axios.create({ baseURL: '/api/v1' });

// Attach JWT to every request automatically
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auto-logout on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────
export const login    = (body) => api.post('/auth/login', body);
export const register = (body) => api.post('/auth/register', body);

// ── Patients ──────────────────────────────────────────────
export const getPatients    = (params) => api.get('/patients', { params });
export const getPatient     = (id)     => api.get(`/patients/${id}`);
export const createPatient  = (body)   => api.post('/patients', body);
export const updatePatient  = (id, b)  => api.put(`/patients/${id}`, b);
export const deletePatient  = (id)     => api.delete(`/patients/${id}`);

// ── Doctors ───────────────────────────────────────────────
export const getDoctors        = (params) => api.get('/doctors', { params });
export const getDoctor         = (id)     => api.get(`/doctors/${id}`);
export const createDoctor      = (body)   => api.post('/doctors', body);
export const updateDoctorStatus= (id, s)  => api.patch(`/doctors/${id}/status`, null, { params: { status: s } });
export const getDoctorAvailability = (id, date) => api.get(`/doctors/${id}/availability`, { params: { date } });

// ── Appointments ──────────────────────────────────────────
export const bookAppointment    = (body)    => api.post('/appointments', body);
export const cancelAppointment  = (id, b)   => api.patch(`/appointments/${id}/cancel`, b);
export const completeAppointment= (id, b)   => api.patch(`/appointments/${id}/complete`, b);
export const getPatientAppts    = (id, p)   => api.get(`/appointments/patient/${id}`, { params: p });
export const getDoctorAppts     = (id, p)   => api.get(`/doctors/${id}/appointments`, { params: p });

// ── Medical Records ───────────────────────────────────────
export const createRecord    = (body) => api.post('/medical-records', body);
export const getRecord       = (id)   => api.get(`/medical-records/${id}`);
export const getPatientHistory = (id, p) => api.get(`/medical-records/patient/${id}/history`, { params: p });

export default api;
