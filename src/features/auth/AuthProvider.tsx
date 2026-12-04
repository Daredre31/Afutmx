import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, refreshSession, setAccessToken, setSessionExpiredHandler } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";
import type { Rep, SessionData } from "../../types/api";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [rep, setRep] = useState<Rep | null>(null);
  const [attempt, setAttempt] = useState(0);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setRep(null);
    setStatus("anon");
    queryClient.clear();
  }, []);

  // On every page load the access token is gone (memory only), so ask the cookie for a new one.
  useEffect(() => {
    let active = true;
    refreshSession()
      .then((session) => {
        if (!active) return;
        if (session) {
          setRep(session.rep);
          setStatus("authed");
        } else {
          setStatus("anon");
        }
      })
      .catch(() => active && setStatus("error")); // offline or server down: don't pretend the rep is logged out
    return () => {
      active = false;
    };
  }, [attempt]);

  // If a refresh fails in the middle of a session, drop back to the login page.
  useEffect(() => {
    setSessionExpiredHandler(clearSession);
    return () => setSessionExpiredHandler(null);
  }, [clearSession]);

  const login = useCallback<AuthContextValue["login"]>(async (email, password) => {
    const session = await api<SessionData>("/auth/login", { method: "POST", body: { email, password }, auth: false });
    setAccessToken(session.accessToken);
    setRep(session.rep);
    setStatus("authed");
  }, []);

  const logout = useCallback<AuthContextValue["logout"]>(async () => {
    try {
      await api("/auth/logout", { method: "POST", auth: false });
    } catch {
      /* even if the server can't be reached, end the session on this device */
    }
    clearSession();
  }, [clearSession]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ status, rep, login, logout, retry }), [status, rep, login, logout, retry]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
