import { useState, type FormEvent } from "react";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useCreateCourse, useUpdateCourse } from "./hooks";
import type { Course } from "./courses.api";

type Props = { open: boolean; onClose: () => void; course: Course | null };

// The parent changes `key` on every open, so the fields and any old error start fresh.
export function CourseFormModal({ open, onClose, course }: Props) {
  const [code, setCode] = useState(course?.code ?? "");
  const [title, setTitle] = useState(course?.title ?? "");
  const create = useCreateCourse();
  const update = useUpdateCourse();
  const mutation = course ? update : create;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const input = { code: code.trim(), title: title.trim() };
    if (course) await update.mutateAsync({ id: course.id, input }).then(onClose, () => {});
    else await create.mutateAsync(input).then(onClose, () => {});
  }

  const err = mutation.error;
  const error =
    err instanceof ApiError ? (err.code === "DUPLICATE" ? "A course with this code already exists." : err.message) : err ? "Something went wrong" : null;

  return (
    <Modal open={open} onClose={onClose} title={course ? "Edit course" : "Add course"}>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="c-code" className="block text-sm font-medium">
          Course code
        </label>
        <input
          id="c-code"
          className={`${inputClass} mt-1 uppercase`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. CSC 301"
          autoCapitalize="characters"
          autoFocus
        />

        <label htmlFor="c-title" className="mt-4 block text-sm font-medium">
          Course title
        </label>
        <input
          id="c-title"
          className={`${inputClass} mt-1`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Operating Systems"
        />

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={mutation.isPending || !code.trim() || !title.trim()}>
            {mutation.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
