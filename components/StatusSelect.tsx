"use client";
import { Check, ChevronDown, Circle, CircleCheck, CircleDot } from "lucide-react";
import { useRouter } from "next/navigation";
import { Select } from "radix-ui";
import { useState } from "react";
import { toast } from "sonner";
import type { ProgressStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const options = [
  { value: "not-started", label: "Not started", icon: Circle, colour: "text-muted-foreground" },
  { value: "studying", label: "Studying", icon: CircleDot, colour: "text-warning" },
  { value: "completed", label: "Completed", icon: CircleCheck, colour: "text-success" },
] as const;

export function StatusSelect({ topicId, initial }: { topicId: string; initial: ProgressStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  async function change(next: ProgressStatus) {
    const previous = status;
    setStatus(next);
    const res = await fetch("/api/progress", { method: "PUT", body: JSON.stringify({ topicId, status: next }) }).catch(() => null);
    if (!res?.ok) { setStatus(previous); toast.error("Could not save"); }
    else router.refresh();
  }
  const current = options.find((o) => o.value === status)!;
  return (
    <Select.Root value={status} onValueChange={(v) => change(v as ProgressStatus)}>
      <Select.Trigger aria-label="Status" className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border bg-card px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-primary/40">
        <current.icon className={cn("size-4", current.colour)} />
        <span className="hidden sm:inline"><Select.Value /></span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" align="end" sideOffset={4} className="z-50 rounded-lg border bg-card p-1 shadow-lg">
          <Select.Viewport>
            {options.map((o) => (
              <Select.Item key={o.value} value={o.value} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm outline-none data-highlighted:bg-muted">
                <o.icon className={cn("size-4", o.colour)} />
                <Select.ItemText>{o.label}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto pl-3"><Check className="size-4" /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
