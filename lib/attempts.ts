import { randomUUID } from "node:crypto";
import { exam, rulesFor, type Paper } from "../config/exam";
import { AttemptModel, Mistake, Question, Test, Topic, type QuestionDoc } from "../models";
import { db } from "./db";
import { isExpired, score } from "./scoring";
import type { Attempt, TestKind } from "./types";

export const MISTAKES_TEST_ID = "mistakes";
const MISTAKES_PER_SESSION = 25;
const TOPIC_QUIZ = 15;
const MIXED_QUIZ = 25;

/** `quiz-<topicId>` or `mixed-<paper>`: a fresh random draw each time. */
export function quizFor(testId: string): { topicId?: string; paper?: Paper } | null {
  if (testId.startsWith("quiz-")) return { topicId: testId.slice(5) };
  if (testId === "mixed-prelims" || testId === "mixed-mains") return { paper: testId.slice(6) as Paper };
  return null;
}

async function create(testId: string, title: string, kind: TestKind, paper: Paper,
  sections: { name: string; questions: QuestionDoc[] }[]) {
  const all = sections.flatMap((s) => s.questions.map((q) => ({ q, section: s.name })));
  if (!all.length) throw new Error("This test has no questions yet");
  const topics = await Topic.find({ _id: { $in: all.map((x) => x.q.topicId) } }, { subject: 1 }).lean();
  const subjectOf = new Map(topics.map((t) => [t._id, t.subject.id]));
  const rules = rulesFor(paper, all.length);
  const now = new Date();
  try {
    const doc = await AttemptModel.create({
      _id: randomUUID(), testId, title, kind, paper, status: "in-progress",
      startedAt: now, deadlineAt: new Date(now.getTime() + rules.durationSec * 1000), rules, version: 0,
      responses: all.map(({ q, section }) => ({
        questionId: q._id, topicId: q.topicId, subjectId: subjectOf.get(q.topicId) ?? "other", section,
        selected: null, marked: false, visited: false, timeMs: 0,
        q: { stem: q.stem, options: q.options, answer: q.answer, explanation: q.explanation, label: q.label,
             pyq: q.pyq ?? null, difficulty: q.difficulty, check: q.check },
      })),
    });
    return doc._id;
  } catch (e) {
    // Another device started the same test at the same moment.
    if ((e as { code?: number }).code === 11000) {
      const open = await AttemptModel.findOne({ testId, status: "in-progress" }, { _id: 1 }).lean();
      if (open) return open._id;
    }
    throw e;
  }
}

/** Starts a test, or returns the unfinished attempt for it. */
export async function startOrResume(testId: string): Promise<string> {
  await db();
  await AttemptModel.init(); // the unique index must exist before the first insert
  const open = await AttemptModel.findOne({ testId, status: "in-progress" }, { _id: 1, deadlineAt: 1 }).lean();
  if (open) {
    if (!isExpired(open.deadlineAt)) return open._id;
    await submit(open._id, "timeout");
  }
  if (testId === MISTAKES_TEST_ID) {
    const list = await Mistake.find({ resolved: false }).sort({ lastWrongAt: 1 }).limit(MISTAKES_PER_SESSION).lean();
    const qs = await Question.find({ _id: { $in: list.map((m) => m._id) }, retired: false }).lean();
    const topics = await Topic.find({ _id: { $in: qs.map((q) => q.topicId) } }, { paper: 1 }).lean();
    const paperOf = new Map(topics.map((t) => [t._id, t.paper]));
    // The two papers are marked differently, so one session holds one paper.
    const paper: Paper = (qs[0] && paperOf.get(qs[0].topicId)) || "prelims";
    return create(testId, "Wrong answers practice", "mistakes", paper,
      [{ name: "Wrong answers", questions: qs.filter((q) => paperOf.get(q.topicId) === paper) }]);
  }
  const quiz = quizFor(testId);
  if (quiz) {
    const topics = await Topic.find(quiz.topicId ? { _id: quiz.topicId, retired: false } : { paper: quiz.paper, retired: false }, { name: 1, paper: 1 }).lean();
    if (!topics.length) throw new Error("Test not found");
    // Only bank questions, so topic tests and mocks stay unseen.
    const qs = await Question.aggregate<QuestionDoc>([
      { $match: { topicId: { $in: topics.map((t) => t._id) }, pool: "bank", retired: false } },
      { $sample: { size: quiz.topicId ? TOPIC_QUIZ : MIXED_QUIZ } },
    ]);
    const title = quiz.topicId ? `Quick quiz: ${topics[0].name}` : `Mixed quiz: ${exam[topics[0].paper].label}`;
    return create(testId, title, "quiz", topics[0].paper, [{ name: title, questions: qs }]);
  }
  const test = await Test.findOne({ _id: testId, retired: false }).lean();
  if (!test) throw new Error("Test not found");
  const qs = await Question.find({ _id: { $in: test.sections.flatMap((s) => s.questionIds) } }).lean();
  const byId = new Map(qs.map((q) => [q._id, q]));
  return create(testId, test.title, test.kind, test.paper,
    test.sections.map((s) => ({ name: s.name, questions: s.questionIds.flatMap((id) => byId.get(id) ?? []) })));
}

