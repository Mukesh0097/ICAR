import Link from "next/link";
import { Reveal, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader } from "@/components/ui/page";
import { MISTAKES_TEST_ID } from "@/lib/attempts";
import { db } from "@/lib/db";
import { Mistake, Question } from "@/models";

export default async function Mistakes() {
  await db();
  const list = await Mistake.find({ resolved: false }).sort({ lastWrongAt: -1 }).lean();
  const questions = new Map((await Question.find({ _id: { $in: list.map((m) => m._id) }, retired: false }).lean()).map((q) => [q._id, q]));
  return (
    <div>
      <PageHeader title="Wrong answers" description="A question leaves this list after two correct answers in a row during practice.">
        {questions.size > 0 && <StartButton testId={MISTAKES_TEST_ID} label="Practise these (up to 25)" />}
      </PageHeader>
      {!questions.size && <Empty>Nothing to practise. Questions you get wrong in a test show up here.</Empty>}
      <ul className="space-y-3">{list.map((m) => {
        const q = questions.get(m._id);
        return q && (
          <li key={m._id}>
            <Card>
              <div className="flex flex-wrap items-center gap-2 text-xs"><Badge tone="danger">wrong {m.timesWrong}×</Badge><Source q={q} /><Link className="ml-auto font-medium text-primary hover:underline" href={`/topics/${m.topicId}`}>Study topic</Link></div>
              <p className="mt-2 font-medium whitespace-pre-wrap">{q.stem}</p>
              <Reveal q={q} />
            </Card>
          </li>
        );
      })}</ul>
    </div>
  );
}
