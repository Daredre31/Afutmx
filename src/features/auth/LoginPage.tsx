import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { Spinner } from "../../components/Spinner";
import { useAuth } from "./AuthContext";

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "authed") return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-2xl border border-white/70 bg-white/70 px-4 py-3 text-base outline-none placeholder:text-brand-800/40 focus:border-brand-400 focus:ring-4 focus:ring-brand-300/40";

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <form onSubmit={onSubmit} className="glass-strong w-full max-w-sm rounded-3xl p-6 sm:p-8" noValidate>
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-brand-600 text-2xl text-white shadow-lg shadow-brand-600/30">
          ✓
        </div>
        <h1 className="text-center text-2xl font-semibold">Attendance</h1>
        <p className="mt-1 text-center text-sm text-brand-800/70">Sign in to take today's attendance.</p>

        <label className="mt-6 block text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${input} mt-1`}
          placeholder="rep@school.edu"
        />

        <label className="mt-4 block text-sm font-medium" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${input} mt-1`}
          placeholder="••••••••••"
        />

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !email || !password}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 py-3 font-medium text-white shadow-lg shadow-brand-600/30 transition active:scale-[0.99] active:bg-brand-700 disabled:opacity-50"
        >
          {busy ? <Spinner className="size-5 border-white/40 border-t-white" /> : "Sign in"}
        </button>
      </form>
    </main>
  );
}
