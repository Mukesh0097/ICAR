import { Clock, ListChecks } from "lucide-react";
import Link from "next/link";
import { TabList, TabsContent, TabsRoot } from "@/components/radix";
import { StartButton } from "@/components/StartButton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader } from "@/components/ui/page";
import { exam, rulesFor } from "@/config/exam";
import { finishExpired } from "@/lib/attempts";
import { AttemptModel, Test, type TestDoc } from "@/models";

export default async function Tests() {
  await finishExpired();
  const [tests, attempts] = await Promise.all([
    Test.find({ retired: false }).sort({ order: 1 }).lean<TestDoc[]>(),
    AttemptModel.find({}, { testId: 1, status: 1, result: 1 }).sort({ startedAt: 1 }).lean(),
  ]);
  const mocks = (["prelims", "mains"] as const).map((p) => {
    const list = tests.filter((t) => t.kind === "mock" && t.paper === p);
    return { value: p, label: `${exam[p].label} mocks`, list, note: `${list.filter((t) => !t.sample).length} of ${exam.mockTarget[p]} full mocks ready.` };
  });
  const pyq = tests.filter((t) => t.kind === "pyq");
  const groups = [
    { value: "subject", label: "Subject", list: tests.filter((t) => t.kind === "subject"), note: "" },
    { value: "topic", label: "Topic", list: tests.filter((t) => t.kind === "topic"), note: "" },
    ...mocks,
    { value: "pyq", label: "PYQ", list: pyq, note: pyq.length ? "" : "No sourced past papers are loaded yet." },
  ];
  return (
    <div>
      <PageHeader title="Tests" description="Timed, with the real paper's negative marking." />
      <TabsRoot defaultValue="subject">
        <TabList tabs={groups.map((g) => ({ value: g.value, label: g.label }))} />
        {groups.map((g) => (
          <TabsContent key={g.value} value={g.value} className="space-y-3 outline-none">
            {g.note && <p className="text-sm text-muted-foreground">{g.note}</p>}
            {!g.list.length && <Empty>Nothing here yet.</Empty>}
            {g.list.map((t) => {
              const count = t.sections.reduce((n, s) => n + s.questionIds.length, 0);
              const rules = rulesFor(t.paper, count);
              const mine = attempts.filter((a) => a.testId === t._id);
              const open = mine.find((a) => a.status === "in-progress");
              const last = mine.filter((a) => a.status === "submitted").at(-1);
              return (
                <Card key={t._id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{t.title}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><ListChecks className="size-3.5" />{count} question{count === 1 ? "" : "s"}</span>
                      <span className="flex items-center gap-1"><Clock className="size-3.5" />{Math.round(rules.durationSec / 6) / 10} min</span>
                      <span>+{rules.marks} / −{rules.negative}</span>
                      {last && <Link href={`/attempts/${last._id}`}><Badge tone="primary">Last score {last.result?.score}</Badge></Link>}
                    </p>
                  </div>
                  <StartButton testId={t._id} label={open ? "Resume" : "Start"} />
                </Card>
              );
            })}
          </TabsContent>
        ))}
      </TabsRoot>
    </div>
  );
}
