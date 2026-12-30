import { CheckCircle2, ClipboardList, MinusCircle, PlayCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader, SectionTitle } from "@/components/ui/page";
import { Progress } from "@/components/ui/progress";
import { Table } from "@/components/ui/table";
import { exam } from "@/config/exam";
import { finishExpired } from "@/lib/attempts";
import { accuracy, secondsEach, seen, strong, summarise, WEAK } from "@/lib/stats";
import type { Attempt, Breakdown } from "@/lib/types";
import { AttemptModel, Revision, Topic, TopicProgress } from "@/models";

const day = (d: Date) => new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short" });

function Trend({ title, attempts }: { title: string; attempts: Attempt[] }) {
  if (!attempts.length) return null;
  const pct = attempts.map((a) => (100 * a.result!.score) / a.result!.maxScore);
  const x = (i: number) => (pct.length === 1 ? 150 : 10 + (280 * i) / (pct.length - 1));
  const y = (p: number) => 90 - 0.8 * Math.max(0, p);
  return (
    <Card>
      <p className="text-sm font-medium">{title}</p>
      <svg viewBox="0 0 300 100" role="img" aria-label={`${title}: ${pct.map((p) => `${Math.round(p)}%`).join(", ")}`} className="w-full text-primary">
        {[0, 50, 100].map((g) => <line key={g} x1="10" x2="290" y1={y(g)} y2={y(g)} className="stroke-border" />)}
        <polyline fill="none" stroke="currentColor" strokeWidth="2" points={pct.map((p, i) => `${x(i)},${y(p)}`).join(" ")} />
        {pct.map((p, i) => <circle key={i} cx={x(i)} cy={y(p)} r="3" fill="currentColor"><title>{`${day(attempts[i].submittedAt!)}: ${Math.round(p)}%`}</title></circle>)}
      </svg>
      <p className="text-xs text-muted-foreground">Latest {Math.round(pct.at(-1)!)}% over {pct.length} attempt(s). Scale 0 to 100%.</p>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, note }: { icon: typeof ClipboardList; label: string; value: React.ReactNode; note: string }) {
  return (
    <Card>
      <p className="flex items-center justify-between text-sm text-muted-foreground">{label}<Icon className="size-4" /></p>
      <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </Card>
  );
}

function Breakdowns({ rows, name }: { rows: Breakdown[]; name: (id: string) => React.ReactNode }) {
  return (
    <Table head={["Name", "Accuracy", "Questions", "Seconds each"]}>
      {rows.map((b) => <tr key={b.id}><td>{name(b.id)}</td><td>{accuracy(b)}%</td><td>{seen(b)}</td><td>{secondsEach(b)}</td></tr>)}
    </Table>
  );
}

