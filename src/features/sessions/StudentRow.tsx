import type { RosterStudent } from "./sessions.api";

type Props = { student: RosterStudent; index: number; present: boolean; changed?: boolean; onToggle?: () => void };

// One tappable row. Without onToggle it is a plain read-only row.
export function StudentRow({ student, index, present, changed, onToggle }: Props) {
  const body = (
    <>
      <span className="w-7 shrink-0 text-xs text-brand-800/40 tabular-nums">{index}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium">{student.name}</span>
        <span className="block font-mono text-xs text-brand-800/60">{student.matricNumber}</span>
      </span>
      {changed && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-700">changed</span>}
      <span
        aria-hidden="true"
        className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition ${
          present ? "bg-present text-white shadow-md shadow-green-600/30" : "border-2 border-brand-200 text-transparent"
        }`}
      >
        ✓
      </span>
    </>
  );

  const tint = present ? "bg-green-50/60" : "";

  if (!onToggle) return <li className={`flex items-center gap-3 px-4 py-3 ${tint}`}>{body}</li>;

  return (
    <li>
      <button
        role="checkbox"
        aria-checked={present}
        onClick={onToggle}
        className={`flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition active:bg-brand-100/60 ${tint}`}
      >
        {body}
      </button>
    </li>
  );
}
