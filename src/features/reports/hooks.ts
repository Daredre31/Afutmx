import { useQuery } from "@tanstack/react-query";
import { reportsApi, type Range } from "./reports.api";

// The threshold is not part of the key: the screen applies it locally, so changing it needs no new request.
export const useCourseSummary = (courseId: string, range: Range, includeMarks: boolean, enabled = true) =>
  useQuery({
    queryKey: ["summary", courseId, range.from ?? "", range.to ?? "", includeMarks],
    queryFn: () => reportsApi.summary(courseId, range, includeMarks),
    enabled: enabled && courseId !== "",
    staleTime: 15_000,
  });
