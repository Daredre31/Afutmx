import { Link } from "react-router-dom";
import { formatDateTime, percent } from "../../lib/format";
import { StatusPill } from "./StatusPill";
import type { SessionHeader } from "./sessions.api";

export function SessionCard({ s }: { s: SessionHeader }) {
  const { present, roster } = s.counts;
  return (
    <li>
      <Link to={`/sessions/${s.id}`} className="flex items-center gap-3 px-4 py-3.5 transition active:bg-white/50">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="font-mono text-sm font-semibold text-brand-700">{s.course.code ?? "Course"}</span>
            <StatusPill status={s.status} />
          </p>
          <p className="truncate text-sm">{s.course.title}</p>
          <p className="text-xs text-brand-800/60">{formatDateTime(s.startsAt)}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums">
            {present}
            <span className="text-sm font-normal text-brand-800/50">/{roster}</span>
          </p>
          <p className="text-xs text-brand-800/60">{percent(present, roster)}% present</p>
        </div>
      </Link>
    </li>
  );
}
