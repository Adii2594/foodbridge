import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService";
import { tokenStorage } from "../utils/tokenStorage";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homePathFor = (user) => (user?.role === "admin" ? "/app/admin" : "/app");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStorage.get()));
  const [sessionExpired, setSessionExpired] = useState(false);

  // Restore the session on page load
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authService.me().then(setUser).catch(() => tokenStorage.clear()).finally(() => setLoading(false));
  }, []);

  // The API layer fires this when the backend rejects our token
  useEffect(() => {
    const onExpired = () => { setUser(null); setSessionExpired(true); };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  const finishSignIn = useCallback(({ token, user: u }, remember) => {
    tokenStorage.set(token, remember);
    setSessionExpired(false);
    setUser(u);
    return u;
  }, []);

  const login = useCallback(async (email, password, remember) => finishSignIn(await authService.login(email, password), remember), [finishSignIn]);
  const register = useCallback(async (payload) => finishSignIn(await authService.register(payload), true), [finishSignIn]);
  const logout = useCallback(() => { tokenStorage.clear(); setUser(null); }, []);

  const value = useMemo(() => ({ user, loading, sessionExpired, login, register, logout }), [user, loading, sessionExpired, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
