import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sessionsApi, type Changes } from "./sessions.api";

export const useSessions = () =>
  useInfiniteQuery({
    queryKey: ["sessions"],
    queryFn: ({ pageParam }) => sessionsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });

export const useSession = (id: string) =>
  useQuery({
    queryKey: ["session", id],
    queryFn: () => sessionsApi.get(id),
    // The marking screen keeps its own local state; don't let a background refetch replace it mid-lecture.
    staleTime: Infinity,
    refetchOnMount: "always",
  });

export const useAudit = (id: string, enabled: boolean) =>
  useQuery({ queryKey: ["session", id, "audit"], queryFn: () => sessionsApi.audit(id), enabled });

function useRefreshSessions() {
  const qc = useQueryClient();
  return (id?: string) => {
    qc.invalidateQueries({ queryKey: ["sessions"] });
    if (id) qc.invalidateQueries({ queryKey: ["session", id] });
  };
}

export function useOpenSession() {
  const refresh = useRefreshSessions();
  return useMutation({ mutationFn: sessionsApi.open, onSuccess: () => refresh() });
}

export function useLockSession() {
  const refresh = useRefreshSessions();
  return useMutation({ mutationFn: (id: string) => sessionsApi.lock(id), onSuccess: (_s, id) => refresh(id) });
}

export function useCorrectSession(id: string) {
  const refresh = useRefreshSessions();
  return useMutation({
    mutationFn: (input: Changes & { reason: string }) => sessionsApi.correct(id, input),
    onSuccess: () => refresh(id),
  });
}

export function useDeleteSession() {
  const refresh = useRefreshSessions();
  return useMutation({ mutationFn: (id: string) => sessionsApi.remove(id), onSuccess: () => refresh() });
}
