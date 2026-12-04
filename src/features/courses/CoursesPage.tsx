import { useState } from "react";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { useCourses, useRemoveCourse } from "./hooks";
import { CourseFormModal } from "./CourseFormModal";
import type { Course } from "./courses.api";

export function CoursesPage() {
  const { data, isPending, isError, error, refetch } = useCourses();
  const remove = useRemoveCourse();

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<Course | null>(null);
  const [removing, setRemoving] = useState<Course | null>(null);

  const openForm = (course: Course | null) => {
    setEditing(course);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Courses</h1>
          <p className="mt-1 text-sm text-brand-800/70">The courses you take attendance for.</p>
        </div>
        <Button onClick={() => openForm(null)}>Add</Button>
      </div>

      {isPending && (
        <div className="grid place-items-center py-16">
          <Spinner className="size-8" />
        </div>
      )}

      {isError && (
        <div className="glass rounded-3xl p-6 text-center">
          <p className="font-medium">Couldn't load courses</p>
          <p className="mt-1 text-sm text-brand-800/70">{error instanceof ApiError ? error.message : "Try again."}</p>
          <Button className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && data.length === 0 && (
        <div className="glass rounded-3xl px-6 py-14 text-center">
          <p className="font-medium">No courses yet</p>
          <p className="mt-1 text-sm text-brand-800/60">Add the courses you take attendance for, like CSC 301.</p>
          <Button className="mt-5" onClick={() => openForm(null)}>
            Add course
          </Button>
        </div>
      )}

      {data && data.length > 0 && (
        <ul className="glass divide-y divide-brand-100/80 overflow-hidden rounded-3xl">
          {data.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-semibold text-brand-700">{c.code}</p>
                <p className="truncate text-sm">{c.title}</p>
              </div>
              <button onClick={() => openForm(c)} className="rounded-xl px-3 py-1.5 text-sm text-brand-700 active:bg-brand-100/70">
                Edit
              </button>
              <button onClick={() => setRemoving(c)} className="rounded-xl px-3 py-1.5 text-sm text-red-600 active:bg-red-50">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <CourseFormModal key={formKey} open={formOpen} onClose={() => setFormOpen(false)} course={editing} />

      <Modal open={removing !== null} onClose={() => setRemoving(null)} title="Remove course?">
        <p className="text-sm text-brand-800/80">
          <strong>{removing?.code}</strong> will be removed from your course list. Past attendance for it stays unchanged.
        </p>
        {remove.isError && <p className="mt-3 text-sm text-red-700">Couldn't remove. Try again.</p>}
        <div className="mt-6 flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={() => setRemoving(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={remove.isPending}
            onClick={() => removing && remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
          >
            {remove.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Remove"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
