import type { Breakdown, Response, Result, Rules } from "./types";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function gradeOne(selected: number | null | undefined, answer: number) {
  if (selected === null || selected === undefined) return "skipped" as const;
  return selected === answer ? ("correct" as const) : ("wrong" as const);
}

export function score(responses: Response[], rules: Rules): { responses: Response[]; result: Result } {
  const subjects = new Map<string, Breakdown>();
  const topics = new Map<string, Breakdown>();
  const totals = { correct: 0, wrong: 0, skipped: 0 };
  const graded = responses.map((r) => {
    const result = gradeOne(r.selected, r.q.answer);
    totals[result]++;
    for (const [map, id] of [[subjects, r.subjectId], [topics, r.topicId]] as const) {
      const row = map.get(id) ?? { id, correct: 0, wrong: 0, skipped: 0, timeMs: 0 };
      row[result]++;
      row.timeMs += r.timeMs;
      map.set(id, row);
    }
    return { ...r, result };
  });
  const lost = totals.wrong * rules.negative;
  return {
    responses: graded,
    result: {
      ...totals,
      score: round2(totals.correct * rules.marks - lost),
      maxScore: round2(responses.length * rules.marks),
      lostToNegative: round2(lost),
      bySubject: [...subjects.values()],
      byTopic: [...topics.values()],
    },
  };
}

/** Grace period for a save that left the browser just before time ran out. */
export const GRACE_MS = 5_000;
export const isExpired = (deadlineAt: Date, now = new Date()) => now.getTime() > deadlineAt.getTime() + GRACE_MS;
