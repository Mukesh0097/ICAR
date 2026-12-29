import type { Attempt, Breakdown } from "./types";

export function merge(rows: Breakdown[]) {
  const map = new Map<string, Breakdown>();
  for (const r of rows) {
    const m = map.get(r.id) ?? { id: r.id, correct: 0, wrong: 0, skipped: 0, timeMs: 0 };
    m.correct += r.correct; m.wrong += r.wrong; m.skipped += r.skipped; m.timeMs += r.timeMs;
    map.set(r.id, m);
  }
  return [...map.values()];
}
export const seen = (b: Breakdown) => b.correct + b.wrong + b.skipped;
/** Skipped questions count against accuracy: the marks were not won. */
export const accuracy = (b: Breakdown) => (seen(b) ? Math.round((100 * b.correct) / seen(b)) : 0);
export const secondsEach = (b: Breakdown) => (seen(b) ? Math.round(b.timeMs / seen(b) / 1000) : 0);
export const WEAK = { minQuestions: 3, belowPercent: 60 };

export function summarise(attempts: Pick<Attempt, "result">[]) {
  const results = attempts.flatMap((a) => a.result ?? []);
  const byTopic = merge(results.flatMap((r) => r.byTopic));
  return {
    bySubject: merge(results.flatMap((r) => r.bySubject)),
    byTopic,
    lostToNegative: Math.round(results.reduce((s, r) => s + r.lostToNegative, 0) * 100) / 100,
    weak: byTopic.filter((t) => seen(t) >= WEAK.minQuestions && accuracy(t) < WEAK.belowPercent)
      .sort((a, b) => accuracy(a) - accuracy(b)),
  };
}
