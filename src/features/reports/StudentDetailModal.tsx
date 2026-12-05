import { ApiError } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { useCourseSummary } from "./hooks";
import type { Range, SummaryStudent } from "./reports.api";

type Props = { student: SummaryStudent | null; courseId: string; range: Range; threshold: number; onClose: () => void };

// Which lectures one student attended or missed. The per-lecture marks are only requested when this opens.
export function StudentDetailModal({ student, courseId, range, threshold, onClose }: Props) {
  const { data, isPending, isError, error, refetch } = useCourseSummary(courseId, range, true, student !== null);
  const detail = data?.students.find((s) => s.id === student?.id);
  const rows =
    data && detail?.marks
      ? data.lectures.map((l, i) => ({ at: l.startsAt, mark: detail.marks![i] ?? null })).filter((r) => r.mark !== null)
      : [];
  const missed = rows.filter((r) => r.mark === "A").length;
  const meets = student ? student.held > 0 && student.percent >= threshold : false;

  return (
    <Modal open={student !== null} onClose={onClose} title={student?.name ?? "Student"}>
      {student && (
        <>
          <p className="font-mono text-xs text-brand-800/60">{student.matricNumber}</p>
          <div className="mt-3 flex items-end justify-between">
            <p className="text-3xl font-semibold tabular-nums">
              {student.percent}%
              <span className="ml-2 text-sm font-normal text-brand-800/60">
                {student.attended} of {student.held} lectures
              </span>
            </p>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${meets ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
              {meets ? `Meets ${threshold}%` : `Below ${threshold}%`}
            </span>
          </div>

          {isPending && <Spinner className="mx-auto my-6 size-6" />}
          {isError && (
            <div className="mt-4 text-center text-sm">
              <p className="text-red-700">{error instanceof ApiError ? error.message : "Couldn't load the lecture list"}</p>
              <Button className="mt-3" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          )}

          {rows.length > 0 && (
            <>
              <p className="mt-4 text-sm font-medium">
                {missed === 0 ? "No missed lectures" : `Missed ${missed} lecture${missed === 1 ? "" : "s"}`}
              </p>
              <ul className="mt-2 max-h-64 divide-y divide-brand-100/70 overflow-y-auto rounded-2xl bg-white/50">
                {rows.map((r, i) => (
                  <li key={i} className="flex items-center justify-between px-4 py-2 text-sm">
                    <span>{formatDateTime(r.at)}</span>
                    <span className={`font-medium ${r.mark === "P" ? "text-present" : "text-absent"}`}>{r.mark === "P" ? "Present" : "Absent"}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-brand-800/50">Only lectures held while they were on the class list are counted.</p>
            </>
          )}
        </>
      )}
      <Button variant="ghost" className="mt-5 w-full" onClick={onClose}>
        Close
      </Button>
    </Modal>
  );
}
