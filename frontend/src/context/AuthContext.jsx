import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('sc_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sc_token')));

  useEffect(() => {
    const verifySession = async () => {
      const savedToken = localStorage.getItem('sc_token');
      if (!savedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/profile');
        setUser(res.data.user);
        localStorage.setItem('sc_user', JSON.stringify(res.data.user));
      } catch {
        localStorage.removeItem('sc_token');
        localStorage.removeItem('sc_user');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  const signup = async ({ username, email, password, role }) => {
    const res = await api.post('/auth/signup', { username, email, password, role });
    const { token: newToken, id, username: name, email: mail, role: userRole } = res.data;
    const userObj = { id, username: name, email: mail, role: userRole };
    localStorage.setItem('sc_token', newToken);
    localStorage.setItem('sc_user', JSON.stringify(userObj));
    setToken(newToken);
    setUser(userObj);
    return userObj;
  };

  const login = async ({ email, password }) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: userObj } = res.data;
    localStorage.setItem('sc_token', newToken);
    localStorage.setItem('sc_user', JSON.stringify(userObj));
    setToken(newToken);
    setUser(userObj);
    return userObj;
  };

  const logout = () => {
    localStorage.removeItem('sc_token');
    localStorage.removeItem('sc_user');
    disconnectSocket();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
