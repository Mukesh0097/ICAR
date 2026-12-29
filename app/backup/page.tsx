"use client";
import { useState } from "react";

const PAGE = 10;
type Backup = { app: string; version: number; progress: unknown[]; mistakes: unknown[]; attempts: unknown[] };

async function post(body: unknown) {
  const res = await fetch("/api/backup", { method: "POST", body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Import failed");
  return data as { skipped: number };
}

export default function BackupPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setMessage("Working…");
    try { setMessage(await task()); } catch (e) { setMessage((e as Error).message); }
    setBusy(false);
  }

  const exportAll = () => run(async () => {
    const out: Backup = { app: "icar-study", version: 1, progress: [], mistakes: [], attempts: [] };
    for (let skip = 0, total = 1; skip < total; skip += PAGE) {
      const res = await fetch(`/api/backup?skip=${skip}`);
      if (!res.ok) throw new Error("Export failed");
      const page = await res.json();
      total = page.total;
      out.progress.push(...page.progress); out.mistakes.push(...page.mistakes); out.attempts.push(...page.attempts);
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
    a.download = `icar-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    return `Exported ${out.attempts.length} attempts.`;
  });

  const importFile = (file: File) => run(async () => {
    const data = JSON.parse(await file.text()) as Backup;
    if (data.app !== "icar-study" || data.version !== 1 || !Array.isArray(data.attempts)) throw new Error("This is not a backup from this site.");
    const batches: unknown[][] = [];
    for (let i = 0; i < data.attempts.length; i += PAGE) batches.push(data.attempts.slice(i, i + PAGE));
    const parts = [{ progress: data.progress, mistakes: data.mistakes }, ...batches.map((attempts) => ({ attempts }))];
    for (const part of parts) await post({ ...part, dryRun: true }); // check everything before writing anything
    let skipped = 0;
    for (const part of parts) skipped += (await post(part)).skipped;
    return `Imported ${data.attempts.length - skipped} attempts.${skipped ? ` Skipped ${skipped} unfinished duplicate(s).` : ""}`;
  });

  return (
    <div className="space-y-4">
      <h1 className="h1">Backup</h1>
      <div className="card">
        <p className="mb-3">Download your progress, attempts and wrong-answer list.</p>
        <button className="btn-primary" disabled={busy} onClick={exportAll}>Export</button>
      </div>
      <div className="card">
        <p className="mb-3">Restore from a backup file. Matching records are replaced; nothing is deleted.</p>
        <input type="file" accept="application/json" disabled={busy}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f && confirm("Import this backup?")) void importFile(f); }} />
      </div>
      {message && <p className="card">{message}</p>}
    </div>
  );
}
