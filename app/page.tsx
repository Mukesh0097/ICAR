import Link from "next/link";
import { finishExpired } from "@/lib/attempts";
import { accuracy, secondsEach, seen, summarise, WEAK } from "@/lib/stats";
import type { Attempt, Breakdown } from "@/lib/types";
import { AttemptModel, Topic, TopicProgress } from "@/models";

const day = (d: Date) => new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short" });

function Trend({ title, attempts }: { title: string; attempts: Attempt[] }) {
  if (!attempts.length) return null;
  const pct = attempts.map((a) => (100 * a.result!.score) / a.result!.maxScore);
  const x = (i: number) => (pct.length === 1 ? 150 : 10 + (280 * i) / (pct.length - 1));
  const y = (p: number) => 90 - 0.8 * Math.max(0, p);
  return (
    <div className="card">
      <p className="text-sm font-medium">{title}</p>
      <svg viewBox="0 0 300 100" role="img" aria-label={`${title}: ${pct.map((p) => `${Math.round(p)}%`).join(", ")}`} className="w-full">
        {[0, 50, 100].map((g) => <line key={g} x1="10" x2="290" y1={y(g)} y2={y(g)} stroke="currentColor" opacity=".15" />)}
        <polyline fill="none" stroke="#2563eb" strokeWidth="2" points={pct.map((p, i) => `${x(i)},${y(p)}`).join(" ")} />
        {pct.map((p, i) => <circle key={i} cx={x(i)} cy={y(p)} r="3" fill="#2563eb"><title>{`${day(attempts[i].submittedAt!)}: ${Math.round(p)}%`}</title></circle>)}
      </svg>
      <p className="text-xs text-neutral-500">Latest {Math.round(pct.at(-1)!)}% over {pct.length} attempt(s). Scale 0 to 100%.</p>
    </div>
  );
}

function Table({ rows, name }: { rows: Breakdown[]; name: (id: string) => React.ReactNode }) {
  return (
    <table className="data">
      <thead><tr><th>Name</th><th>Accuracy</th><th>Questions</th><th>Seconds each</th></tr></thead>
      <tbody>{rows.map((b) => <tr key={b.id}><td>{name(b.id)}</td><td>{accuracy(b)}%</td><td>{seen(b)}</td><td>{secondsEach(b)}</td></tr>)}</tbody>
    </table>
  );
}

export default async function Dashboard() {
  await finishExpired();
  const [attempts, open, topics, completed] = await Promise.all([
    AttemptModel.find({ status: "submitted" }, { responses: 0 }).sort({ submittedAt: 1 }).lean<Attempt[]>(),
    AttemptModel.find({ status: "in-progress" }, { title: 1 }).lean<Attempt[]>(),
    Topic.find({ retired: false }, { name: 1, subject: 1 }).lean(),
    TopicProgress.find({ status: "completed" }, { _id: 1 }).lean(),
  ]);
  const s = summarise(attempts);
  const topicName = new Map(topics.map((t) => [t._id, t.name]));
  const subjectName = new Map(topics.map((t) => [t.subject.id, t.subject.name]));
  const done = completed.filter((c) => topicName.has(c._id)).length;
  const percent = topics.length ? Math.round((100 * done) / topics.length) : 0;
  const link = (id: string) => <Link className="underline" href={`/topics/${id}`}>{topicName.get(id) ?? id}</Link>;
  return (
    <div>
      <h1 className="h1">My performance</h1>
      {open.map((a) => <p key={a._id} className="card mb-3">Unfinished test: <Link className="underline" href={`/attempts/${a._id}`}>{a.title}</Link></p>)}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card"><p className="text-xs text-neutral-500">Syllabus completed</p><p className="text-2xl font-bold">{percent}%</p><p className="text-xs">{done} of {topics.length} topics</p></div>
        <div className="card"><p className="text-xs text-neutral-500">Tests submitted</p><p className="text-2xl font-bold">{attempts.length}</p></div>
        <div className="card"><p className="text-xs text-neutral-500">Marks lost to negative marking</p><p className="text-2xl font-bold">{s.lostToNegative}</p></div>
      </div>
      <h2 className="h2">Mock score trend</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Trend title="Prelims mocks" attempts={attempts.filter((a) => a.kind === "mock" && a.paper === "prelims")} />
        <Trend title="Mains mocks" attempts={attempts.filter((a) => a.kind === "mock" && a.paper === "mains")} />
      </div>
      {!attempts.some((a) => a.kind === "mock") && <p className="text-sm text-neutral-500">No mock submitted yet.</p>}
      <h2 className="h2">Weak topics</h2>
      {s.weak.length ? (
        <ul className="list-disc pl-5">{s.weak.map((w) => <li key={w.id}>{link(w.id)}: {accuracy(w)}% of {seen(w)}</li>)}</ul>
      ) : <p className="text-sm text-neutral-500">None yet. A topic is listed below {WEAK.belowPercent}% after {WEAK.minQuestions} questions.</p>}
      {s.byTopic.length > 0 && <>
        <h2 className="h2">By subject</h2><Table rows={s.bySubject} name={(id) => subjectName.get(id) ?? id} />
        <h2 className="h2">By topic</h2><Table rows={s.byTopic} name={link} />
        <h2 className="h2">All attempts</h2>
        <table className="data"><thead><tr><th>Date</th><th>Test</th><th>Score</th></tr></thead>
          <tbody>{[...attempts].reverse().map((a) => <tr key={a._id}><td>{day(a.submittedAt!)}</td><td><Link className="underline" href={`/attempts/${a._id}`}>{a.title}</Link></td><td>{a.result!.score} / {a.result!.maxScore}</td></tr>)}</tbody>
        </table>
      </>}
      <form action="/api/logout" method="post" className="mt-8"><button className="btn">Sign out</button></form>
    </div>
  );
}
