import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coursesApi, type CourseInput } from "./courses.api";

const KEY = ["courses"] as const;

export const useCourses = () => useQuery({ queryKey: KEY, queryFn: coursesApi.list });

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: KEY });
}

export function useCreateCourse() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: CourseInput) => coursesApi.create(input), onSuccess: invalidate });
}

export function useUpdateCourse() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CourseInput }) => coursesApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useRemoveCourse() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (id: string) => coursesApi.remove(id), onSuccess: invalidate });
}
