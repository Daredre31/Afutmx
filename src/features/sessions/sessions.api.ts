import { api, apiBlob } from "../../lib/api";

export type SessionStatus = "open" | "locked";

export type SessionHeader = {
  id: string;
  course: { id: string; code?: string; title?: string };
  startsAt: string;
  status: SessionStatus;
  lockedAt: string | null;
  revision: number;
  counts: { roster: number; present: number; absent: number };
};

export type SessionPage = { sessions: SessionHeader[]; page: number; limit: number; total: number; totalPages: number };

export type RosterStudent = { id: string; name: string; matricNumber: string; present: boolean };
export type SessionDetail = { session: SessionHeader; students: RosterStudent[] };

type Person = { id: string; name?: string; matricNumber?: string };
export type AuditEntry = {
  at: string;
  action: "lock" | "edit_after_lock";
  reason: string | null;
  actor: string;
  added: Person[];
  removed: Person[];
};

export type Changes = { add: string[]; remove: string[] };

// All session endpoints live here, matching the backend's /api/sessions routes.
export const sessionsApi = {
  list: (page: number) => api<SessionPage>(`/sessions?limit=20&page=${page}`),
  get: (id: string) => api<SessionDetail>(`/sessions/${id}`),
  audit: (id: string) => api<{ entries: AuditEntry[] }>(`/sessions/${id}/audit`).then((d) => d.entries),

  open: (input: { courseId: string; startsAt?: string }) =>
    api<{ session: SessionHeader }>("/sessions", { method: "POST", body: input }).then((d) => d.session),

  mark: (id: string, changes: Changes) =>
    api<{ present: number; revision: number }>(`/sessions/${id}/attendance`, { method: "PATCH", body: changes }),

  lock: (id: string) => api<{ session: SessionHeader }>(`/sessions/${id}/lock`, { method: "POST" }).then((d) => d.session),

  correct: (id: string, input: Changes & { reason: string }) =>
    api<{ session: SessionHeader; applied: { added: number; removed: number } }>(`/sessions/${id}/corrections`, {
      method: "POST",
      body: input,
    }),

  remove: (id: string) => api<unknown>(`/sessions/${id}`, { method: "DELETE" }),

  download: (id: string, kind: "pdf" | "xlsx") => apiBlob(`/exports/sessions/${id}/${kind}`),
};
