"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartButton({ testId, label = "Start" }: { testId: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    const res = await fetch("/api/attempts", { method: "POST", body: JSON.stringify({ testId }) });
    const data = await res.json();
    if (res.ok) return router.push(`/attempts/${data.id}`);
    alert(data.error);
    setBusy(false);
  }
  return <button className="btn-primary" onClick={start} disabled={busy}>{busy ? "Opening…" : label}</button>;
}
