import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { SessionCard } from "./SessionCard";
import { StartSessionModal } from "./StartSessionModal";
import { useSessions } from "./hooks";

export function SessionsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useSessions();

  const [startOpen, setStartOpen] = useState(params.get("start") === "1");
  const [formKey, setFormKey] = useState(0);

  const openStart = () => {
    setFormKey((k) => k + 1);
    setStartOpen(true);
  };
  const closeStart = () => {
    setStartOpen(false);
    if (params.has("start")) setParams({}, { replace: true });
  };

  const sessions = data?.pages.flatMap((p) => p.sessions) ?? [];

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Sessions</h1>
          <p className="mt-1 text-sm text-brand-800/70">Open a lecture and mark who is in the hall.</p>
        </div>
        <Button onClick={openStart}>Start</Button>
      </div>

      {isPending && (
        <div className="grid place-items-center py-16">
          <Spinner className="size-8" />
        </div>
      )}

      {isError && (
        <div className="glass rounded-3xl p-6 text-center">
          <p className="font-medium">Couldn't load sessions</p>
          <p className="mt-1 text-sm text-brand-800/70">{error instanceof ApiError ? error.message : "Try again."}</p>
          <Button className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && sessions.length === 0 && (
        <div className="glass rounded-3xl px-6 py-14 text-center">
          <p className="font-medium">No sessions yet</p>
          <p className="mt-1 text-sm text-brand-800/60">Start one when your lecture begins.</p>
          <Button className="mt-5" onClick={openStart}>
            Start a session
          </Button>
        </div>
      )}

      {sessions.length > 0 && (
        <>
          <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
            {sessions.map((s) => (
              <SessionCard key={s.id} s={s} />
            ))}
          </ul>
          {hasNextPage && (
            <div className="mt-4 text-center">
              <Button variant="ghost" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? <Spinner className="size-4" /> : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}

      <StartSessionModal key={formKey} open={startOpen} onClose={closeStart} onOpened={(id) => navigate(`/sessions/${id}`)} />
    </>
  );
}
