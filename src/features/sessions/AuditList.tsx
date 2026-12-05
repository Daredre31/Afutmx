import { ApiError } from "../../lib/api";
import { formatLongDateTime } from "../../lib/format";
import { Spinner } from "../../components/Spinner";
import { useAudit } from "./hooks";

const names = (people: { name?: string; matricNumber?: string }[]) => people.map((p) => p.name ?? "Unknown student").join(", ");

// Every lock and correction is recorded on the server. This shows that record.
export function AuditList({ sessionId, enabled }: { sessionId: string; enabled: boolean }) {
  const { data, isPending, isError, error } = useAudit(sessionId, enabled);

  if (isPending) return <Spinner className="mx-auto my-4 size-5" />;
  if (isError) return <p className="py-2 text-sm text-red-700">{error instanceof ApiError ? error.message : "Couldn't load history"}</p>;

  return (
    <ol className="space-y-3">
      {data.map((e, i) => (
        <li key={i} className="rounded-2xl bg-white/50 px-4 py-3 text-sm">
          <p className="font-medium">{e.action === "lock" ? "Locked as final" : "Corrected after locking"}</p>
          <p className="text-xs text-brand-800/60">{formatLongDateTime(e.at)}</p>
          {e.reason && <p className="mt-1">“{e.reason}”</p>}
          {e.added.length > 0 && <p className="mt-1 text-green-800">Marked present: {names(e.added)}</p>}
          {e.removed.length > 0 && <p className="mt-1 text-red-700">Marked absent: {names(e.removed)}</p>}
        </li>
      ))}
    </ol>
  );
}
