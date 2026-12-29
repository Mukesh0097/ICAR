import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Answered, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { StatusSelect } from "@/components/StatusSelect";
import { db } from "@/lib/db";
import { Question, Test, Topic, TopicProgress, type QuestionDoc } from "@/models";

const Md = ({ children }: { children: string }) => <div className="prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>;

function Questions({ list }: { list: QuestionDoc[] }) {
  return (
    <ol className="space-y-3">{list.map((q) => (
      <li key={q._id} className="card">
        <Source q={q} />
        <p className="mt-1 whitespace-pre-wrap">{q.stem}</p>
        <ul className="mt-1 text-sm">{q.options.map((o, i) => <li key={i}>{"ABCD"[i]}. {o}</li>)}</ul>
        <details className="mt-2"><summary className="cursor-pointer text-sm underline">Show answer</summary><Answered q={q} /></details>
      </li>
    ))}</ol>
  );
}

export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  await db();
  const { id } = await params;
  const topic = await Topic.findOne({ _id: id, retired: false }).lean();
  if (!topic) notFound();
  // Mock and test questions are never loaded here, so they stay unseen.
  const [questions, progress, test] = await Promise.all([
    Question.find({ topicId: id, pool: { $in: ["bank", "pyq"] }, retired: false }).lean<QuestionDoc[]>(),
    TopicProgress.findById(id).lean(),
    Test.exists({ _id: `topic-${id}`, retired: false }),
  ]);
  const pyqs = questions.filter((q) => q.pool === "pyq");
  const bank = questions.filter((q) => q.pool === "bank");
  return (
    <article>
      <p className="text-sm text-neutral-500">{topic.subject.name} › {topic.unit.name}{topic.origin === "breakdown" && " (topic split is our own)"}</p>
      <h1 className="h1">{topic.name}</h1>
      <div className="flex flex-wrap items-center gap-3">
        <StatusSelect topicId={id} initial={progress?.status ?? "not-started"} />
        {test && <StartButton testId={`topic-${id}`} label="Take topic test" />}
      </div>
      {!topic.explanation && <p className="card mt-4">Study notes for this topic are not written yet.</p>}
      {topic.explanation && <><h2 className="h2">Explanation</h2><Md>{topic.explanation}</Md></>}
      {topic.revisionNote && <><h2 className="h2">Revision note</h2><div className="card"><Md>{topic.revisionNote}</Md></div></>}
      {pyqs.length > 0 && <><h2 className="h2">Previous year questions</h2><Questions list={pyqs} /></>}
      {topic.probableTypes.length > 0 && <>
        <h2 className="h2">Probable question types</h2>
        <p className="mb-2 text-sm text-neutral-500">Estimates, not guarantees. No past papers are loaded yet, so these rest on the syllabus only.</p>
        <ul className="space-y-2">{topic.probableTypes.map((p) => (
          <li key={p.type} className="card"><p className="font-medium">{p.type}</p><p className="text-sm">Example: {p.example}</p><p className="text-sm text-neutral-500">Why: {p.why}</p></li>
        ))}</ul>
      </>}
      {(["easy", "medium", "hard"] as const).map((d) => {
        const list = bank.filter((q) => q.difficulty === d);
        return list.length ? <section key={d}><h2 className="h2">Practice: {d}</h2><Questions list={list} /></section> : null;
      })}
    </article>
  );
}
