import { ChevronLeft, ChevronRight, ExternalLink, NotebookPen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Md } from "@/components/Notes";
import { TabList, TabsContent, TabsRoot } from "@/components/radix";
import { Letter, Reveal, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { StatusSelect } from "@/components/StatusSelect";
import { BookmarkButton, ReadingProgress, ReviseButtons } from "@/components/StudyTools";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader, SectionTitle } from "@/components/ui/page";
import { db } from "@/lib/db";
import { headings, keyPoints } from "@/lib/notes";
import { cn } from "@/lib/utils";
import { AttemptModel, Bookmark, Question, Revision, Test, Topic, TopicProgress, type QuestionDoc } from "@/models";

const tone = { easy: "success", medium: "warning", hard: "danger" } as const;
const LEVELS = ["all", "easy", "medium", "hard"] as const;
const day = (d: Date) => d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });

function Questions({ list, marked }: { list: QuestionDoc[]; marked: Set<string> }) {
  return (
    <ol className="space-y-3">{list.map((q, n) => (
      <li key={q._id}>
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Q{n + 1}</span><Badge tone={tone[q.difficulty]}>{q.difficulty}</Badge><Source q={q} />
            <span className="ml-auto"><BookmarkButton kind="question" refId={q._id} initial={marked.has(`question:${q._id}`)} /></span>
          </div>
          <p className="mt-2 font-medium whitespace-pre-wrap">{q.stem}</p>
          <ul className="mt-2 space-y-1.5 text-sm">{q.options.map((o, i) => <li key={i} className="flex items-center gap-3"><Letter i={i} />{o}</li>)}</ul>
          <Reveal q={q} />
        </Card>
      </li>
    ))}</ol>
  );
}

