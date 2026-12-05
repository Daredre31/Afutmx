import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { useDebounced } from "../../lib/useDebounced";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useCourses } from "../courses/hooks";
import { deliverFile } from "../sessions/deliver";
import { useCourseSummary } from "./hooks";
import { reportsApi, type Range, type SummaryStudent } from "./reports.api";
import { StudentDetailModal } from "./StudentDetailModal";

type Filter = "all" | "below" | "meets";
type Sort = "name" | "lowest";

const PRESETS = [50, 60, 70, 75, 80];

// The API wants full timestamps with an offset. A "from" date means the start of that day, "to" the end of it.
const startOfDay = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : undefined);

export function ReportsPage() {
  const courses = useCourses();
  const [courseId, setCourseId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [thresholdText, setThresholdText] = useState("75");

  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("name");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<SummaryStudent | null>(null);
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const range: Range = useMemo(() => ({ from: startOfDay(fromDate), to: endOfDay(toDate) }), [fromDate, toDate]);
  const rangeInvalid = fromDate !== "" && toDate !== "" && fromDate > toDate;
  const debouncedRange = useDebounced(range, 300);

  const parsed = Number(thresholdText);
  const thresholdValid = thresholdText.trim() !== "" && Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
  const threshold = thresholdValid ? parsed : 75;

  const summary = useCourseSummary(courseId, debouncedRange, false, !rangeInvalid);
  const data = summary.data;

  // The threshold is applied here, so changing it is instant and needs no new request.
  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const list = data.students
      .map((s) => ({ ...s, meets: s.held > 0 && s.percent >= threshold }))
      .filter((s) => {
        if (filter === "below" && s.meets) return false;
        if (filter === "meets" && !s.meets) return false;
        return !q || s.name.toLowerCase().includes(q) || s.matricNumber.toLowerCase().includes(q);
      });
    if (sort === "lowest") list.sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name));
    return list;
  }, [data, threshold, filter, sort, search]);

  const belowCount = data ? data.students.filter((s) => !(s.held > 0 && s.percent >= threshold)).length : 0;

  async function download(kind: "pdf" | "xlsx") {
    setExporting(kind);
    setExportError(null);
    try {
      const { blob, filename } = await reportsApi.download(courseId, kind, range, threshold);
      await deliverFile(blob, filename ?? `attendance-summary.${kind}`);
    } catch (err) {
      setExportError(err instanceof ApiError ? err.message : "Couldn't prepare the file");
    } finally {
      setExporting(null);
    }
  }

  const noCourses = courses.data?.length === 0;
  const filters: [Filter, string, number | undefined][] = [
    ["all", "All", data?.stats.students],
    ["below", "Below", data ? belowCount : undefined],
    ["meets", "Meets", data ? data.stats.students - belowCount : undefined],
  ];

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="mt-1 text-sm text-brand-800/70">Each student's attendance across a course, and who meets the requirement.</p>
      </div>

      {noCourses ? (
        <div className="glass rounded-3xl px-6 py-12 text-center">
          <p className="font-medium">No courses yet</p>
          <Link to="/courses" className="mt-4 inline-block rounded-2xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white">
            Add a course
          </Link>
        </div>
      ) : (
        <section className="glass rounded-3xl p-4">
          <label htmlFor="r-course" className="block text-sm font-medium">
            Course
          </label>
          <select id="r-course" className={`${inputClass} mt-1`} value={courseId} onChange={(e) => setCourseId(e.target.value)} disabled={courses.isPending}>
            <option value="">{courses.isPending ? "Loading…" : "Choose a course"}</option>
            {courses.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </select>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="r-from" className="block text-sm font-medium">
                From
              </label>
              <input id="r-from" type="date" className={`${inputClass} mt-1`} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <label htmlFor="r-to" className="block text-sm font-medium">
                To
              </label>
              <input id="r-to" type="date" className={`${inputClass} mt-1`} value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <p className="mt-1 text-xs text-brand-800/60">Leave both empty to count every recorded lecture. Set them to one semester to keep old lectures out.</p>
          {rangeInvalid && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              "From" must not be after "To".
            </p>
          )}

          <label htmlFor="r-threshold" className="mt-4 block text-sm font-medium">
            Required attendance (%)
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              id="r-threshold"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              className={`${inputClass} w-24`}
              value={thresholdText}
              onChange={(e) => setThresholdText(e.target.value)}
            />
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => setThresholdText(String(p))}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  threshold === p && thresholdValid ? "bg-brand-600 text-white" : "bg-white/60 text-brand-800"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          {!thresholdValid && <p className="mt-1 text-xs text-red-700">Enter a number from 0 to 100.</p>}
        </section>
      )}

      {courseId && summary.isPending && !rangeInvalid && (
        <div className="grid place-items-center py-16">
          <Spinner className="size-8" />
        </div>
      )}

      {summary.isError && (
        <div className="glass mt-4 rounded-3xl p-6 text-center">
          <p className="font-medium">Couldn't load the report</p>
          <p className="mt-1 text-sm text-brand-800/70">{summary.error instanceof ApiError ? summary.error.message : "Try again."}</p>
          <Button className="mt-4" onClick={() => summary.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && data.stats.lectures === 0 && (
        <div className="glass mt-4 rounded-3xl px-6 py-12 text-center">
          <p className="font-medium">No locked lectures in this range</p>
          <p className="mt-1 text-sm text-brand-800/60">Only locked sessions count. Lock a session, or widen the dates.</p>
          {data.openExcluded > 0 && (
            <Link to="/sessions" className="mt-4 inline-block text-sm font-medium text-brand-700 underline">
              {data.openExcluded} unfinished session{data.openExcluded === 1 ? "" : "s"}: go finish them
            </Link>
          )}
        </div>
      )}

      {data && data.stats.lectures > 0 && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass rounded-3xl p-4">
              <p className="text-2xl font-semibold tabular-nums">{data.stats.students}</p>
              <p className="text-xs text-brand-800/70">Students</p>
            </div>
            <div className="glass rounded-3xl p-4">
              <p className="text-2xl font-semibold tabular-nums">{data.stats.lectures}</p>
              <p className="text-xs text-brand-800/70">Lectures counted</p>
            </div>
            <div className="glass rounded-3xl p-4">
              <p className="text-2xl font-semibold tabular-nums">{data.stats.overallPercent ?? "–"}%</p>
              <p className="text-xs text-brand-800/70">Overall attendance</p>
            </div>
            <div className="glass rounded-3xl p-4">
              <p className="text-2xl font-semibold text-absent tabular-nums">{belowCount}</p>
              <p className="text-xs text-brand-800/70">Below {threshold}%</p>
            </div>
          </div>

          {data.openExcluded > 0 && (
            <p className="rounded-2xl bg-amber-50/80 px-4 py-2.5 text-sm text-amber-900">
              {data.openExcluded} unfinished session{data.openExcluded === 1 ? " is" : "s are"} not counted until locked.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button onClick={() => download("pdf")} disabled={exporting !== null || !thresholdValid}>
              {exporting === "pdf" ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Share PDF"}
            </Button>
            <Button variant="ghost" onClick={() => download("xlsx")} disabled={exporting !== null || !thresholdValid}>
              {exporting === "xlsx" ? <Spinner className="size-4" /> : "Excel"}
            </Button>
          </div>
          {exportError && (
            <p role="alert" className="rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
              {exportError}
            </p>
          )}

          <input
            type="search"
            className={inputClass}
            placeholder="Search name or matric number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search students"
          />

          <div className="flex items-center gap-2" role="tablist">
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

          <div className="flex items-center justify-between px-1 text-sm">
            <span className="text-brand-800/60">{rows.length} shown</span>
            <button onClick={() => setSort((s) => (s === "name" ? "lowest" : "name"))} className="font-medium text-brand-700">
              Sort: {sort === "name" ? "Name" : "Lowest first"}
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-brand-800/60">No students to show.</p>
          ) : (
            <ul className="glass divide-y divide-brand-100/70 overflow-hidden rounded-3xl">
              {rows.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setDetail(s)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-brand-100/60">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {s.name}
                        {!s.isActive && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-normal text-brand-700">removed</span>}
                      </span>
                      <span className="block font-mono text-xs text-brand-800/60">{s.matricNumber}</span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-brand-100">
                        <span
                          className={`block h-full rounded-full ${s.meets ? "bg-present" : "bg-absent"}`}
                          style={{ width: `${Math.min(100, s.percent)}%` }}
                        />
                      </span>
                    </span>
                    <span className="w-20 shrink-0 text-right">
                      <span className={`block text-lg font-semibold tabular-nums ${s.meets ? "text-present" : "text-absent"}`}>{s.percent}%</span>
                      <span className="block text-xs text-brand-800/60">
                        {s.attended}/{s.held}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <StudentDetailModal student={detail} courseId={courseId} range={debouncedRange} threshold={threshold} onClose={() => setDetail(null)} />
    </>
  );
}
