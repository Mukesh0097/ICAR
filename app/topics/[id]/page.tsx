import { ChevronLeft, NotebookPen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { TabList, TabsContent, TabsRoot } from "@/components/radix";
import { Letter, Reveal, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { StatusSelect } from "@/components/StatusSelect";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader, SectionTitle } from "@/components/ui/page";
import { db } from "@/lib/db";
import { Question, Test, Topic, TopicProgress, type QuestionDoc } from "@/models";

const Md = ({ children }: { children: string }) => <div className="prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>;
const tone = { easy: "success", medium: "warning", hard: "danger" } as const;

function Questions({ list }: { list: QuestionDoc[] }) {
  return (
    <ol className="space-y-3">{list.map((q, n) => (
      <li key={q._id}>
        <Card>
          <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-muted-foreground">Q{n + 1}</span><Badge tone={tone[q.difficulty]}>{q.difficulty}</Badge><Source q={q} /></div>
          <p className="mt-2 font-medium whitespace-pre-wrap">{q.stem}</p>
          <ul className="mt-2 space-y-1.5 text-sm">{q.options.map((o, i) => <li key={i} className="flex items-center gap-3"><Letter i={i} />{o}</li>)}</ul>
          <Reveal q={q} />
        </Card>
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
  const order = ["easy", "medium", "hard"];
  const pyqs = questions.filter((q) => q.pool === "pyq");
  const bank = questions.filter((q) => q.pool === "bank").sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty));
  return (
    <article>
      <Link href="/syllabus" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" />Syllabus</Link>
      <PageHeader title={topic.name} description={<>{topic.subject.name} › {topic.unit.name}{topic.origin === "breakdown" && " (topic split is our own)"}</>}>
        <div className="flex items-center gap-2">
          <StatusSelect topicId={id} initial={progress?.status ?? "not-started"} />
          {test && <StartButton testId={`topic-${id}`} label="Take topic test" />}
        </div>
      </PageHeader>
      <TabsRoot defaultValue="notes">
        <TabList tabs={[{ value: "notes", label: "Notes" }, { value: "practice", label: `Practice (${bank.length + pyqs.length})` }, { value: "exam", label: "Exam types" }]} />
        <TabsContent value="notes" className="space-y-3 outline-none">
          {!topic.explanation && <Empty>Study notes for this topic are not written yet.</Empty>}
          {topic.explanation && <Card><Md>{topic.explanation}</Md></Card>}
          {topic.revisionNote && (
            <Card className="border-primary/30 bg-primary/5">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><NotebookPen className="size-4" />Revision note</p>
              <Md>{topic.revisionNote}</Md>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="practice" className="outline-none">
          {pyqs.length > 0 && <><SectionTitle>Previous year questions</SectionTitle><Questions list={pyqs} /><SectionTitle>Practice</SectionTitle></>}
          {bank.length ? <Questions list={bank} /> : <Empty>No practice questions yet.</Empty>}
        </TabsContent>
        <TabsContent value="exam" className="space-y-3 outline-none">
          {topic.probableTypes.length ? <>
            <p className="text-sm text-muted-foreground">Estimates, not guarantees. No past papers are loaded yet, so these rest on the syllabus only.</p>
            {topic.probableTypes.map((p) => (
              <Card key={p.type}><p className="font-semibold">{p.type}</p><p className="mt-1 text-sm">Example: {p.example}</p><p className="mt-1 text-sm text-muted-foreground">Why: {p.why}</p></Card>
            ))}
          </> : <Empty>Not written yet.</Empty>}
        </TabsContent>
      </TabsRoot>
    </article>
  );
}
