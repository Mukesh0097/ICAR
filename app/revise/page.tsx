import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Md } from "@/components/Notes";
import { TabList, TabsContent, TabsRoot } from "@/components/radix";
import { Reveal, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { ReviseButtons } from "@/components/StudyTools";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader } from "@/components/ui/page";
import { db } from "@/lib/db";
import { keyPoints } from "@/lib/notes";
import { todayInIndia } from "@/lib/planner";
import { Bookmark, Mistake, Question, Revision, Topic, TopicProgress, type TopicDoc } from "@/models";

const day = (d: Date) => todayInIndia(d);
const CARDS = 20;

export default async function Revise({ searchParams }: { searchParams: Promise<{ subject?: string; tab?: string }> }) {
  await db();
  const { subject, tab = "due" } = await searchParams;
  const [topics, revisions, progress, marks, mistakes] = await Promise.all([
    Topic.find({ retired: false }).sort({ order: 1 }).lean<TopicDoc[]>(),
    Revision.find().lean(),
    TopicProgress.find({ status: { $ne: "not-started" } }).lean(),
    Bookmark.find().sort({ createdAt: -1 }).lean(),
    Mistake.countDocuments({ resolved: false }),
  ]);
  const byId = new Map(topics.map((t) => [t._id, t]));
  const revised = new Map(revisions.map((r) => [r._id, r]));
  const today = day(new Date());
  // Due: scheduled for today or earlier, or started and never revised.
  const due = [
    ...revisions.filter((r) => day(r.dueAt) <= today).map((r) => r._id),
    ...progress.map((p) => p._id).filter((id) => !revised.has(id)),
  ].filter((id) => byId.has(id));
  const subjects = [...new Map(topics.map((t) => [t.subject.id, t.subject.name]))];
  const chosen = subjects.find(([id]) => id === subject)?.[0] ?? subjects[0]?.[0];
  const list = topics.filter((t) => t.subject.id === chosen);
  // A different window of cards each day.
  const all = list.flatMap((t) => keyPoints(t.explanation).map((p) => ({ ...p, topic: t })));
  const start = all.length ? (Date.parse(today) / 86_400_000 * CARDS) % all.length : 0;
  const cards = [...all.slice(start), ...all.slice(0, start)].slice(0, CARDS);
  const questionIds = marks.filter((m) => m.kind === "question").map((m) => m.refId);
  const saved = new Map((await Question.find({ _id: { $in: questionIds }, retired: false }).lean()).map((q) => [q._id, q]));
  const link = (id: string) => <Link className="font-medium hover:text-primary hover:underline" href={`/topics/${id}?tab=revise`}>{byId.get(id)?.name}</Link>;

  const picker = (value: string) => (
    <nav aria-label="Subject" className="mb-3 flex flex-wrap gap-2 text-sm">
      {subjects.map(([id, name]) => (
        <Link key={id} href={`/revise?tab=${value}&subject=${id}`} scroll={false}
          className={id === chosen ? "rounded-lg border border-primary bg-primary/10 px-3 py-1 text-primary" : "rounded-lg border px-3 py-1 hover:bg-muted"}>{name}</Link>
      ))}
    </nav>
  );

  return (
    <div>
      <PageHeader title="Revision" description="Topics come back after 1, 3, 7, 14, 30 and 60 days.">
        <Link href="/mistakes" className="text-sm font-medium text-primary hover:underline">{mistakes} wrong answer(s) to practise</Link>
      </PageHeader>
      <TabsRoot defaultValue={tab}>
        <TabList tabs={[{ value: "due", label: `Due (${due.length})` }, { value: "notes", label: "Short notes" }, { value: "cards", label: "Flashcards" }, { value: "saved", label: `Saved (${marks.length})` }]} />
        <TabsContent value="due" className="space-y-3 outline-none">
          {!due.length && <Empty>Nothing due. Topics appear here once you start them on the syllabus page.</Empty>}
          {due.map((id) => (
            <Card key={id} className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm">{link(id)}{!revised.has(id) && <Badge className="ml-2">first revision</Badge>}</span>
              <ReviseButtons topicId={id} />
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="notes" className="space-y-3 outline-none">
          {picker("notes")}
          {list.map((t) => (
            <Card key={t._id}>
              <p className="mb-2 text-sm">{link(t._id)}</p>
              {t.revisionNote ? <Md>{t.revisionNote}</Md> : <p className="text-sm text-muted-foreground">No revision note yet.</p>}
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="cards" className="space-y-3 outline-none">
          {picker("cards")}
          <p className="text-sm text-muted-foreground">Recall what you know about the term, then open the card. {CARDS} cards a day.</p>
          {!cards.length && <Empty>No highlighted terms in this subject.</Empty>}
          {cards.map((c) => (
            <Card key={c.topic._id + c.text}>
              <details className="group">
                <summary className="flex list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                  <span><span className="font-semibold">{c.term}</span><span className="ml-2 text-xs text-muted-foreground">{c.topic.name}</span></span>
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-sm">{c.text}</p>
              </details>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="saved" className="space-y-3 outline-none">
          {!marks.length && <Empty>Bookmark topics and questions to collect them here.</Empty>}
          {marks.filter((m) => m.kind === "topic" && byId.has(m.refId)).map((m) => <Card key={m._id} className="text-sm">{link(m.refId)}</Card>)}
          {questionIds.map((id) => {
            const q = saved.get(id);
            return q && <Card key={id}><Source q={q} /><p className="mt-2 font-medium whitespace-pre-wrap">{q.stem}</p><Reveal q={q} /></Card>;
          })}
        </TabsContent>
      </TabsRoot>
      <div className="mt-6 flex flex-wrap gap-2">
        <StartButton testId="mixed-prelims" label="Mixed Prelims quiz" />
        <StartButton testId="mixed-mains" label="Mixed Mains quiz" />
      </div>
    </div>
  );
}
