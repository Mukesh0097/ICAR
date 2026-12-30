import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { exam } from "../config/exam";

const paper = z.enum(["prelims", "mains"]);
const syllabusSchema = z.array(z.object({
  paper, subject: z.object({ id: z.string(), name: z.string() }),
  units: z.array(z.object({ id: z.string(), name: z.string(), origin: z.enum(["official", "breakdown"]),
    topics: z.array(z.object({ id: z.string(), name: z.string() })) })),
}));
const source = z.object({
  title: z.string().min(1), publisher: z.string().min(1), year: z.number().int().optional(), locator: z.string().optional(),
  url: z.url(), supports: z.string().min(1),
});
const topicContentSchema = z.object({
  id: z.string(), explanation: z.string(), revisionNote: z.string(),
  status: z.enum(["draft", "generated", "under-review", "needs-improvement", "verified", "published"]).default("generated"),
  sources: z.array(source).default([]),
  probableTypes: z.array(z.object({ type: z.string(), example: z.string(), why: z.string() })),
});
const questionSchema = z.object({
  id: z.string(), topicId: z.string(), pool: z.enum(["bank", "topic-test", "subject-test", "mock", "pyq"]),
  label: z.enum(["official-pyq", "memory-pyq", "adapted-pyq", "predicted", "practice", "conceptual"]), difficulty: z.enum(["easy", "medium", "hard"]),
  stem: z.string().min(1), options: z.array(z.string().min(1)).length(4), answer: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  // For an adapted question this points at the original it was changed from.
  pyq: z.object({ year: z.number().int(), exam: z.string().min(1), sourceUrl: z.url(), paper: z.string().optional(),
    number: z.string().optional(), answerKeyUrl: z.url().optional() }).optional(),
  check: z.object({ status: z.enum(["verified", "doubtful"]), note: z.string().optional() }),
});
const testSchema = z.object({
  id: z.string(), kind: z.enum(["mock", "pyq"]), paper, title: z.string(), sample: z.boolean().default(false),
  sections: z.array(z.object({ name: z.string(), questionIds: z.array(z.string()).min(1) })).min(1),
});

export function loadContent(root = join(process.cwd(), "content")) {
  const json = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
  const dir = (d: string) => readdirSync(join(root, d)).filter((f) => f.endsWith(".json")).sort().map((f) => json(join(d, f)));
  return {
    syllabus: syllabusSchema.parse(json("syllabus.json")),
    notes: dir("topics").map((n) => topicContentSchema.parse(n)),
    questions: dir("questions").flatMap((q) => z.array(questionSchema).parse(q)),
    tests: z.array(testSchema).parse(json("tests.json")),
  };
}
export type Content = ReturnType<typeof loadContent>;

/** Accuracy rules. Seeding stops if any of these fails. */
export function validate(c: Content): string[] {
  const errors: string[] = [];
  const unique = (ids: string[], what: string) => {
    const seen = new Set<string>();
    for (const id of ids) { if (seen.has(id)) errors.push(`Duplicate ${what} id: ${id}`); seen.add(id); }
  };
  const topics = c.syllabus.flatMap((s) => s.units.flatMap((u) => u.topics));
  const topicIds = new Set(topics.map((t) => t.id));
  unique(topics.map((t) => t.id), "topic");
  unique(c.questions.map((q) => q.id), "question");
  unique(c.tests.map((t) => t.id), "test");
  for (const n of c.notes) {
    if (!topicIds.has(n.id)) errors.push(`Notes for unknown topic ${n.id}`);
    if ((n.status === "verified" || n.status === "published") && !n.sources.length) errors.push(`${n.id}: ${n.status} notes need a source`);
  }

  const stems = new Map<string, string>();
  for (const q of c.questions) {
    if (!topicIds.has(q.topicId)) errors.push(`${q.id}: unknown topic ${q.topicId}`);
    if (new Set(q.options).size !== 4) errors.push(`${q.id}: options repeat`);
    const isPyq = q.label === "official-pyq" || q.label === "memory-pyq";
    if (isPyq !== (q.pool === "pyq")) errors.push(`${q.id}: PYQ labels and the pyq pool must go together`);
    if (isPyq && !q.pyq) errors.push(`${q.id}: a PYQ needs its year, exam and source`);
    if (q.label === "official-pyq" && q.pyq && !(q.pyq.paper && q.pyq.number)) errors.push(`${q.id}: an official PYQ needs its paper and question number`);
    if (q.label === "adapted-pyq" && !q.pyq) errors.push(`${q.id}: an adapted question needs a reference to its original`);
    // Same wording twice would let a mock question be seen beforehand.
    const key = `${q.stem} ${[...q.options].sort().join("|")}`.toLowerCase().replace(/\s+/g, " ");
    if (stems.has(key)) errors.push(`${q.id}: same question as ${stems.get(key)}`);
    stems.set(key, q.id);
  }

  const byId = new Map(c.questions.map((q) => [q.id, q]));
  const used = new Map<string, string>();
  for (const t of c.tests) {
    for (const id of t.sections.flatMap((s) => s.questionIds)) {
      const q = byId.get(id);
      if (!q) { errors.push(`${t.id}: unknown question ${id}`); continue; }
      if (q.pool !== t.kind) errors.push(`${t.id}: ${id} is from the ${q.pool} pool`);
      if (used.has(id)) errors.push(`${t.id}: ${id} is already in ${used.get(id)}`);
      used.set(id, t.id);
    }
    if (t.kind === "mock" && !t.sample) {
      const p = exam[t.paper];
      const sizes = t.sections.map((s) => s.questionIds.length);
      if (sizes.length !== p.sections.length || sizes.some((n) => n !== p.perSection))
        errors.push(`${t.id}: a full ${p.label} mock needs ${p.sections.length} section(s) of ${p.perSection}`);
    }
  }
  return errors;
}
