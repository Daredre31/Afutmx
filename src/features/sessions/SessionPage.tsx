import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { formatLongDateTime } from "../../lib/format";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { useSession } from "./hooks";
import { LockedView } from "./LockedView";
import { MarkingView } from "./MarkingView";
import { StatusPill } from "./StatusPill";

export function SessionPage() {
  const { id = "" } = useParams();
  const { data, isPending, isError, error, refetch } = useSession(id);

  return (
    <>
      <Link to="/sessions" className="text-sm text-brand-700">
        ← Sessions
      </Link>

      {isPending && (
        <div className="grid place-items-center py-20">
          <Spinner className="size-8" />
        </div>
      )}

      {isError && (
        <div className="glass mt-4 rounded-3xl p-6 text-center">
          <p className="font-medium">{error instanceof ApiError && error.status === 404 ? "Session not found" : "Couldn't load this session"}</p>
          <p className="mt-1 text-sm text-brand-800/70">{error instanceof ApiError ? error.message : "Try again."}</p>
          <Button className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && (
        <>
          <div className="mt-2 mb-4">
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold text-brand-700">{data.session.course.code}</h1>
              <StatusPill status={data.session.status} />
            </div>
            <p className="text-sm">{data.session.course.title}</p>
            <p className="text-xs text-brand-800/60">{formatLongDateTime(data.session.startsAt)}</p>
          </div>

          {/* key = status, so the marking screen is rebuilt cleanly when the session becomes locked */}
          {data.session.status === "open" ? (
            <MarkingView key={`${data.session.id}-open`} data={data} onReload={() => refetch()} />
          ) : (
            <LockedView key={`${data.session.id}-locked-${data.session.revision}`} data={data} onReload={() => refetch()} />
          )}
        </>
      )}
    </>
  );
}
