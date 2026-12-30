import { z } from "zod";

const date = z.coerce.date();
const breakdown = z.object({ id: z.string(), correct: z.number(), wrong: z.number(), skipped: z.number(), timeMs: z.number() });
export const attemptSchema = z.object({
  _id: z.string().min(1), testId: z.string(), title: z.string(),
  kind: z.enum(["topic", "subject", "pyq", "mock", "mistakes", "quiz"]), paper: z.enum(["prelims", "mains"]),
  status: z.enum(["in-progress", "submitted"]), startedAt: date, deadlineAt: date,
  submittedAt: date.nullish(), submitReason: z.enum(["user", "timeout"]).nullish(),
  rules: z.object({ marks: z.number(), negative: z.number(), durationSec: z.number() }), version: z.number().default(0),
  responses: z.array(z.object({
    questionId: z.string(), topicId: z.string(), subjectId: z.string(), section: z.string(),
    q: z.object({ stem: z.string(), options: z.array(z.string()), answer: z.number(), explanation: z.string(),
      label: z.enum(["official-pyq", "memory-pyq", "adapted-pyq", "predicted", "practice", "conceptual"]), pyq: z.any().nullish(),
      difficulty: z.enum(["easy", "medium", "hard"]).optional(), check: z.any() }),
    selected: z.number().int().min(0).max(3).nullable(), marked: z.boolean(), visited: z.boolean(), timeMs: z.number(),
    result: z.enum(["correct", "wrong", "skipped"]).nullish(),
  })),
  result: z.object({ score: z.number(), maxScore: z.number(), correct: z.number(), wrong: z.number(), skipped: z.number(),
    lostToNegative: z.number(), bySubject: z.array(breakdown), byTopic: z.array(breakdown) }).nullish(),
});
export const importSchema = z.object({
  dryRun: z.boolean().default(false),
  progress: z.array(z.object({ _id: z.string(), status: z.enum(["not-started", "studying", "completed"]), updatedAt: date })).default([]),
  mistakes: z.array(z.object({ _id: z.string(), topicId: z.string(), timesWrong: z.number(), lastWrongAt: date,
    correctStreak: z.number(), resolved: z.boolean() })).default([]),
  attempts: z.array(attemptSchema).default([]),
  bookmarks: z.array(z.object({ _id: z.string(), kind: z.enum(["topic", "question"]), refId: z.string(), createdAt: date })).default([]),
  revisions: z.array(z.object({ _id: z.string(), level: z.number(), lastAt: date, dueAt: date, history: z.array(date) })).default([]),
  plans: z.array(z.object({ _id: z.string(), weekdayMinutes: z.number(), weekendMinutes: z.number(), dailyQuestions: z.number(),
    examDate: z.string(), mockEveryDays: z.number() })).default([]),
});
