import { createContext, useContext, useState, useCallback } from 'react';
import { login as apiLogin } from '../api/axios';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const stored = localStorage.getItem('user');
  const [user, setUser] = useState(stored ? JSON.parse(stored) : null);

  const login = useCallback(async (username, password) => {
    const res  = await apiLogin({ username, password });
    const data = res.data.data;

    const userData = {
      username:  data.username,
      role:      data.role,
      patientId: null,
    };

    // If patient, look up their patient record by email (email = username convention)
    // Try matching by username as email — if not found, patientId stays null
    if (data.role === 'PATIENT') {
      try {
        const p = await api.get('/patients/by-email', {
          params: { email: username },
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        userData.patientId = p.data.data.id;
      } catch {
        // No patient record linked yet — handled gracefully in the portal
      }
    }

    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
