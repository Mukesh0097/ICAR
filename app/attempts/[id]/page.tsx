import Link from "next/link";
import { notFound } from "next/navigation";
import { Answered, Source } from "@/components/Review";
import { TestScreen } from "@/components/TestScreen";
import { loadAttempt, publicAttempt } from "@/lib/attempts";
import { accuracy, secondsEach } from "@/lib/stats";
import { Topic } from "@/models";

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAttempt((await params).id);
  if (!a) notFound();
  if (a.status === "in-progress") return <TestScreen key={a._id} attempt={publicAttempt(a)} />;
  const r = a.result!;
  const topics = new Map((await Topic.find({}, { name: 1, subject: 1 }).lean()).map((t) => [t._id, t]));
  const subjects = new Map([...topics.values()].map((t) => [t.subject.id, t.subject.name]));
  return (
    <div>
      <h1 className="h1">{a.title}</h1>
      {a.submitReason === "timeout" && <p className="mb-3 text-amber-600">Submitted automatically when time ran out.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Score", `${r.score} / ${r.maxScore}`], ["Correct", r.correct], ["Wrong", r.wrong], ["Skipped", r.skipped], ["Lost to negative", r.lostToNegative]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-xs text-neutral-500">{k}</p><p className="text-xl font-bold">{v}</p></div>
        ))}
      </div>
      <h2 className="h2">By subject</h2>
      <table className="data"><thead><tr><th>Subject</th><th>Accuracy</th><th>Seconds per question</th></tr></thead>
        <tbody>{r.bySubject.map((s) => <tr key={s.id}><td>{subjects.get(s.id) ?? s.id}</td><td>{accuracy(s)}%</td><td>{secondsEach(s)}</td></tr>)}</tbody>
      </table>
      <h2 className="h2">Answers</h2>
      <ol className="space-y-3">
        {a.responses.map((x, i) => (
          <li key={x.questionId} className="card">
            <p className="mb-1 flex flex-wrap gap-2 text-xs">
              <span className="tag">{i + 1}. {x.result}</span><span className="tag">{Math.round(x.timeMs / 1000)}s</span><Source q={x.q} />
              <Link className="underline" href={`/topics/${x.topicId}`}>{topics.get(x.topicId)?.name}</Link>
            </p>
            <p className="whitespace-pre-wrap">{x.q.stem}</p>
            <Answered q={x.q} selected={x.selected} />
          </li>
        ))}
      </ol>
    </div>
  );
}
