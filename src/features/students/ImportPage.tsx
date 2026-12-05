import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { inputClass } from "../../components/ui";
import { useConfirmImport } from "./hooks";
import { studentsApi, type ImportPreview, type PreviewRow } from "./students.api";

type Mode = "paste" | "file";

const badge: Record<PreviewRow["status"], string> = {
  valid: "bg-green-100 text-green-800",
  already_exists: "bg-amber-100 text-amber-800",
  duplicate_in_file: "bg-amber-100 text-amber-800",
  invalid: "bg-red-100 text-red-800",
};
const badgeLabel: Record<PreviewRow["status"], string> = {
  valid: "New",
  already_exists: "Exists",
  duplicate_in_file: "Repeated",
  invalid: "Invalid",
};

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : e ? "Something went wrong" : null);

export function ImportPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("paste");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);

  const previewMutation = useMutation({
    mutationFn: () => (mode === "file" && file ? studentsApi.previewFile(file) : studentsApi.previewText(text)),
    onSuccess: setPreview,
  });
  const confirm = useConfirmImport();

  const newRows = preview?.rows.filter((r) => r.status === "valid") ?? [];
  const canPreview = mode === "paste" ? text.trim().length > 0 : file !== null;

  function reset() {
    setPreview(null);
    previewMutation.reset();
    confirm.reset();
  }

  function doConfirm() {
    const students = newRows.map((r) => ({ name: r.name, matricNumber: r.matricNumber }));
    confirm.mutate(students, { onSuccess: (res) => navigate("/students", { state: { imported: res.inserted } }) });
  }

  return (
    <>
      <Link to="/students" className="text-sm text-brand-700">
        ← Students
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Import class list</h1>
      <p className="mt-1 text-sm text-brand-800/70">Nothing is saved until you check the preview and confirm.</p>

      {!preview && (
        <div className="glass mt-5 rounded-3xl p-4 sm:p-6">
          <div className="mb-4 inline-flex rounded-2xl bg-white/60 p-1" role="tablist">
            {(["paste", "file"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-xl px-4 py-1.5 text-sm font-medium ${mode === m ? "bg-brand-600 text-white" : "text-brand-800"}`}
              >
                {m === "paste" ? "Paste text" : "Excel / CSV file"}
              </button>
            ))}
          </div>

          {mode === "paste" ? (
            <>
              <textarea
                className={`${inputClass} h-56 font-mono text-sm`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={"Ada Okafor, 2019/1/12345XX\nTunde Bello, 2019/1/12346XX"}
                aria-label="Class list text"
              />
              <p className="mt-2 text-xs text-brand-800/60">One student per line: full name, then matric number.</p>
            </>
          ) : (
            <>
              <input
                type="file"
                accept=".xlsx,.csv,.txt"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
                aria-label="Class list file"
              />
              <p className="mt-2 text-xs text-brand-800/60">A sheet with name and matric number columns.</p>
            </>
          )}

          {previewMutation.isError && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
              {errMsg(previewMutation.error)}
            </p>
          )}

          <Button className="mt-5 w-full sm:w-auto" disabled={!canPreview || previewMutation.isPending} onClick={() => previewMutation.mutate()}>
            {previewMutation.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : "Preview"}
          </Button>
        </div>
      )}

      {preview && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className={`rounded-full px-3 py-1 ${badge.valid}`}>{preview.summary.valid} new</span>
            <span className={`rounded-full px-3 py-1 ${badge.already_exists}`}>
              {preview.summary.alreadyExists + preview.summary.duplicateInFile} skipped
            </span>
            <span className={`rounded-full px-3 py-1 ${badge.invalid}`}>{preview.summary.invalid} invalid</span>
          </div>
          <p className="mt-2 text-xs text-brand-800/60">Only the new rows are imported. Students already in the list, repeated rows, and invalid rows are skipped.</p>

          <ul className="glass mt-4 divide-y divide-brand-100/80 overflow-hidden rounded-3xl">
            {preview.rows.map((r) => (
              <li key={r.row} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-7 shrink-0 text-xs text-brand-800/40">{r.row}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.name || "(no name)"}</p>
                  <p className="font-mono text-xs text-brand-800/60">{r.matricNumber || "(no matric number)"}</p>
                  {r.reason && <p className={`text-xs ${r.status === "invalid" ? "text-red-700" : "text-amber-700"}`}>{r.reason}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[r.status]}`}>{badgeLabel[r.status]}</span>
              </li>
            ))}
          </ul>

          {confirm.isError && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-700">
              {errMsg(confirm.error)}
            </p>
          )}

          <div className="mt-5 flex gap-3">
            <Button variant="ghost" onClick={reset}>
              Start over
            </Button>
            <Button className="flex-1 sm:flex-none" disabled={newRows.length === 0 || confirm.isPending} onClick={doConfirm}>
              {confirm.isPending ? (
                <Spinner className="size-4 border-white/40 border-t-white" />
              ) : (
                `Import ${newRows.length} student${newRows.length === 1 ? "" : "s"}`
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
