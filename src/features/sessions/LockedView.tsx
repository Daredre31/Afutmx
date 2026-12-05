import { useMemo, useState } from "react";
import { ApiError } from "../../lib/api";
import { formatLongDateTime, percent } from "../../lib/format";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { AuditList } from "./AuditList";
import { deliverFile } from "./deliver";
import { useCorrectSession } from "./hooks";
import { StudentRow } from "./StudentRow";
import { sessionsApi, type SessionDetail } from "./sessions.api";

type Filter = "all" | "absent" | "present";

export function LockedView({ data, onReload }: { data: SessionDetail; onReload: () => void }) {
  const { session, students } = data;
  const correct = useCorrectSession(session.id);

  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [changes, setChanges] = useState<Map<string, boolean>>(new Map()); // studentId -> desired state
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showHistory, setShowHistory] = useState(false);

  const total = students.length;
  const presentNow = (id: string, saved: boolean) => (changes.has(id) ? changes.get(id)! : saved);
  const presentCount = students.filter((s) => presentNow(s.id, s.present)).length;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .map((s, i) => ({ s, n: i + 1 }))
      .filter(({ s }) => {
        const isPresent = changes.has(s.id) ? changes.get(s.id)! : s.present;
        if (filter === "present" && !isPresent) return false;
        if (filter === "absent" && isPresent) return false;
        return !q || s.name.toLowerCase().includes(q) || s.matricNumber.toLowerCase().includes(q);
      });
  }, [students, changes, search, filter]);

  function toggle(id: string, saved: boolean) {
    setChanges((prev) => {
      const next = new Map(prev);
      const current = next.has(id) ? next.get(id)! : saved;
      if (!current === saved) next.delete(id); // tapped back to the original: no longer a change
      else next.set(id, !current);
      return next;
    });
  }

  function stopEditing() {
    setEditing(false);
    setChanges(new Map());
    setReason("");
    correct.reset();
  }

  async function saveCorrection() {
    const add = [...changes].filter(([, v]) => v).map(([id]) => id);
    const remove = [...changes].filter(([, v]) => !v).map(([id]) => id);
    await correct.mutateAsync({ add, remove, reason: reason.trim() }).then(stopEditing, () => {});
  }

  async function download(kind: "pdf" | "xlsx") {
    setExporting(kind);
    setExportError(null);
    try {
      const { blob, filename } = await sessionsApi.download(session.id, kind);
      await deliverFile(blob, filename ?? `attendance.${kind}`);
    } catch (err) {
      setExportError(err instanceof ApiError ? err.message : "Couldn't prepare the file");
    } finally {
      setExporting(null);
    }
  }

  const err = correct.error;
  const conflict = err instanceof ApiError && err.status === 409;
  const canSave = changes.size > 0 && reason.trim().length >= 5 && !correct.isPending;
  const filters: [Filter, string][] = [
    ["all", "All"],
    ["absent", "Absent"],
    ["present", "Present"],
  ];

  return (
    <div className="space-y-4">
      <section className="glass-strong rounded-3xl p-4">
        <p className="text-3xl font-semibold tabular-nums">
          {presentCount}
          <span className="text-lg font-normal text-brand-800/50"> / {total} present</span>
        </p>
        <p className="text-sm text-brand-800/70">
          {percent(presentCount, total)}% attendance · {total - presentCount} absent
        </p>
        {session.lockedAt && <p className="mt-1 text-xs text-brand-800/60">Locked {formatLongDateTime(session.lockedAt)}</p>}

        {!editing && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button onClick={() => download("pdf")} disabled={exporting !== null}>
              {exporting === "pdf" ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Share PDF"}
            </Button>
            <Button variant="ghost" onClick={() => download("xlsx")} disabled={exporting !== null}>
              {exporting === "xlsx" ? <Spinner className="size-4" /> : "Excel"}
            </Button>
          </div>
        )}
        {exportError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
            {exportError}
          </p>
        )}
      </section>

      {editing ? (
        <section className="glass rounded-3xl p-4">
          <p className="text-sm font-medium">Correction mode</p>
          <p className="mt-1 text-xs text-brand-800/70">Tap students to change them, then give a reason. The correction is recorded permanently.</p>
          <label htmlFor="reason" className="mt-3 block text-sm font-medium">
            Reason
          </label>
          <textarea
            id="reason"
            className={`${inputClass} mt-1 h-20 text-sm`}
            placeholder="e.g. Marked absent by mistake; he was in the hall"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
          />
          {err && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
              {err instanceof ApiError ? err.message : "Something went wrong"}{" "}
              {conflict && (
                <button onClick={onReload} className="font-medium underline">
                  Reload
                </button>
              )}
            </p>
          )}
          <div className="mt-4 flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={stopEditing}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={saveCorrection} disabled={!canSave}>
              {correct.isPending ? (
                <Spinner className="size-4 border-white/40 border-t-white" />
              ) : (
                `Save ${changes.size} change${changes.size === 1 ? "" : "s"}`
              )}
            </Button>
          </div>
        </section>
      ) : (
        <Button variant="ghost" className="w-full" onClick={() => setEditing(true)}>
          Make a correction
        </Button>
      )}

      <input
        type="search"
        className={inputClass}
        placeholder="Search name or matric number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search students"
      />
      <div className="flex gap-2" role="tablist">
        {filters.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`flex-1 rounded-2xl px-3 py-2 text-sm font-medium transition ${
              filter === key ? "bg-brand-600 text-white shadow-md shadow-brand-600/30" : "glass text-brand-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-brand-800/60">No students to show.</p>
      ) : (
        <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
          {rows.map(({ s, n }) => (
            <StudentRow
              key={s.id}
              student={s}
              index={n}
              present={presentNow(s.id, s.present)}
              changed={changes.has(s.id)}
              onToggle={editing ? () => toggle(s.id, s.present) : undefined}
            />
          ))}
        </ul>
      )}

      <section>
        <button onClick={() => setShowHistory((v) => !v)} className="px-1 text-sm font-semibold text-brand-700">
          {showHistory ? "Hide history" : "Show history of this record"}
        </button>
        {showHistory && (
          <div className="mt-3">
            <AuditList sessionId={session.id} enabled />
          </div>
        )}
      </section>
    </div>
  );
}
