import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getToken, request, setToken, setUnauthorizedHandler } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    // Left over from the single-house version of the app.
    try {
      ["lastBill", "floors", "carryIn"].forEach((key) => localStorage.removeItem(key));
    } catch {}

    if (!getToken()) return;
    request("/auth/me")
      .then((result) => setUser(result.user))
      // An expired login is already handled by the unauthorized handler. Anything
      // else is a connection problem, so keep the login for the next visit.
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [logout]);

  const startSession = useCallback((result) => {
    setToken(result.token);
    setUser(result.user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      logout,
      login: async (email, password) =>
        startSession(await request("/auth/login", { method: "POST", json: { email, password }, repeatable: true })),
      signup: async (name, email, password) =>
        startSession(await request("/auth/signup", { method: "POST", json: { name, email, password } })),
    }),
    [user, checking, logout, startSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
