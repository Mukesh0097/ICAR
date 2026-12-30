import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { nextRevision } from "@/lib/revision";
import { Revision, Topic } from "@/models";

export async function POST(req: Request) {
  const data = await body(req, z.object({ topicId: z.string().min(1), remembered: z.boolean() }));
  if (!data) return fail("Invalid revision");
  await db();
  if (!(await Topic.exists({ _id: data.topicId }))) return fail("Unknown topic", 404);
  const next = nextRevision(await Revision.findById(data.topicId).lean(), data.remembered);
  await Revision.replaceOne({ _id: data.topicId }, next, { upsert: true });
  return NextResponse.json({ ok: true, dueAt: next.dueAt });
}
