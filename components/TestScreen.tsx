"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicAttempt } from "@/lib/attempts";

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

  const q = qs[current];
  const answered = qs.filter((x) => x.selected !== null).length;
  const tone = (x: Q) =>
    x.marked ? "bg-purple-600 text-white" : x.selected !== null ? "bg-green-600 text-white" : x.visited ? "bg-red-500/30" : "";

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white py-2 dark:bg-neutral-950">
        <h1 className="truncate font-semibold">{attempt.title}</h1>
        <span className={`font-mono text-lg ${left < 60_000 ? "text-red-600" : ""}`} role="timer">{clock(left)}</span>
      </div>
      <p className="mb-3 text-sm text-neutral-500">+{attempt.rules.marks} for correct, −{attempt.rules.negative} for wrong. {answered}/{qs.length} answered.</p>
      {error && <p className="card mb-3 text-red-600">{error}</p>}
      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <div className="card">
          <p className="mb-2 flex gap-2 text-xs"><span className="tag">Question {current + 1}</span><span className="tag">{q.section}</span></p>
          <p className="mb-3 whitespace-pre-wrap">{q.stem}</p>
          <div className="space-y-2">
            {q.options.map((o, i) => (
              <label key={i} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${q.selected === i ? "border-blue-600 bg-blue-600/10" : "border-neutral-300 dark:border-neutral-700"}`}>
                <input type="radio" name="option" checked={q.selected === i} onChange={() => answer({ selected: i })} disabled={submitting} />
                <span>{o}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn" disabled={current === 0} onClick={() => go(current - 1)}>Previous</button>
            <button className="btn" disabled={current === qs.length - 1} onClick={() => go(current + 1)}>Next</button>
            <button className="btn" onClick={() => answer({ marked: !q.marked })}>{q.marked ? "Unmark" : "Mark for review"}</button>
            <button className="btn" disabled={q.selected === null} onClick={() => answer({ selected: null })}>Clear</button>
          </div>
        </div>
        <aside className="card h-fit">
          <div className="grid grid-cols-5 gap-2">
            {qs.map((x, i) => (
              <button key={i} onClick={() => go(i)} aria-label={`Question ${i + 1}`}
                className={`btn !px-0 ${tone(x)} ${i === current ? "ring-2 ring-blue-600" : ""}`}>{i + 1}</button>
            ))}
          </div>
          <p className="mt-3 text-xs text-neutral-500">Green: answered. Purple: marked (an answer still counts). Red: seen, not answered.</p>
          <button className="btn-primary mt-3 w-full" disabled={submitting}
            onClick={() => { if (window.confirm(`Submit? ${qs.length - answered} unanswered.`)) void finish(); }}>
            {submitting ? "Submitting…" : "Submit test"}
          </button>
        </aside>
      </div>
    </div>
  );
}
