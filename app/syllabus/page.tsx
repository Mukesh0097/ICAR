import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { StatusSelect } from "@/components/StatusSelect";
import { AccordionContent, AccordionHeader, AccordionItem, AccordionRoot, AccordionTrigger, TabList, TabsContent, TabsRoot } from "@/components/radix";
import { Badge } from "@/components/ui/badge";
import { Empty, PageHeader } from "@/components/ui/page";
import { Progress } from "@/components/ui/progress";
import { exam, type Paper } from "@/config/exam";
import { SYLLABUS_VERSION as V } from "@/config/syllabus";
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
  const papers = ["prelims", "mains"] as Paper[];
  return (
    <div>
      <PageHeader title="Syllabus" description="Mark each topic as you go." />
      <p className="mb-4 text-xs text-muted-foreground">
        Follows the {V.cycle} <a className="underline" href={V.url} target="_blank" rel="noreferrer">official scheme and syllabus</a> ({V.publisher}; {V.reference}). {V.note}
      </p>
      {!topics.length ? <Empty>No topics yet. They load on the next production deploy.</Empty> : (
        <TabsRoot defaultValue="prelims">
          <TabList tabs={papers.map((p) => ({ value: p, label: exam[p].label }))} />
          {papers.map((paper) => (
            <TabsContent key={paper} value={paper} className="outline-none">
              <AccordionRoot type="multiple" className="space-y-3" defaultValue={paper === "mains" ? ["Information Technology"] : []}>
                {group(topics.filter((t) => t.paper === paper), (t) => t.subject.name).map(([subject, list]) => {
                  const done = list.filter((t) => status.get(t._id) === "completed").length;
                  return (
                    <AccordionItem key={subject} value={subject} className="overflow-hidden rounded-xl border bg-card shadow-xs">
                      <AccordionHeader>
                        <AccordionTrigger className="group flex w-full items-center gap-4 p-4 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted sm:px-5">
                          <span className="flex-1">
                            <span className="mb-2 flex justify-between gap-3"><span className="font-semibold">{subject}</span><span className="text-sm text-muted-foreground tabular-nums">{done}/{list.length}</span></span>
                            <Progress value={Math.round((100 * done) / list.length)} label={`${subject} completed`} />
                          </span>
                          <ChevronDown className="size-5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                        </AccordionTrigger>
                      </AccordionHeader>
                      <AccordionContent className="border-t">
                        {group(list, (t) => t.unit.name).map(([unit, inUnit]) => (
                          <div key={unit}>
                            <p className="bg-muted/60 px-4 py-2 text-xs font-semibold text-muted-foreground sm:px-5">{unit}</p>
                            <ul className="divide-y">{inUnit.map((t) => (
                              <li key={t._id} className="flex items-center justify-between gap-3 px-4 py-2 sm:px-5">
                                <span className="text-sm">
                                  <Link className="font-medium hover:text-primary hover:underline" href={`/topics/${t._id}`}>{t.name}</Link>
                                  {!t.explanation && <Badge className="ml-2">notes pending</Badge>}
                                </span>
                                <StatusSelect topicId={t._id} initial={status.get(t._id) ?? "not-started"} />
                              </li>
                            ))}</ul>
                          </div>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </AccordionRoot>
            </TabsContent>
          ))}
        </TabsRoot>
      )}
    </div>
  );
}