export default async function Dashboard() {
  await finishExpired();
  const [attempts, open, topics, completed, revisions] = await Promise.all([
    AttemptModel.find({ status: "submitted" }, { responses: 0 }).sort({ submittedAt: 1 }).lean<Attempt[]>(),
    AttemptModel.find({ status: "in-progress" }, { title: 1 }).lean<Attempt[]>(),
    Topic.find({ retired: false }, { name: 1, subject: 1, paper: 1 }).lean(),
    TopicProgress.find({ status: "completed" }, { _id: 1 }).lean(),
    Revision.find().sort({ lastAt: -1 }).limit(10).lean(),
  ]);
  const s = summarise(attempts);
  const all = s.bySubject.reduce((a, b) => ({ q: a.q + seen(b), ms: a.ms + b.timeMs }), { q: 0, ms: 0 });
  const topicName = new Map(topics.map((t) => [t._id, t.name]));
  const subjectName = new Map(topics.map((t) => [t.subject.id, t.subject.name]));
  const doneIds = new Set(completed.map((c) => c._id).filter((id) => topicName.has(id)));
  const percent = (n: number, of: number) => (of ? Math.round((100 * n) / of) : 0);
  const link = (id: string) => <Link className="font-medium hover:text-primary hover:underline" href={`/topics/${id}`}>{topicName.get(id) ?? id}</Link>;
  return (
    <div>
      <PageHeader title="My performance" description="Your syllabus coverage, scores and weak areas.">
        <Button asChild><Link href="/tests">Take a test</Link></Button>
      </PageHeader>
      {open.map((a) => (
        <Card key={a._id} className="mb-3 flex flex-wrap items-center justify-between gap-3 border-primary/40 bg-primary/5">
          <p className="flex items-center gap-2 text-sm font-medium"><PlayCircle className="size-5 text-primary" />Unfinished: {a.title}</p>
          <Button size="sm" asChild><Link href={`/attempts/${a._id}`}>Resume</Link></Button>
        </Card>
      ))}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={CheckCircle2} label="Syllabus completed" value={`${percent(doneIds.size, topics.length)}%`} note={`${doneIds.size} of ${topics.length} topics`} />
        <Stat icon={ClipboardList} label="Tests submitted" value={attempts.length} note="All kinds" />
        <Stat icon={PlayCircle} label="Questions in tests" value={all.q} note={all.q ? `${Math.round(all.ms / all.q / 1000)} seconds each on average` : "None yet"} />
        <Stat icon={MinusCircle} label="Lost to negative" value={s.lostToNegative} note="Marks, across all tests" />
      </div>
      <Card className="mt-3 space-y-4">
        {(["prelims", "mains"] as const).map((paper) => {
          const list = topics.filter((t) => t.paper === paper);
          const n = list.filter((t) => doneIds.has(t._id)).length;
          return (
            <div key={paper}>
              <p className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{exam[paper].label}</span><span className="text-muted-foreground tabular-nums">{n}/{list.length}</span></p>
              <Progress value={percent(n, list.length)} label={`${exam[paper].label} syllabus completed`} />
            </div>
          );
        })}
      </Card>
      <SectionTitle>Mock score trend</SectionTitle>
      {attempts.some((a) => a.kind === "mock") ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Trend title="Prelims mocks" attempts={attempts.filter((a) => a.kind === "mock" && a.paper === "prelims")} />
          <Trend title="Mains mocks" attempts={attempts.filter((a) => a.kind === "mock" && a.paper === "mains")} />
        </div>
      ) : <Empty>No mock submitted yet.</Empty>}
      <SectionTitle>Weak topics</SectionTitle>
      {s.weak.length ? (
        <Card className="space-y-3">{s.weak.map((w) => (
          <div key={w.id}>
            <p className="mb-1.5 flex justify-between gap-3 text-sm">{link(w.id)}<span className="shrink-0 text-muted-foreground">{accuracy(w)}% of {seen(w)}</span></p>
            <Progress value={accuracy(w)} label="Accuracy" />
          </div>
        ))}</Card>
      ) : <Empty>None yet. A topic is listed below {WEAK.belowPercent}% accuracy after {WEAK.minQuestions} questions.</Empty>}
      {strong(s.byTopic).length > 0 && <>
        <SectionTitle>Strong topics</SectionTitle>
        <Card className="space-y-2 text-sm">{strong(s.byTopic).slice(0, 8).map((t) => <p key={t.id} className="flex justify-between gap-3">{link(t.id)}<span className="shrink-0 text-muted-foreground">{accuracy(t)}% of {seen(t)}</span></p>)}</Card>
      </>}
      {revisions.length > 0 && <>
        <SectionTitle>Revision history</SectionTitle>
        <Table head={["Topic", "Times", "Last"]}>
          {revisions.map((r) => <tr key={r._id}><td>{link(r._id)}</td><td>{r.history.length}</td><td>{day(r.lastAt)}</td></tr>)}
        </Table>
      </>}
      {s.byTopic.length > 0 && <>
        <SectionTitle>By subject</SectionTitle><Breakdowns rows={s.bySubject} name={(id) => subjectName.get(id) ?? id} />
        <SectionTitle>By topic</SectionTitle><Breakdowns rows={s.byTopic} name={link} />
        <SectionTitle>All attempts</SectionTitle>
        <Table head={["Date", "Test", "Score"]}>
          {[...attempts].reverse().map((a) => <tr key={a._id}><td>{day(a.submittedAt!)}</td><td><Link className="hover:underline" href={`/attempts/${a._id}`}>{a.title}</Link></td><td>{a.result!.score} / {a.result!.maxScore}</td></tr>)}
        </Table>
      </>}
      <nav aria-label="More" className="mt-8 flex flex-wrap gap-4 text-sm font-medium text-primary md:hidden">
        <Link href="/search">Search</Link><Link href="/mistakes">Wrong answers</Link><Link href="/backup">Backup</Link>
      </nav>
      <form action="/api/logout" method="post" className="mt-4 md:hidden"><Button variant="outline">Sign out</Button></form>
    </div>
  );
}
