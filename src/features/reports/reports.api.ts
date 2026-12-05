import { api, apiBlob } from "../../lib/api";

export type Mark = "P" | "A" | null; // present / absent / not on the class list that day

export type SummaryStudent = {
  id: string;
  name: string;
  matricNumber: string;
  isActive: boolean;
  attended: number;
  held: number;
  percent: number;
  meetsThreshold: boolean;
  marks?: Mark[]; // only present when includeMarks was requested
};

export type CourseSummary = {
  course: { id: string; code: string; title: string };
  threshold: number;
  range: { from: string | null; to: string | null };
  lectures: { id: string; startsAt: string; roster: number; present: number }[];
  openExcluded: number;
  students: SummaryStudent[];
  stats: { students: number; lectures: number; overallPercent: number | null; belowThreshold: number };
};

export type Range = { from?: string; to?: string }; // ISO dates with an offset, as the API requires

function query(range: Range, extra: Record<string, string> = {}) {
  const p = new URLSearchParams(extra);
  if (range.from) p.set("from", range.from);
  if (range.to) p.set("to", range.to);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const reportsApi = {
  summary: (courseId: string, range: Range, includeMarks: boolean) =>
    api<CourseSummary>(`/courses/${courseId}/summary${query(range, includeMarks ? { includeMarks: "true" } : {})}`),

  download: (courseId: string, kind: "pdf" | "xlsx", range: Range, threshold: number) =>
    apiBlob(`/exports/courses/${courseId}/summary/${kind}${query(range, { threshold: String(threshold) })}`),
};
