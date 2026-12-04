import { api } from "../../lib/api";

export type Course = { id: string; code: string; title: string };
export type CourseInput = { code: string; title: string };

// All course endpoints live here. If the backend differs, this is the only file to change.
export const coursesApi = {
  list: () => api<{ courses: Course[] }>("/courses").then((d) => d.courses),
  create: (input: CourseInput) => api<{ course: Course }>("/courses", { method: "POST", body: input }).then((d) => d.course),
  update: (id: string, input: CourseInput) =>
    api<{ course: Course }>(`/courses/${id}`, { method: "PATCH", body: input }).then((d) => d.course),
  remove: (id: string) => api<unknown>(`/courses/${id}`, { method: "DELETE" }),
};
