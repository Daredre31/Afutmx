import { createContext, useContext } from "react";
import type { Rep } from "../../types/api";

export type AuthStatus = "loading" | "authed" | "anon" | "error";

export type AuthContextValue = {
  status: AuthStatus;
  rep: Rep | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
