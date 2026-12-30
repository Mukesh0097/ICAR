import type { Attempt, Breakdown, Response } from "./types";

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

export function byDifficulty(responses: Response[]) {
  return merge(responses.flatMap((r) => r.q.difficulty ? [{
    id: r.q.difficulty, correct: +(r.result === "correct"), wrong: +(r.result === "wrong"),
    skipped: +(r.result !== "correct" && r.result !== "wrong"), timeMs: r.timeMs,
  }] : [])).sort((a, b) => ["easy", "medium", "hard"].indexOf(a.id) - ["easy", "medium", "hard"].indexOf(b.id));
}

/** Topics to revise after one test: anything under the bar, worst first. */
export const toRevise = (topics: Breakdown[], limit = 5) =>
  topics.filter((t) => accuracy(t) < WEAK.belowPercent).sort((a, b) => accuracy(a) - accuracy(b) || seen(b) - seen(a)).slice(0, limit);

export const strong = (topics: Breakdown[]) =>
  topics.filter((t) => seen(t) >= 5 && accuracy(t) >= 80).sort((a, b) => accuracy(b) - accuracy(a));
