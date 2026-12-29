import Link from "next/link";
import { StartButton } from "@/components/StartButton";
import { exam, rulesFor } from "@/config/exam";
import { finishExpired } from "@/lib/attempts";
import { AttemptModel, Test, type TestDoc } from "@/models";

export default async function Tests() {
  await finishExpired();
  const [tests, attempts] = await Promise.all([
    Test.find({ retired: false }).sort({ order: 1 }).lean<TestDoc[]>(),
    AttemptModel.find({}, { testId: 1, status: 1, result: 1 }).sort({ startedAt: 1 }).lean(),
  ]);
  const groups: [string, TestDoc[], string?][] = [
    ...(["prelims", "mains"] as const).map((p): [string, TestDoc[], string] => {
      const list = tests.filter((t) => t.kind === "mock" && t.paper === p);
      return [`${exam[p].label} mocks`, list, `${list.filter((t) => !t.sample).length} of ${exam.mockTarget[p]} full mocks ready.`];
    }),
    ["PYQ papers", tests.filter((t) => t.kind === "pyq"), "No sourced past papers are loaded yet."],
    ["Subject tests", tests.filter((t) => t.kind === "subject")],
    ["Topic tests", tests.filter((t) => t.kind === "topic")],
  ];
  return (
    <div>
      <h1 className="h1">Tests</h1>
      {groups.map(([title, list, note]) => (
        <section key={title}>
          <h2 className="h2">{title}</h2>
          {note && (title !== "PYQ papers" || !list.length) && <p className="mb-2 text-sm text-neutral-500">{note}</p>}
          <ul className="space-y-2">{list.map((t) => {
            const count = t.sections.reduce((n, s) => n + s.questionIds.length, 0);
            const rules = rulesFor(t.paper, count);
            const mine = attempts.filter((a) => a.testId === t._id);
            const open = mine.find((a) => a.status === "in-progress");
            const last = mine.filter((a) => a.status === "submitted").at(-1);
            return (
              <li key={t._id} className="card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-neutral-500">{count} questions, {Math.round(rules.durationSec / 6) / 10} min, +{rules.marks}/−{rules.negative}
                    {last && <> · <Link className="underline" href={`/attempts/${last._id}`}>last score {last.result?.score}</Link></>}</p>
                </div>
                <StartButton testId={t._id} label={open ? "Resume" : "Start"} />
              </li>
            );
          })}</ul>
        </section>
      ))}
    </div>
  );
}
