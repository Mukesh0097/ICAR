"use client";
import { ChevronLeft, ChevronRight, Flag, LayoutGrid, Timer, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { AlertDialog, Dialog } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { Letter } from "@/components/Review";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { PublicAttempt } from "@/lib/attempts";
import { cn } from "@/lib/utils";

type Q = PublicAttempt["questions"][number];
const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
};

export function TestScreen({ attempt }: { attempt: PublicAttempt }) {
  const router = useRouter();
  const [qs, setQs] = useState<Q[]>(() => attempt.questions.map((q, i) => (i === 0 ? { ...q, visited: true } : q)));
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState(attempt.remainingMs);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Refs hold the latest values for timers and page-hide handlers.
  const data = useRef(qs);
  const at = useRef(0);
  const dirty = useRef(new Set<number>([0]));
  const since = useRef<number | null>(null);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const done = useRef(false);
  const endsAt = useRef<number | null>(null);

  const update = useCallback((i: number, patch: Partial<Q>) => {
    data.current = data.current.map((q, k) => (k === i ? { ...q, ...patch } : q));
    dirty.current.add(i);
    setQs(data.current);
  }, []);

  /** Adds the time spent on the open question while the page was visible. */
  const tick = useCallback(() => {
    const now = performance.now();
    if (since.current !== null) update(at.current, { timeMs: data.current[at.current].timeMs + (now - since.current) });
    since.current = document.visibilityState === "visible" ? now : null;
  }, [update]);

  const send = useCallback(async (keepalive = false) => {
    const indexes = [...dirty.current];
    if (!indexes.length) return true;
    dirty.current.clear();
    const items = indexes.map((i) => {
      const { selected, marked, visited, timeMs } = data.current[i];
      return { i, selected, marked, visited, timeMs };
    });
    try {
      const res = await fetch(`/api/attempts/${attempt.id}`, { method: "PATCH", body: JSON.stringify({ items }), keepalive });
      if (res.status === 409) { done.current = true; router.refresh(); return false; }
      if (!res.ok) throw new Error();
      setError("");
      return true;
    } catch {
      indexes.forEach((i) => dirty.current.add(i));
      setError("Not saved. Check your connection; retrying.");
      return false;
    }
  }, [attempt.id, router]);

  // Saves run one after another, so an older save cannot overwrite a newer one.
  const save = useCallback(() => (queue.current = queue.current.then(() => send())), [send]);

  const finish = useCallback(async () => {
    if (done.current) return;
    done.current = true;
    setSubmitting(true);
    tick();
    await save();
    const res = await fetch(`/api/attempts/${attempt.id}/submit`, { method: "POST" }).catch(() => null);
    if (res?.ok) return router.refresh();
    done.current = false;
    setSubmitting(false);
    setError("Could not submit. Check your connection and press Submit again.");
  }, [attempt.id, router, save, tick]);

  useEffect(() => {
    // The server says how long is left, so the device clock does not matter.
    endsAt.current = performance.now() + attempt.remainingMs;
    since.current = performance.now();
    let count = 0;
    const timer = setInterval(() => {
      const remaining = Math.max(0, endsAt.current! - performance.now());
      setLeft(remaining);
      if (remaining === 0 && count % 5 === 0) void finish();
      if (++count % 10 === 0 && !done.current) { tick(); void save(); }
    }, 1000);
    const hidden = () => {
      if (done.current) return;
      tick();
      if (document.visibilityState === "hidden") void send(true);
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", hidden);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", hidden); window.removeEventListener("pagehide", hidden); };
  }, [attempt.remainingMs, finish, save, send, tick]);

  function go(i: number) {
    tick();
    at.current = i;
    setCurrent(i);
    update(i, { visited: true });
    void save();
  }
  function answer(patch: Partial<Q>) {
    tick();
    update(current, patch);
    void save();
  }

  async function leave() {
    tick();
    await save();
    router.push("/tests");
  }

  const q = qs[current];
  const answered = qs.filter((x) => x.selected !== null).length;
  const tone = (x: Q) =>
    x.marked ? "border-review bg-review text-white" : x.selected !== null ? "border-success bg-success text-white dark:text-black"
      : x.visited ? "border-danger/50 bg-danger/15" : "bg-card";

  const palette = (
    <>
      <div className="grid grid-cols-5 gap-2">
        {qs.map((x, i) => (
          <button key={i} onClick={() => go(i)} aria-label={`Question ${i + 1}`} aria-current={i === current}
            className={cn("h-10 rounded-lg border text-sm font-semibold tabular-nums", tone(x), i === current && "ring-3 ring-primary")}>{i + 1}</button>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        {[["bg-success", "Answered"], ["bg-review", "Marked (answer counts)"], ["bg-danger/30", "Seen, no answer"], ["border bg-card", "Not seen"]].map(([c, l]) =>
          <li key={l} className="flex items-center gap-2"><span className={cn("size-3 shrink-0 rounded", c)} />{l}</li>)}
      </ul>
      <AlertDialog.Root>
        <AlertDialog.Trigger asChild><Button className="mt-4 w-full" disabled={submitting}>{submitting ? "Submitting…" : "Submit test"}</Button></AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-60 bg-black/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-60 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-5 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold">Submit this test?</AlertDialog.Title>
            <AlertDialog.Description className="mt-1 text-sm text-muted-foreground">{answered} answered, {qs.length - answered} unanswered. You cannot change answers afterwards.</AlertDialog.Description>
            <div className="mt-5 flex justify-end gap-2">
              <AlertDialog.Cancel asChild><Button variant="outline">Keep going</Button></AlertDialog.Cancel>
              <AlertDialog.Action asChild><Button onClick={() => void finish()}>Submit</Button></AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );

  // Covers the site navigation so nothing distracts during a test.
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
          <Button variant="ghost" size="icon" aria-label="Leave test (timer keeps running)" onClick={() => void leave()}><X /></Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold">{attempt.title}</h1>
            <p className="text-xs text-muted-foreground">{answered}/{qs.length} answered · +{attempt.rules.marks} / −{attempt.rules.negative}</p>
          </div>
          <span role="timer" className={cn("flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 font-mono text-base tabular-nums", left < 60_000 && "bg-danger/15 text-danger")}>
            <Timer className="size-4" />{clock(left)}
          </span>
        </div>
        <Progress value={Math.round((100 * answered) / qs.length)} label="Answered" className="h-1 rounded-none" />
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-[1fr_18rem]">
          <div>
            {error && <p role="alert" className="mb-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
            <div className="mb-3 flex flex-wrap gap-2"><Badge tone="primary">Question {current + 1} of {qs.length}</Badge><Badge>{q.section}</Badge></div>
            <p className="mb-4 text-lg leading-relaxed whitespace-pre-wrap">{q.stem}</p>
            <div className="space-y-2.5">
              {q.options.map((o, i) => (
                <label key={i} data-clickable className={cn("flex items-center gap-3 rounded-xl border bg-card p-3.5 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-primary/40",
                  q.selected === i ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                  <input type="radio" name="option" className="sr-only" checked={q.selected === i} onChange={() => answer({ selected: i })} disabled={submitting} />
                  <Letter i={i} className={cn("size-7", q.selected === i && "border-primary bg-primary text-primary-foreground")} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => answer({ marked: !q.marked })}><Flag />{q.marked ? "Unmark" : "Mark for review"}</Button>
              <Button variant="ghost" size="sm" disabled={q.selected === null} onClick={() => answer({ selected: null })}>Clear answer</Button>
            </div>
          </div>
          <Card className="hidden h-fit md:block">{palette}</Card>
        </div>
      </div>

      <footer className="border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <Button variant="outline" disabled={current === 0} onClick={() => go(current - 1)}><ChevronLeft />Previous</Button>
          <Dialog.Root>
            <Dialog.Trigger asChild><Button variant="ghost" className="md:hidden"><LayoutGrid />All questions</Button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
              <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-2xl border-t bg-card p-4 pb-8 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <Dialog.Title className="font-semibold">Questions</Dialog.Title>
                  <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close"><X /></Button></Dialog.Close>
                </div>
                {palette}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <Button disabled={current === qs.length - 1} onClick={() => go(current + 1)}>Next<ChevronRight /></Button>
        </div>
      </footer>
    </div>
  );
}
