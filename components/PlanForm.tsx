"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { PlanSettings } from "@/lib/planner";

const FIELDS = [
  ["weekdayMinutes", "Weekday minutes"], ["weekendMinutes", "Weekend minutes"],
  ["dailyQuestions", "Questions a day"], ["mockEveryDays", "Mock every (days)"],
] as const;

export function PlanForm({ initial }: { initial: PlanSettings }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/plan", { method: "PUT", body: JSON.stringify(v) }).catch(() => null);
    if (res?.ok) { toast.success("Plan saved"); router.refresh(); } else toast.error("Check the numbers and the date");
    setBusy(false);
  }
  const box = "mt-1 block w-full rounded-lg border bg-card px-3 py-2 text-sm";
  return (
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
      {FIELDS.map(([key, label]) => (
        <label key={key} className="text-sm">{label}
          <input type="number" min={0} required className={box} value={v[key]} onChange={(e) => setV({ ...v, [key]: Number(e.target.value) })} />
        </label>
      ))}
      <label className="text-sm">Exam date
        <input type="date" className={box} value={v.examDate} onChange={(e) => setV({ ...v, examDate: e.target.value })} />
      </label>
      <div className="self-end"><Button type="submit" disabled={busy}>Save plan</Button></div>
    </form>
  );
}
