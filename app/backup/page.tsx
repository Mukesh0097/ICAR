"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";

const PAGE = 10;
type Backup = { app: string; version: number; progress: unknown[]; mistakes: unknown[]; attempts: unknown[];
  bookmarks?: unknown[]; revisions?: unknown[]; plans?: unknown[] };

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
    const out: Backup = { app: "icar-study", version: 1, progress: [], mistakes: [], attempts: [], bookmarks: [], revisions: [], plans: [] };
    for (let skip = 0, total = 1; skip < total; skip += PAGE) {
      const res = await fetch(`/api/backup?skip=${skip}`);
      if (!res.ok) throw new Error("Export failed");
      const page = await res.json();
      total = page.total;
      out.progress.push(...page.progress); out.mistakes.push(...page.mistakes); out.attempts.push(...page.attempts);
      out.bookmarks!.push(...page.bookmarks); out.revisions!.push(...page.revisions); out.plans!.push(...page.plans);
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
    const parts = [{ progress: data.progress, mistakes: data.mistakes, bookmarks: data.bookmarks, revisions: data.revisions, plans: data.plans }, ...batches.map((attempts) => ({ attempts }))];
    for (const part of parts) await post({ ...part, dryRun: true }); // check everything before writing anything
    let skipped = 0;
    for (const part of parts) skipped += (await post(part)).skipped;
    return `Imported ${data.attempts.length - skipped} attempts.${skipped ? ` Skipped ${skipped} unfinished duplicate(s).` : ""}`;
  });

  return (
    <div className="space-y-3">
      <PageHeader title="Backup" description="Keep a copy of your progress." />
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-semibold">Export</p><p className="text-sm text-muted-foreground">Download your progress, attempts, wrong answers, bookmarks, revision history and plan.</p></div>
        <Button disabled={busy} onClick={exportAll}><Download />Export</Button>
      </Card>
      <Card>
        <p className="font-semibold">Restore</p>
        <p className="mb-3 text-sm text-muted-foreground">Matching records are replaced; nothing is deleted.</p>
        <input type="file" accept="application/json" aria-label="Backup file" disabled={busy}
          className="block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:bg-card file:px-4 file:py-2 file:font-medium file:text-foreground hover:file:bg-muted"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f && confirm("Import this backup?")) void importFile(f); }} />
      </Card>
      {message && <Card role="status" className="text-sm">{message}</Card>}
    </div>
  );
}
