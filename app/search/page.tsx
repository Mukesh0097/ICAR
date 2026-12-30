import Link from "next/link";
import { Reveal, Source } from "@/components/Review";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader, SectionTitle } from "@/components/ui/page";
import { db } from "@/lib/db";
import { Question, Topic } from "@/models";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (typeof raw === "string" ? raw : "").trim().slice(0, 80);
  await db();
  const match = q.length >= 2 ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
  const [topics, questions] = match ? await Promise.all([
    Topic.find({ retired: false, $or: [{ name: match }, { explanation: match }] }, { name: 1, explanation: 1 }).sort({ order: 1 }).limit(30).lean(),
    Question.find({ retired: false, pool: { $in: ["bank", "pyq"] }, $or: [{ stem: match }, { options: match }] }).limit(20).lean(),
  ]) : [[], []];
  const snippet = (text: string) => {
    const at = match ? text.search(match) : -1;
    return at < 0 ? "" : `…${text.slice(Math.max(0, at - 60), at + 100).replace(/[#*|`]/g, "")}…`;
  };
  return (
    <div>
      <PageHeader title="Search" description="Notes and practice questions." />
      <form action="/search" className="flex gap-2">
        <input name="q" defaultValue={q} aria-label="Search" minLength={2} required className="min-w-0 flex-1 rounded-lg border bg-card px-3 py-2 text-sm" placeholder="e.g. deadlock" />
        <Button type="submit">Search</Button>
      </form>
      {match && !topics.length && !questions.length && <div className="mt-4"><Empty>No matches for “{q}”.</Empty></div>}
      {topics.length > 0 && <><SectionTitle>Topics</SectionTitle><div className="space-y-3">{topics.map((t) => (
        <Card key={t._id}><Link className="font-semibold text-primary hover:underline" href={`/topics/${t._id}`}>{t.name}</Link><p className="mt-1 text-sm text-muted-foreground">{snippet(t.explanation)}</p></Card>
      ))}</div></>}
      {questions.length > 0 && <><SectionTitle>Questions</SectionTitle><div className="space-y-3">{questions.map((x) => (
        <Card key={x._id}><Source q={x} /><p className="mt-2 font-medium whitespace-pre-wrap">{x.stem}</p><Reveal q={x} />
          <Link className="mt-2 inline-block text-sm text-primary hover:underline" href={`/topics/${x.topicId}`}>Open topic</Link></Card>
      ))}</div></>}
    </div>
  );
}
