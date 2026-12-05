import { useState, type FormEvent } from "react";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useCreateStudent, useUpdateStudent } from "./hooks";
import type { Student } from "./students.api";

type Props = { open: boolean; onClose: () => void; student: Student | null };

// The parent changes `key` on every open, so the fields and any old error start fresh.
export function StudentFormModal({ open, onClose, student }: Props) {
  const [name, setName] = useState(student?.name ?? "");
  const [matricNumber, setMatricNumber] = useState(student?.matricNumber ?? "");
  const create = useCreateStudent();
  const update = useUpdateStudent();
  const mutation = student ? update : create;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const input = { name: name.trim(), matricNumber: matricNumber.trim() };
    if (student) await update.mutateAsync({ id: student.id, input }).then(onClose, () => {});
    else await create.mutateAsync(input).then(onClose, () => {});
  }

  const err = mutation.error;
  const error =
    err instanceof ApiError ? (err.code === "DUPLICATE" ? "A student with this matric number already exists. If you removed them earlier, they are still on file." : err.message) : err ? "Something went wrong" : null;

  return (
    <Modal open={open} onClose={onClose} title={student ? "Edit student" : "Add student"}>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="s-name" className="block text-sm font-medium">
          Full name
        </label>
        <input id="s-name" className={`${inputClass} mt-1`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />

        <label htmlFor="s-matric" className="mt-4 block text-sm font-medium">
          Matric number
        </label>
        <input
          id="s-matric"
          className={`${inputClass} mt-1 uppercase`}
          value={matricNumber}
          onChange={(e) => setMatricNumber(e.target.value)}
          placeholder="e.g. 2019/1/12345XX"
          autoCapitalize="characters"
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
          <Button type="submit" className="flex-1" disabled={mutation.isPending || !name.trim() || !matricNumber.trim()}>
            {mutation.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
