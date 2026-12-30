import Link from "next/link";
import { PlanForm } from "@/components/PlanForm";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader, SectionTitle } from "@/components/ui/page";
import { db } from "@/lib/db";
import { daysUntil, DEFAULT_PLAN, minutesFor, schedule, todayInIndia } from "@/lib/planner";
import { AttemptModel, Plan, Revision, Topic, TopicProgress } from "@/models";

const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

export default async function PlanPage() {
  await db();
  const today = todayInIndia();
  const [saved, topics, progress, revisions, recent] = await Promise.all([
    Plan.findById("plan").lean(),
    Topic.find({ retired: false }, { name: 1, subject: 1, explanation: 1 }).sort({ order: 1 }).lean(),
    TopicProgress.find({ status: "completed" }, { _id: 1 }).lean(),
    Revision.find().lean(),
    AttemptModel.find({ status: "submitted", submittedAt: { $gte: new Date(Date.now() - 7 * 86_400_000) } }, { responses: 1 }).lean(),
  ]);
  const settings = saved ?? { ...DEFAULT_PLAN };
  const plain = { weekdayMinutes: settings.weekdayMinutes, weekendMinutes: settings.weekendMinutes, dailyQuestions: settings.dailyQuestions,
    mockEveryDays: settings.mockEveryDays, examDate: settings.examDate ?? "" };
  const done = new Set(progress.map((p) => p._id));
  const pending = topics.filter((t) => !done.has(t._id))
    .map((t) => ({ id: t._id, name: t.name, subject: t.subject.name, words: t.explanation.split(/\s+/).length }));
  const names = new Map(topics.map((t) => [t._id, t.name]));
  const week = schedule(pending, revisions.flatMap((r) => names.has(r._id) ? [{ name: names.get(r._id)!, date: todayInIndia(r.dueAt) }] : []), plain, today);
  const answered = recent.reduce((n, a) => n + a.responses.filter((r) => r.selected !== null).length, 0);
  const goal = plain.dailyQuestions * 7;
  const left = daysUntil(plain.examDate, today);
  // Time to finish what is left at the planned weekly hours.
  const need = pending.reduce((n, t) => n + minutesFor(t), 0);
  const perWeek = plain.weekdayMinutes * 5 + plain.weekendMinutes * 2;
  return (
    <div>
      <PageHeader title="Study plan" description="A week at a time, fitted around your hours." />
      <Card><PlanForm initial={plain} /></Card>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm text-muted-foreground">Topics left</p><p className="text-2xl font-bold">{pending.length}</p><p className="text-xs text-muted-foreground">{perWeek ? `About ${Math.ceil(need / perWeek)} week(s) at this pace` : "Set your hours"}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Questions, last 7 days</p><p className="text-2xl font-bold">{answered}<span className="text-base text-muted-foreground"> / {goal}</span></p><p className="text-xs text-muted-foreground">Answered in tests and quizzes</p></Card>
        <Card><p className="text-sm text-muted-foreground">Days to exam</p><p className="text-2xl font-bold">{left ?? "–"}</p><p className="text-xs text-muted-foreground">{left === null ? "No date set" : plain.examDate}</p></Card>
      </div>
      <SectionTitle>Next 7 days</SectionTitle>
      <ol className="space-y-3">{week.map((d, i) => (
        <li key={d.date}>
          <Card>
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{i === 0 ? "Today" : nice(d.date)}<span className="font-normal text-muted-foreground">{d.minutes} min</span>{d.mock && <Badge tone="primary">Mock exam</Badge>}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {d.topics.map((t) => <li key={t.id}>Study <Link className="font-medium text-primary hover:underline" href={`/topics/${t.id}`}>{t.name}</Link> <span className="text-muted-foreground">({minutesFor(t)} min)</span></li>)}
              {d.revisions.length > 0 && <li>Revise: {d.revisions.join(", ")}</li>}
              {d.minutes > 0 && <li className="text-muted-foreground">{plain.dailyQuestions} practice questions</li>}
              {!d.minutes && <li className="text-muted-foreground">Rest day</li>}
            </ul>
          </Card>
        </li>
      ))}</ol>
    </div>
  );
}
