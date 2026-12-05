import { useState, type ReactNode } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";
import { Avatar } from "../components/Avatar";
import { CoursesIcon, HomeIcon, ReportsIcon, SessionsIcon, StudentsIcon } from "../components/icons";
import { useOnline } from "../lib/useOnline";
import { AccountModal } from "./AccountModal";

const NAV: { to: string; label: string; icon: ReactNode; end?: boolean }[] = [
  { to: "/", label: "Home", icon: <HomeIcon />, end: true },
  { to: "/sessions", label: "Sessions", icon: <SessionsIcon /> },
  { to: "/reports", label: "Reports", icon: <ReportsIcon /> },
  { to: "/students", label: "Students", icon: <StudentsIcon /> },
  { to: "/courses", label: "Courses", icon: <CoursesIcon /> },
];

export function AppLayout() {
  const { rep } = useAuth();
  const online = useOnline();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <div className="min-h-dvh">
      {/* Floating glass top bar. On wide screens it also holds the navigation. */}
      <header className="sticky top-0 z-20 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
        <div className="glass-strong mx-auto flex h-14 max-w-5xl items-center gap-3 rounded-2xl px-3">
          <img src="/favicon.svg" alt="" className="size-8 rounded-xl" />
          <span className="font-semibold tracking-tight">Attendance</span>

          <nav className="ml-4 hidden gap-1 md:flex" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-linear-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/30"
                      : "text-brand-800 hover:bg-white/60"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            onClick={() => setAccountOpen(true)}
            aria-label="Open account menu"
            className="ml-auto flex items-center gap-2 rounded-full p-0.5 pr-0.5 transition active:scale-95 md:pr-3 md:hover:bg-white/60"
          >
            <Avatar name={rep?.name ?? ""} />
            <span className="hidden max-w-36 truncate text-sm font-medium md:block">{rep?.name}</span>
          </button>
        </div>

        {!online && (
          <div
            role="status"
            className="mx-auto mt-2 max-w-5xl rounded-xl bg-amber-100/90 px-4 py-2 text-center text-sm text-amber-900 backdrop-blur"
          >
            You're offline. Changes will fail until your connection is back.
          </div>
        )}
      </header>

      {/* Bottom padding keeps content clear of the floating nav on phones. */}
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-32 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile glass bottom nav: a floating pill above the home-indicator area. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <ul className="glass-strong mx-auto flex max-w-md items-stretch justify-between gap-1 rounded-[1.75rem] p-1.5">
          {NAV.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-[1.4rem] py-2 text-[11px] font-medium transition active:scale-95 ${
                    isActive
                      ? "bg-linear-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/35"
                      : "text-brand-800/70"
                  }`
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}
