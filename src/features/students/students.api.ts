import { api } from "../../lib/api";

export type Student = { id: string; name: string; matricNumber: string };
export type StudentInput = { name: string; matricNumber: string };

export type PreviewRow = {
  line: number;
  name: string;
  matricNumber: string;
  status: "new" | "duplicate" | "invalid";
  reason?: string;
};

export type ImportPreview = {
  rows: PreviewRow[];
  summary: { total: number; new: number; duplicate: number; invalid: number };
};

/*
 * Every call to the students endpoints lives in this one file. If the backend routes or
 * response shapes differ from these, this is the only place that needs changing.
 */
export const studentsApi = {
  list: () => api<{ students: Student[] }>("/students").then((d) => d.students),

  create: (input: StudentInput) =>
    api<{ student: Student }>("/students", { method: "POST", body: input }).then((d) => d.student),

  update: (id: string, input: StudentInput) =>
    api<{ student: Student }>(`/students/${id}`, { method: "PATCH", body: input }).then((d) => d.student),

  remove: (id: string) => api<unknown>(`/students/${id}`, { method: "DELETE" }),

  previewText: (text: string) => api<ImportPreview>("/students/import/preview", { method: "POST", body: { text } }),

  previewFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api<ImportPreview>("/students/import/preview", { method: "POST", body: form });
  },

  confirmImport: (students: StudentInput[]) =>
    api<{ created: number }>("/students/import/confirm", { method: "POST", body: { students } }),
};
