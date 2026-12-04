import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useRemoveStudent, useStudents } from "./hooks";
import { StudentFormModal } from "./StudentFormModal";
import type { Student } from "./students.api";

export function StudentsPage() {
  const { data, isPending, isError, error, refetch } = useStudents();
  const remove = useRemoveStudent();
  const imported = (useLocation().state as { imported?: number } | null)?.imported;

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0); // new key on every open = fresh fields and errors
  const [editing, setEditing] = useState<Student | null>(null);
  const [removing, setRemoving] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!data) return [];
    return q ? data.filter((s) => s.name.toLowerCase().includes(q) || s.matricNumber.toLowerCase().includes(q)) : data;
  }, [data, search]);

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };
  const openEdit = (s: Student) => {
    setEditing(s);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Students</h1>
          <p className="mt-1 text-sm text-brand-800/70">{data ? `${data.length} in your class list` : "Your class list."}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/students/import"
            className="inline-flex items-center rounded-2xl border border-white/70 bg-white/60 px-4 py-2.5 text-sm font-medium text-brand-800 active:bg-white/90"
          >
            Import
          </Link>
          <Button onClick={openAdd}>Add</Button>
        </div>
      </div>

      {imported !== undefined && (
        <p role="status" className="mb-4 rounded-2xl bg-green-50/80 px-4 py-3 text-sm text-green-800">
          Imported {imported} student{imported === 1 ? "" : "s"}.
        </p>
      )}

      {isPending && (
        <div className="grid place-items-center py-16">
          <Spinner className="size-8" />
        </div>
      )}

      {isError && (
        <div className="glass rounded-3xl p-6 text-center">
          <p className="font-medium">Couldn't load students</p>
          <p className="mt-1 text-sm text-brand-800/70">{error instanceof ApiError ? error.message : "Try again."}</p>
          <Button className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && data.length === 0 && (
        <div className="glass rounded-3xl px-6 py-14 text-center">
          <p className="font-medium">No students yet</p>
          <p className="mt-1 text-sm text-brand-800/60">Import your class list from Excel, CSV or pasted text, or add one by one.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/students/import" className="rounded-2xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white">
              Import class list
            </Link>
            <Button variant="ghost" onClick={openAdd}>
              Add student
            </Button>
          </div>
        </div>
      )}

      {data && data.length > 0 && (
        <>
          <input
            className={`${inputClass} mb-4`}
            type="search"
            placeholder="Search name or matric number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search students"
          />

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-brand-800/60">No match for "{search}"</p>
          ) : (
            <ul className="glass divide-y divide-brand-100/80 overflow-hidden rounded-3xl">
              {filtered.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="font-mono text-xs text-brand-800/60">{s.matricNumber}</p>
                  </div>
                  <button onClick={() => openEdit(s)} className="rounded-xl px-3 py-1.5 text-sm text-brand-700 active:bg-brand-100/70">
                    Edit
                  </button>
                  <button onClick={() => setRemoving(s)} className="rounded-xl px-3 py-1.5 text-sm text-red-600 active:bg-red-50">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <StudentFormModal key={formKey} open={formOpen} onClose={() => setFormOpen(false)} student={editing} />

      <Modal open={removing !== null} onClose={() => setRemoving(null)} title="Remove student?">
        <p className="text-sm text-brand-800/80">
          <strong>{removing?.name}</strong> will be removed from your class list. Past attendance records that include them stay
          unchanged.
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
