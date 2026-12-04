import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { studentsApi, type StudentInput } from "./students.api";

const KEY = ["students"] as const;

export const useStudents = () => useQuery({ queryKey: KEY, queryFn: studentsApi.list });

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: KEY });
}

export function useCreateStudent() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: StudentInput) => studentsApi.create(input), onSuccess: invalidate });
}

export function useUpdateStudent() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StudentInput }) => studentsApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useRemoveStudent() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (id: string) => studentsApi.remove(id), onSuccess: invalidate });
}

export function useConfirmImport() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (students: StudentInput[]) => studentsApi.confirmImport(students), onSuccess: invalidate });
}
