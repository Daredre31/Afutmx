import { api } from "../../lib/api";

export type Student = { id: string; name: string; matricNumber: string };
export type StudentInput = { name: string; matricNumber: string };

export type PreviewStatus = "valid" | "invalid" | "duplicate_in_file" | "already_exists";

export type PreviewRow = {
  row: number;
  name: string;
  matricNumber: string;
  status: PreviewStatus;
  reason?: string;
};

export type ImportPreview = {
  summary: { total: number; valid: number; invalid: number; duplicateInFile: number; alreadyExists: number };
  rows: PreviewRow[];
};

/*
 * Every call to the students endpoints lives in this one file. If the backend routes or
 * response shapes differ from these, this is the only place that needs changing.
 */
export const studentsApi = {
  // The API returns pages (max 200 each); fetch them all so the whole class is on screen.
  list: async () => {
    const all: Student[] = [];
    for (let page = 1; ; page++) {
      const d = await api<{ students: Student[]; totalPages: number }>(`/students?limit=200&page=${page}`);
      all.push(...d.students);
      if (page >= d.totalPages) return all;
    }
  },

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
    api<{ inserted: number }>("/students/import/confirm", { method: "POST", body: { students } }),
};
