import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader, SectionTitle } from "@/components/ui/page";
import { Table } from "@/components/ui/table";
import { Answered, Source } from "@/components/Review";
import { TestScreen } from "@/components/TestScreen";
import { loadAttempt, publicAttempt } from "@/lib/attempts";
import { accuracy, byDifficulty, secondsEach, seen, toRevise } from "@/lib/stats";
import { Topic } from "@/models";

const VIEWS = ["all", "wrong", "skipped"] as const;

export default async function AttemptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ show?: string }> }) {
  const { show = "all" } = await searchParams;
  const a = await loadAttempt((await params).id);
  if (!a) notFound();
  if (a.status === "in-progress") return <TestScreen key={a._id} attempt={publicAttempt(a)} />;
  const r = a.result!;
  const topics = new Map((await Topic.find({}, { name: 1, subject: 1 }).lean()).map((t) => [t._id, t]));
  const subjects = new Map([...topics.values()].map((t) => [t.subject.id, t.subject.name]));
  const resultTone = { correct: "success", wrong: "danger", skipped: "neutral" } as const;
  const levels = byDifficulty(a.responses);
  const revise = toRevise(r.byTopic);
  const spent = Math.round(a.responses.reduce((s, x) => s + x.timeMs, 0) / 1000);
  const attempted = r.correct + r.wrong;
  return (
    <div>
      <PageHeader title={a.title} description={a.submitReason === "timeout" ? "Submitted automatically when time ran out." : "Your result"} />
      <Card className="mb-3 text-center">
        <p className="text-sm text-muted-foreground">Score</p>
        <p className="text-5xl font-bold tracking-tight tabular-nums">{r.score}<span className="text-xl text-muted-foreground"> / {r.maxScore}</span></p>
        <p className="mt-2 text-sm text-muted-foreground">{attempted ? Math.round((100 * r.correct) / attempted) : 0}% of attempted answers correct · {Math.floor(spent / 60)} min {spent % 60} s spent</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([["Correct", r.correct, "text-success"], ["Wrong", r.wrong, "text-danger"], ["Skipped", r.skipped, ""], ["Lost to negative", r.lostToNegative, "text-warning"]] as const).map(([k, v, c]) => (
          <Card key={k}><p className="text-xs text-muted-foreground">{k}</p><p className={`text-2xl font-bold tabular-nums ${c}`}>{v}</p></Card>
        ))}
      </div>
      <SectionTitle>By subject</SectionTitle>
      <Table head={["Subject", "Accuracy", "Seconds per question"]}>
        {r.bySubject.map((s) => <tr key={s.id}><td>{subjects.get(s.id) ?? s.id}</td><td>{accuracy(s)}%</td><td>{secondsEach(s)}</td></tr>)}
      </Table>
      {levels.length > 0 && <>
        <SectionTitle>By difficulty</SectionTitle>
        <Table head={["Difficulty", "Accuracy", "Questions", "Seconds each"]}>
          {levels.map((l) => <tr key={l.id}><td className="capitalize">{l.id}</td><td>{accuracy(l)}%</td><td>{seen(l)}</td><td>{secondsEach(l)}</td></tr>)}
        </Table>
      </>}
      {revise.length > 0 && <>
        <SectionTitle>Revise next</SectionTitle>
        <Card className="space-y-2 text-sm">{revise.map((t) => (
          <p key={t.id} className="flex justify-between gap-3"><Link className="font-medium text-primary hover:underline" href={`/topics/${t.id}`}>{topics.get(t.id)?.name}</Link><span className="shrink-0 text-muted-foreground">{accuracy(t)}% of {seen(t)}</span></p>
        ))}</Card>
      </>}
      <SectionTitle>Answers</SectionTitle>
      <nav aria-label="Filter answers" className="mb-3 flex gap-2 text-sm">
        {VIEWS.map((v) => <Link key={v} href={`/attempts/${a._id}?show=${v}`} scroll={false} className={`rounded-lg border px-3 py-1 capitalize ${v === show ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>{v}</Link>)}
      </nav>
      <ol className="space-y-3">
        {a.responses.map((x, i) => (show === "all" || x.result === show) && (
          <li key={x.questionId}>
            <Card>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone={resultTone[x.result ?? "skipped"]}>{i + 1}. {x.result}</Badge><Badge>{Math.round(x.timeMs / 1000)}s</Badge><Source q={x.q} />
                <Link className="font-medium text-primary hover:underline sm:ml-auto" href={`/topics/${x.topicId}`}>{topics.get(x.topicId)?.name}</Link>
              </div>
              <p className="mt-2 font-medium whitespace-pre-wrap">{x.q.stem}</p>
              <Answered q={x.q} selected={x.selected} />
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
