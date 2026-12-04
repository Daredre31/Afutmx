import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../../components/Spinner";
import { useAuth } from "./AuthContext";

export function ProtectedRoute() {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner className="size-8" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <div className="glass-strong w-full max-w-sm rounded-3xl p-6 text-center">
          <h1 className="text-lg font-semibold">Can't reach the server</h1>
          <p className="mt-1 text-sm text-brand-800/70">Check your network, then try again. You are still signed in.</p>
          <button
            onClick={retry}
            className="mt-4 w-full rounded-2xl bg-brand-600 px-4 py-3 font-medium text-white active:bg-brand-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (status === "anon") return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return <Outlet />;
}
