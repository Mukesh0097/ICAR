import type { AnyBulkWriteOperation } from "mongoose";
import { Question, Test, Topic, TopicProgress, AttemptModel, Mistake } from "../models";
import { validate, type Content } from "./content";

const upsert = (id: string, doc: object) =>
  ({ updateOne: { filter: { _id: id }, update: { $set: { ...doc, retired: false } }, upsert: true } });

/** Writes content only. Attempts, progress and mistakes are never written or deleted here. */
export async function seed(c: Content) {
  const errors = validate(c);
  if (errors.length) throw new Error(`Content check failed:\n${errors.join("\n")}`);
  await Promise.all([Topic, Question, Test, TopicProgress, AttemptModel, Mistake].map((m) => m.init()));

  const notes = new Map(c.notes.map((n) => [n.id, n]));
  let order = 0;
  const topics = c.syllabus.flatMap((s) => s.units.flatMap((u) => u.topics.map((t) => ({
    id: t.id, name: t.name, paper: s.paper, subject: s.subject, unit: { id: u.id, name: u.name }, origin: u.origin,
    order: order++, explanation: notes.get(t.id)?.explanation ?? "", revisionNote: notes.get(t.id)?.revisionNote ?? "",
    probableTypes: notes.get(t.id)?.probableTypes ?? [],
    status: notes.get(t.id)?.status ?? "draft", sources: notes.get(t.id)?.sources ?? [],
  }))));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  const tests = [...c.tests.map((t, i) => ({ ...t, topicId: null as string | null, order: i }))];
  const auto = (kind: "topic" | "subject", id: string, title: string, paper: "prelims" | "mains",
    questionIds: string[], topicId: string | null) => {
    if (questionIds.length) tests.push({ id, kind: kind as never, paper, title, sample: false, topicId, order: tests.length,
      sections: [{ name: title, questionIds }] });
  };
  for (const t of topics)
    auto("topic", `topic-${t.id}`, t.name, t.paper,
      c.questions.filter((q) => q.pool === "topic-test" && q.topicId === t.id).map((q) => q.id), t.id);
  for (const s of c.syllabus)
    auto("subject", `subject-${s.subject.id}`, s.subject.name, s.paper,
      c.questions.filter((q) => q.pool === "subject-test" && topicById.get(q.topicId)?.subject.id === s.subject.id).map((q) => q.id), null);

  const write = async (model: typeof Topic | typeof Question | typeof Test, docs: { id: string }[]) => {
    if (docs.length) await (model as typeof Topic).bulkWrite(
      docs.map(({ id, ...d }) => upsert(id, d)) as unknown as AnyBulkWriteOperation[] as never);
    // Removed content is hidden, not deleted, so old attempts keep working.
    await (model as typeof Topic).updateMany({ _id: { $nin: docs.map((d) => d.id) } }, { $set: { retired: true } });
  };
  await write(Topic, topics);
  await write(Question, c.questions.map((q) => ({ ...q, pyq: q.pyq ?? null })));
  await write(Test, tests);
  return { topics: topics.length, questions: c.questions.length, tests: tests.length };
}
