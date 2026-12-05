import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useStudents } from "../students/hooks";
import { useCourses } from "../courses/hooks";
import { SessionCard } from "../sessions/SessionCard";
import { useSessions } from "../sessions/hooks";
import { SessionsIcon } from "../../components/icons";

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Stat({ to, label, value }: { to: string; label: string; value: number | undefined }) {
  return (
    <Link to={to} className="glass rounded-3xl p-4 transition active:scale-[0.98]">
      <p className="text-3xl font-semibold tabular-nums">{value ?? "–"}</p>
      <p className="mt-1 text-sm text-brand-800/70">{label}</p>
    </Link>
  );
}

function Step({ done, to, title, hint }: { done: boolean; to: string; title: string; hint: string }) {
  return (
    <li>
      <Link to={to} className="flex items-center gap-3 px-4 py-3 active:bg-white/50">
        <span
          aria-hidden="true"
          className={`grid size-7 shrink-0 place-items-center rounded-full text-sm ${
            done ? "bg-present text-white" : "border-2 border-brand-300 text-transparent"
          }`}
        >
          ✓
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-medium ${done ? "text-brand-800/50 line-through" : ""}`}>{title}</span>
          {!done && <span className="block text-xs text-brand-800/60">{hint}</span>}
        </span>
        {!done && <span className="text-brand-500">›</span>}
      </Link>
    </li>
  );
}

export function HomePage() {
  const { rep } = useAuth();
  const students = useStudents();
  const courses = useCourses();
  const sessions = useSessions();
  const recent = (sessions.data?.pages[0]?.sessions ?? []).slice(0, 5);

  const [now] = useState(() => new Date());
  const firstName = rep?.name.trim().split(/\s+/)[0] ?? "";
  const date = now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  const studentCount = students.data?.length;
  const courseCount = courses.data?.length;
  const hasStudents = (studentCount ?? 0) > 0;
  const hasCourses = (courseCount ?? 0) > 0;
  const ready = hasStudents && hasCourses;
  const showSetup = !ready && !students.isPending && !courses.isPending;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-brand-800/70">{date}</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting(now.getHours())}, {firstName}
        </h1>
      </div>

      {/* Main call to action */}
      <section className="glass-brand relative overflow-hidden rounded-[2rem] p-6">
        <div aria-hidden="true" className="absolute -top-10 -right-8 size-40 rounded-full bg-white/15 blur-2xl" />
        <div className="relative">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/20">
            <SessionsIcon />
          </span>
          <h2 className="mt-4 text-xl font-semibold">Take attendance</h2>
          <p className="mt-1 max-w-xs text-sm text-white/75">
            {ready ? "Open a session for today's lecture and tap who is in the hall." : "Finish the setup below, then you can start your first session."}
          </p>
          <Link
            to="/sessions?start=1"
            className="mt-5 inline-flex items-center justify-center rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 shadow-lg shadow-black/10 transition active:scale-95"
          >
            Start session
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Stat to="/students" label="Students" value={studentCount} />
        <Stat to="/courses" label="Courses" value={courseCount} />
      </div>

      {showSetup && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-brand-800/80">Get set up</h2>
          <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
            <Step done={hasStudents} to="/students/import" title="Import your class list" hint="Excel, CSV or pasted text" />
            <Step done={hasCourses} to="/courses" title="Add your courses" hint="For example CSC 301" />
            <Step done={(sessions.data?.pages[0]?.total ?? 0) > 0} to="/sessions?start=1" title="Take your first attendance" hint="Open a session and mark who is present" />
          </ul>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-brand-800/80">Recent sessions</h2>
          {recent.length > 0 && (
            <Link to="/sessions" className="text-sm text-brand-700">
              See all
            </Link>
          )}
        </div>
        {recent.length > 0 ? (
          <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
            {recent.map((s) => (
              <SessionCard key={s.id} s={s} />
            ))}
          </ul>
        ) : (
          <div className="glass rounded-3xl px-6 py-10 text-center">
            <p className="text-sm font-medium">{sessions.isPending ? "Loading…" : "Nothing here yet"}</p>
            {!sessions.isPending && (
              <p className="mt-1 text-xs text-brand-800/60">Sessions you take will show up here with their course and date.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
