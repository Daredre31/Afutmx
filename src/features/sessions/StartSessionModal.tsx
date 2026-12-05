import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { toLocalInputValue } from "../../lib/format";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useCourses } from "../courses/hooks";
import { useOpenSession } from "./hooks";

type Props = { open: boolean; onClose: () => void; onOpened: (sessionId: string) => void };

// The parent changes `key` on every open, so the form starts fresh with the current time.
export function StartSessionModal({ open, onClose, onOpened }: Props) {
  const courses = useCourses();
  const openSession = useOpenSession();
  const [courseId, setCourseId] = useState("");
  const [when, setWhen] = useState(() => toLocalInputValue(new Date()));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const session = await openSession
      .mutateAsync({ courseId, startsAt: new Date(when).toISOString() })
      .catch(() => null);
    if (session) onOpened(session.id);
  }

  const err = openSession.error;
  const existing = err instanceof ApiError ? (err.details as { sessionId?: string } | undefined)?.sessionId : undefined;
  const noCourses = courses.data?.length === 0;

  return (
    <Modal open={open} onClose={onClose} title="Start a session">
      {noCourses ? (
        <div className="text-sm">
          <p>You need at least one course first.</p>
          <Link to="/courses" onClick={onClose} className="mt-4 inline-block rounded-2xl bg-brand-600 px-4 py-2.5 font-medium text-white">
            Add a course
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <label htmlFor="course" className="block text-sm font-medium">
            Course
          </label>
          <select id="course" className={`${inputClass} mt-1`} value={courseId} onChange={(e) => setCourseId(e.target.value)} disabled={courses.isPending}>
            <option value="">{courses.isPending ? "Loading…" : "Choose a course"}</option>
            {courses.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </select>

          <label htmlFor="when" className="mt-4 block text-sm font-medium">
            Date and time of the lecture
          </label>
          <input id="when" type="datetime-local" className={`${inputClass} mt-1`} value={when} onChange={(e) => setWhen(e.target.value)} />
          <p className="mt-1 text-xs text-brand-800/60">Defaults to now. Change it if you are recording an earlier lecture.</p>

          {err && (
            <div role="alert" className="mt-4 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
              {err instanceof ApiError ? err.message : "Something went wrong"}
              {existing && (
                <Link to={`/sessions/${existing}`} onClick={onClose} className="mt-1 block font-medium underline">
                  Open that session
                </Link>
              )}
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={!courseId || !when || openSession.isPending}>
              {openSession.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Start"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
