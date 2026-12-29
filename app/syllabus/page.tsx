import Link from "next/link";
import { StatusSelect } from "@/components/StatusSelect";
import { exam, type Paper } from "@/config/exam";
import { db } from "@/lib/db";
import { Topic, TopicProgress, type TopicDoc } from "@/models";

function group<T>(items: T[], key: (t: T) => string) {
  const map = new Map<string, T[]>();
  for (const i of items) map.set(key(i), [...(map.get(key(i)) ?? []), i]);
  return [...map.entries()];
}

export default async function Syllabus() {
  await db();
  const [topics, progress] = await Promise.all([Topic.find({ retired: false }).sort({ order: 1 }).lean<TopicDoc[]>(), TopicProgress.find().lean()]);
  const status = new Map(progress.map((p) => [p._id, p.status]));
  const count = (list: TopicDoc[]) => `${list.filter((t) => status.get(t._id) === "completed").length}/${list.length}`;
  return (
    <div>
      <h1 className="h1">Syllabus checklist</h1>
      {!topics.length && <p className="card">No topics yet. Run the seed script.</p>}
      {(["prelims", "mains"] as Paper[]).map((paper) => (
        <section key={paper}>
          <h2 className="h2">{exam[paper].label}</h2>
          {group(topics.filter((t) => t.paper === paper), (t) => t.subject.name).map(([subject, list]) => (
            <details key={subject} className="card mb-3">
              <summary className="cursor-pointer font-medium">{subject} <span className="text-sm text-neutral-500">{count(list)} completed</span></summary>
              {group(list, (t) => t.unit.name).map(([unit, inUnit]) => (
                <div key={unit} className="mt-3">
                  <p className="text-sm font-semibold">{unit}</p>
                  <ul>{inUnit.map((t) => (
                    <li key={t._id} className="flex items-center justify-between gap-3 py-1">
                      <span><Link className="underline" href={`/topics/${t._id}`}>{t.name}</Link>
                        {!t.explanation && <span className="tag ml-2">notes pending</span>}</span>
                      <StatusSelect topicId={t._id} initial={status.get(t._id) ?? "not-started"} />
                    </li>
                  ))}</ul>
                </div>
              ))}
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