export default async function TopicPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; level?: string }>;
}) {
  await db();
  const { id } = await params;
  const { tab = "learn", level = "all" } = await searchParams;
  const topic = await Topic.findOne({ _id: id, retired: false }).lean();
  if (!topic) notFound();
  // Mock and test questions are never loaded here, so they stay unseen.
  const [questions, progress, test, revision, marks, previous, next, attempts] = await Promise.all([
    Question.find({ topicId: id, pool: { $in: ["bank", "pyq"] }, retired: false }).lean<QuestionDoc[]>(),
    TopicProgress.findById(id).lean(),
    Test.exists({ _id: `topic-${id}`, retired: false }),
    Revision.findById(id).lean(),
    Bookmark.find({}, { _id: 1 }).lean(),
    Topic.findOne({ retired: false, order: { $lt: topic.order } }, { name: 1 }).sort({ order: -1 }).lean(),
    Topic.findOne({ retired: false, order: { $gt: topic.order } }, { name: 1 }).sort({ order: 1 }).lean(),
    AttemptModel.find({ testId: { $in: [`topic-${id}`, `quiz-${id}`] }, status: "submitted" }, { title: 1, result: 1, submittedAt: 1 })
      .sort({ submittedAt: -1 }).limit(5).lean(),
  ]);
  const marked = new Set(marks.map((m) => m._id));
  const order = ["easy", "medium", "hard"];
  const pyqs = questions.filter((q) => q.pool === "pyq");
  const bank = questions.filter((q) => q.pool === "bank").sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty));
  const shown = level === "all" ? bank : bank.filter((q) => q.difficulty === level);
  const toc = headings(topic.explanation);
  const points = keyPoints(topic.explanation);
  const status = topic.status ?? "generated";
  const sources = topic.sources ?? [];
  return (
    <article>
      <ReadingProgress />
      <Link href="/syllabus" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" />Syllabus</Link>
      <PageHeader title={topic.name} description={<>{topic.subject.name} › {topic.unit.name}{topic.origin === "breakdown" && " (topic split is our own)"}</>}>
        <div className="flex items-center gap-2">
          <BookmarkButton kind="topic" refId={id} initial={marked.has(`topic:${id}`)} />
          <StatusSelect topicId={id} initial={progress?.status ?? "not-started"} />
        </div>
      </PageHeader>
      <TabsRoot key={id} defaultValue={tab}>
        <TabList tabs={[{ value: "learn", label: "Learn" }, { value: "revise", label: "Revise" }, { value: "points", label: "Key points" },
          { value: "pyq", label: `PYQs (${pyqs.length})` }, { value: "practice", label: `Practice (${bank.length})` }, { value: "tests", label: "Tests" }]} />

        <TabsContent value="learn" className="space-y-3 outline-none">
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge tone={status === "verified" || status === "published" ? "success" : "warning"}>{status.replace("-", " ")}</Badge>
            {sources.length ? `AI-written with reference to the ${sources.length} sources below. Not yet reviewed by a person.` : "AI-drafted. Not yet checked against a source."}
          </p>
          {!topic.explanation && <Empty>Study notes for this topic are not written yet.</Empty>}
          {toc.length > 2 && (
            <Card>
              <p className="mb-2 text-sm font-semibold">Contents</p>
              <ul className="space-y-1 text-sm">{toc.map((h) => <li key={h.id} className={cn(h.level === 3 && "pl-4")}><a className="text-primary hover:underline" href={`#${h.id}`}>{h.text}</a></li>)}</ul>
            </Card>
          )}
          {topic.explanation && <Card><Md>{topic.explanation}</Md></Card>}
          {sources.length > 0 && <>
            <SectionTitle>References</SectionTitle>
            <Card><ul className="space-y-2 text-sm">{sources.map((s) => (
              <li key={s.url + s.supports}>
                <a className="inline-flex items-center gap-1 font-medium underline" href={s.url} target="_blank" rel="noreferrer">{s.title}<ExternalLink className="size-3" /></a>
                <span className="text-muted-foreground"> · {s.publisher}{s.year ? `, ${s.year}` : ""}{s.locator ? ` · ${s.locator}` : ""}. Supports: {s.supports}</span>
              </li>
            ))}</ul></Card>
          </>}
        </TabsContent>

        <TabsContent value="revise" className="space-y-3 outline-none">
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">{revision ? `Revised ${revision.history.length} time(s). Next due ${day(revision.dueAt)}.` : "Not revised yet."}</p>
            <ReviseButtons topicId={id} />
          </Card>
          {topic.revisionNote ? (
            <Card className="border-primary/30 bg-primary/5">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><NotebookPen className="size-4" />Revision note</p>
              <Md>{topic.revisionNote}</Md>
            </Card>
          ) : <Empty>No revision note yet.</Empty>}
        </TabsContent>

        <TabsContent value="points" className="space-y-3 outline-none">
          {points.length ? <Card><ul className="list-disc space-y-1.5 pl-5 text-sm">{points.map((p) => <li key={p.text}>{p.text}</li>)}</ul></Card>
            : <Empty>No highlighted points in these notes.</Empty>}
          {topic.probableTypes.length > 0 && <>
            <SectionTitle>Likely question types</SectionTitle>
            <p className="text-sm text-muted-foreground">Estimates from the syllabus only. No past papers are loaded.</p>
            {topic.probableTypes.map((p) => (
              <Card key={p.type}><p className="font-semibold">{p.type}</p><p className="mt-1 text-sm">Example: {p.example}</p><p className="mt-1 text-sm text-muted-foreground">Why: {p.why}</p></Card>
            ))}
          </>}
        </TabsContent>

        <TabsContent value="pyq" className="outline-none">
          {pyqs.length ? <Questions list={pyqs} marked={marked} />
            : <Empty>No verified past-paper questions for this topic. A question appears here only with its exam, year and source.</Empty>}
        </TabsContent>

        <TabsContent value="practice" className="space-y-3 outline-none">
          <nav aria-label="Difficulty" className="flex flex-wrap gap-2 text-sm">
            {LEVELS.map((l) => (
              <Link key={l} href={`/topics/${id}?tab=practice&level=${l}`} scroll={false} aria-current={l === level ? "true" : undefined}
                className={cn("rounded-lg border px-3 py-1 capitalize", l === level ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted")}>
                {l} ({l === "all" ? bank.length : bank.filter((q) => q.difficulty === l).length})
              </Link>
            ))}
          </nav>
          {shown.length ? <Questions list={shown} marked={marked} /> : <Empty>No practice questions at this level.</Empty>}
        </TabsContent>

        <TabsContent value="tests" className="space-y-3 outline-none">
          {bank.length > 0 && <Card className="flex items-center justify-between gap-3">
            <p className="text-sm"><span className="font-semibold">Quick quiz</span><br /><span className="text-muted-foreground">Up to 15 random practice questions, timed.</span></p>
            <StartButton testId={`quiz-${id}`} label="Start quiz" />
          </Card>}
          {test && <Card className="flex items-center justify-between gap-3">
            <p className="text-sm"><span className="font-semibold">Topic test</span><br /><span className="text-muted-foreground">Questions not shown in practice.</span></p>
            <StartButton testId={`topic-${id}`} label="Take test" />
          </Card>}
          {attempts.map((a) => (
            <Link key={a._id} href={`/attempts/${a._id}`} className="block rounded-xl border bg-card p-4 text-sm hover:bg-muted">
              {day(a.submittedAt!)} · {a.title} · {a.result?.score} / {a.result?.maxScore}
            </Link>
          ))}
        </TabsContent>
      </TabsRoot>
      <nav aria-label="Topics" className="mt-8 flex justify-between gap-3 text-sm">
        {previous ? <Link className="flex items-center gap-1 text-primary hover:underline" href={`/topics/${previous._id}`}><ChevronLeft className="size-4 shrink-0" />{previous.name}</Link> : <span />}
        {next && <Link className="flex items-center gap-1 text-right text-primary hover:underline" href={`/topics/${next._id}`}>{next.name}<ChevronRight className="size-4 shrink-0" /></Link>}
      </nav>
    </article>
  );
}
