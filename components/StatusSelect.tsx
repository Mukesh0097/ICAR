"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProgressStatus } from "@/lib/types";

export function StatusSelect({ topicId, initial }: { topicId: string; initial: ProgressStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  async function change(next: ProgressStatus) {
    const previous = status;
    setStatus(next);
    const res = await fetch("/api/progress", { method: "PUT", body: JSON.stringify({ topicId, status: next }) }).catch(() => null);
    if (!res?.ok) { setStatus(previous); alert("Could not save"); }
    else router.refresh();
  }
  const colour = { "not-started": "", studying: "text-amber-600", completed: "text-green-600" }[status];
  return (
    <select aria-label="Status" value={status} onChange={(e) => change(e.target.value as ProgressStatus)}
      className={`rounded-lg border border-neutral-400 bg-white px-2 py-1 text-sm dark:bg-neutral-900 ${colour}`}>
      <option value="not-started">Not started</option>
      <option value="studying">Studying</option>
      <option value="completed">Completed</option>
    </select>
  );
}
