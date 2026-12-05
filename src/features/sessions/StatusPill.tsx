import type { SessionStatus } from "./sessions.api";

export function StatusPill({ status }: { status: SessionStatus }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        status === "open" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"
      }`}
    >
      {status === "open" ? "Open" : "Locked"}
    </span>
  );
}
