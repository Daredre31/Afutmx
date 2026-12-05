import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { percent } from "../../lib/format";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { AttendanceQueue, type SyncStatus } from "./AttendanceQueue";
import { useDeleteSession, useLockSession } from "./hooks";
import { StudentRow } from "./StudentRow";
import type { SessionDetail } from "./sessions.api";

type Filter = "all" | "absent" | "present";

const syncLabel: Record<SyncStatus, { text: string; cls: string }> = {
  saved: { text: "Saved", cls: "bg-green-100 text-green-800" },
  saving: { text: "Saving…", cls: "bg-brand-100 text-brand-700" },
  offline: { text: "Offline, will retry", cls: "bg-amber-100 text-amber-800" },
  error: { text: "Not saved", cls: "bg-red-100 text-red-800" },
};

export function MarkingView({ data, onReload }: { data: SessionDetail; onReload: () => void }) {
  const { session, students } = data;
  const navigate = useNavigate();
  const lock = useLockSession();
  const del = useDeleteSession();

  // The queue owns the on-screen attendance and the autosave. It is created once per session.
  const [queue] = useState(() => new AttendanceQueue(session.id, students.filter((s) => s.present).map((s) => s.id)));
  useEffect(() => {
    queue.start();
    return () => queue.dispose();
  }, [queue]);
  const snap = useSyncExternalStore(queue.subscribe, queue.getSnapshot);

  // Warn before closing the tab while taps are still unsaved.
  useEffect(() => {
    if (snap.unsaved === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [snap.unsaved]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [lockOpen, setLockOpen] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const total = students.length;
  const presentCount = snap.present.size;
  const pct = percent(presentCount, total);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .map((s, i) => ({ s, n: i + 1 })) // numbers stay stable while filtering
      .filter(({ s }) => {
        const isPresent = snap.present.has(s.id);
        if (filter === "present" && !isPresent) return false;
        if (filter === "absent" && isPresent) return false;
        return !q || s.name.toLowerCase().includes(q) || s.matricNumber.toLowerCase().includes(q);
      });
  }, [students, snap.present, search, filter]);

  async function confirmLock() {
    setLockError(null);
    const saved = await queue.flushNow(); // everything must be on the server before it is locked
    if (!saved) {
      setLockError("Some taps haven't saved yet. Check your connection and try again.");
      return;
    }
    try {
      await lock.mutateAsync(session.id); // the page then switches to the locked view by itself
    } catch (err) {
      setLockError(err instanceof ApiError ? err.message : "Couldn't lock the session");
    }
  }

  const sync = syncLabel[snap.status];
  const filters: [Filter, string, number][] = [
    ["all", "All", total],
    ["absent", "Absent", total - presentCount],
    ["present", "Present", presentCount],
  ];

  return (
    <div className="space-y-4">
      {/* Progress + actions */}
      <section className="glass-strong rounded-3xl p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-3xl font-semibold tabular-nums">
              {presentCount}
              <span className="text-lg font-normal text-brand-800/50"> / {total} present</span>
            </p>
            <p className="text-sm text-brand-800/70">{total - presentCount} absent</p>
          </div>
          <span role="status" className={`rounded-full px-3 py-1 text-xs font-medium ${sync.cls}`}>
            {sync.text}
            {snap.unsaved > 0 && snap.status !== "saving" ? ` (${snap.unsaved})` : ""}
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brand-100">
          <div className="h-full rounded-full bg-linear-to-r from-brand-500 to-present transition-all" style={{ width: `${pct}%` }} />
        </div>

        {snap.error && (
          <div role="alert" className="mt-3 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
            {snap.error}{" "}
            <button onClick={onReload} className="font-medium underline">
              Reload
            </button>
          </div>
        )}

        <Button className="mt-4 w-full" onClick={() => setLockOpen(true)} disabled={snap.status === "error"}>
          Lock and finish
        </Button>
      </section>

      <input
        type="search"
        className={inputClass}
        placeholder="Search name or matric number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search students"
      />

      <div className="flex gap-2" role="tablist">
        {filters.map(([key, label, count]) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`flex-1 rounded-2xl px-3 py-2 text-sm font-medium transition ${
              filter === key ? "bg-brand-600 text-white shadow-md shadow-brand-600/30" : "glass text-brand-800"
            }`}
          >
            {label} <span className="opacity-70">{count}</span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-brand-800/60">No students to show.</p>
      ) : (
        <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
          {rows.map(({ s, n }) => (
            <StudentRow key={s.id} student={s} index={n} present={snap.present.has(s.id)} onToggle={() => queue.toggle(s.id)} />
          ))}
        </ul>
      )}

      <div className="pt-2 text-center">
        <button onClick={() => setDeleteOpen(true)} className="text-sm text-red-600 underline-offset-2 hover:underline">
          Delete this session
        </button>
      </div>

      <Modal open={lockOpen} onClose={() => !lock.isPending && setLockOpen(false)} title="Lock this attendance?">
        <p className="text-sm text-brand-800/80">
          <strong>{presentCount}</strong> present and <strong>{total - presentCount}</strong> absent. After locking, any change needs a
          written reason and is recorded permanently.
        </p>
        {lockError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
            {lockError}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={() => setLockOpen(false)} disabled={lock.isPending}>
            Keep marking
          </Button>
          <Button className="flex-1" onClick={confirmLock} disabled={lock.isPending}>
            {lock.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Lock"}
          </Button>
        </div>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete this session?">
        <p className="text-sm text-brand-800/80">Everything marked so far is discarded. Use this only if you opened it by mistake.</p>
        {del.isError && <p className="mt-3 text-sm text-red-700">{del.error instanceof ApiError ? del.error.message : "Couldn't delete"}</p>}
        <div className="mt-6 flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={del.isPending}
            onClick={() =>
              del.mutate(session.id, {
                onSuccess: () => {
                  try {
                    localStorage.removeItem(`attendance-pending:${session.id}`);
                  } catch {
                    /* ignore */
                  }
                  navigate("/sessions", { replace: true });
                },
              })
            }
          >
            {del.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Delete"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
