import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services";
import { tokenStorage } from "../utils/tokenStorage";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homePathFor = (user) => ({ donor: "/donor", ngo: "/ngo", admin: "/admin" }[user?.role] || "/");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStorage.get()));
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    if (!tokenStorage.get()) return;
    authService.me().then(setUser).catch(() => tokenStorage.clear()).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => { setUser(null); setSessionExpired(true); };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  const login = useCallback(async (email, password, remember) => {
    const { token, user: u } = await authService.login(email, password);
    tokenStorage.set(token, remember);
    setSessionExpired(false);
    setUser(u);
    return u;
  }, []);

  // Registration is two-phase: store the token so documents can be uploaded, then call refresh() to enter the app
  const register = useCallback(async (payload) => {
    const { token } = await authService.register(payload);
    tokenStorage.set(token, true);
  }, []);

  const refresh = useCallback(async () => {
    const u = await authService.me();
    setSessionExpired(false);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => { tokenStorage.clear(); setUser(null); }, []);

  const value = useMemo(() => ({ user, loading, sessionExpired, login, register, refresh, logout }), [user, loading, sessionExpired, login, register, refresh, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
