"use client";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function StartButton({ testId, label = "Start" }: { testId: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    const res = await fetch("/api/attempts", { method: "POST", body: JSON.stringify({ testId }) });
    const data = await res.json();
    if (res.ok) return router.push(`/attempts/${data.id}`);
    toast.error(data.error);
    setBusy(false);
  }
  return <Button size="sm" variant={label === "Start" ? "outline" : "default"} onClick={start} disabled={busy}><Play />{busy ? "Opening…" : label}</Button>;
}
