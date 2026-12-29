/** The only place marks, timing and negative marking live. */
export const exam = {
  posts: ["T-3", "T-4"],
  functionalGroup: "Information Technology",
  prelims: {
    label: "Prelims", questions: 100, marksEach: 1, negative: 0.25, minutes: 60,
    sections: ["General Knowledge", "General English", "Quantitative Aptitude", "General Agriculture"],
    perSection: 25,
  },
  mains: {
    label: "Mains", questions: 100, marksEach: 3, negative: 1, minutes: 120,
    sections: ["Information Technology"],
    perSection: 100,
  },
  qualifyingPercent: { UR: 30, EWS: 25, OBC: 25, SC: 20, ST: 20, PwBD: 20 },
  mockTarget: { prelims: 10, mains: 10 },
} as const;

export type Paper = "prelims" | "mains";

/** Shorter tests get the same marking and the same seconds per question as the real paper. */
export function rulesFor(paper: Paper, count: number) {
  const p = exam[paper];
  return {
    marks: p.marksEach as number,
    negative: p.negative as number,
    durationSec: Math.round((p.minutes * 60 * count) / p.questions),
  };
}
