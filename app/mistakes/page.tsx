import Link from "next/link";
import { Answered, Source } from "@/components/Review";
import { StartButton } from "@/components/StartButton";
import { MISTAKES_TEST_ID } from "@/lib/attempts";
import { db } from "@/lib/db";
import { Mistake, Question } from "@/models";

export default async function Mistakes() {
  await db();
  const list = await Mistake.find({ resolved: false }).sort({ lastWrongAt: -1 }).lean();
  const questions = new Map((await Question.find({ _id: { $in: list.map((m) => m._id) }, retired: false }).lean()).map((q) => [q._id, q]));
  return (
    <div>
      <h1 className="h1">Wrong answers</h1>
      <p className="mb-3 text-sm text-neutral-500">A question leaves this list after two correct answers in a row during practice.</p>
      {questions.size ? <StartButton testId={MISTAKES_TEST_ID} label="Practise these (up to 25)" /> : <p className="card">Nothing to practise.</p>}
      <ul className="mt-4 space-y-3">{list.map((m) => {
        const q = questions.get(m._id);
        return q && (
          <li key={m._id} className="card">
            <p className="flex flex-wrap gap-2 text-xs"><span className="tag">wrong {m.timesWrong}×</span><Source q={q} /><Link className="underline" href={`/topics/${m.topicId}`}>study topic</Link></p>
            <p className="mt-1 whitespace-pre-wrap">{q.stem}</p>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Show answer</summary><Answered q={q} /></details>
          </li>
        );
      })}</ul>
    </div>
  );
}
