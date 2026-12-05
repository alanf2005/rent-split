import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);

// In any page or component:
//   const { user, household, members, refresh } = useAuth();
//   user      -> { id, name, email, householdId }   (null if logged out)
//   household -> { id, name, address, inviteCode, adminId, members } (null if not in one)
//   members   -> [{ id, name, initial, color }, ...]  use for avatars, "Paid by", rotation, etc.
//   refresh() -> re-load user + household (call after joining, leaving, etc.)
export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setHousehold(null);
      setLoading(false);
      return;
    }
    try {
      const { user } = await api('/api/auth/me');
      const { household } = await api('/api/households/me');
      setUser(user);
      setHousehold(household);
    } catch {
      setToken(null); // token expired or invalid
      setUser(null);
      setHousehold(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password) => {
    const { token } = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    setToken(token);
    await refresh();
  };

  const register = async (name, email, password) => {
    const { token } = await api('/api/auth/register', { method: 'POST', body: { name, email, password } });
    setToken(token);
    await refresh();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setHousehold(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, household, members: household?.members ?? [], loading, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}