async function recordMistakes(a: Attempt) {
  const now = new Date();
  const ops = a.responses.flatMap((r): object[] => {
    if (r.result === "wrong") {
      return [{ updateOne: {
        filter: { _id: r.questionId }, upsert: true,
        update: { $set: { topicId: r.topicId, lastWrongAt: now, correctStreak: 0, resolved: false }, $inc: { timesWrong: 1 } },
      } }];
    }
    // Two correct answers in a row, in re-practice, clear a question from the list.
    if (r.result === "correct" && a.kind === "mistakes") {
      return [{ updateOne: { filter: { _id: r.questionId }, update: [
        { $set: { correctStreak: { $add: ["$correctStreak", 1] } } },
        { $set: { resolved: { $gte: ["$correctStreak", 2] } } },
      ] } }];
    }
    return [];
  });
  // updatePipeline: Mongoose 9 requires opting in to pipeline updates.
  if (ops.length) await Mistake.bulkWrite(ops as never, { updatePipeline: true } as never);
}

/** Scores on the server. Safe to call twice: only one caller wins the write. */
export async function submit(id: string, reason: "user" | "timeout"): Promise<void> {
  await db();
  for (let i = 0; i < 5; i++) {
    const a = await AttemptModel.findById(id).lean<Attempt>();
    if (!a) throw new Error("Attempt not found");
    if (a.status === "submitted") return;
    const late = isExpired(a.deadlineAt);
    const { responses, result } = score(a.responses, a.rules);
    const written = await AttemptModel.updateOne(
      { _id: id, status: "in-progress", version: a.version },
      { $set: { status: "submitted", responses, result, submitReason: late ? "timeout" : reason,
                submittedAt: late ? a.deadlineAt : new Date() } },
    );
    if (written.modifiedCount) return recordMistakes({ ...a, responses });
  }
  throw new Error("Could not submit, please retry");
}

/** Loads an attempt, scoring it first if its time has run out. */
export async function loadAttempt(id: string): Promise<Attempt | null> {
  await db();
  const a = await AttemptModel.findById(id).lean<Attempt>();
  if (!a) return null;
  if (a.status === "in-progress" && isExpired(a.deadlineAt)) {
    await submit(id, "timeout");
    return AttemptModel.findById(id).lean<Attempt>();
  }
  return a;
}

export async function finishExpired() {
  await db();
  const open = await AttemptModel.find({ status: "in-progress" }, { _id: 1, deadlineAt: 1 }).lean();
  for (const a of open) if (isExpired(a.deadlineAt)) await submit(a._id, "timeout");
}

/** What the browser may see while a test is running: no answers, no explanations. */
export function publicAttempt(a: Attempt) {
  return {
    id: a._id, title: a.title, rules: a.rules,
    remainingMs: Math.max(0, new Date(a.deadlineAt).getTime() - Date.now()),
    questions: a.responses.map((r) => ({
      stem: r.q.stem, options: r.q.options, section: r.section, label: r.q.label,
      selected: r.selected, marked: r.marked, visited: r.visited, timeMs: r.timeMs,
    })),
  };
}
export type PublicAttempt = ReturnType<typeof publicAttempt>;
