import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { TopicProgress } from "@/models";

export async function PUT(req: Request) {
  const data = await body(req, z.object({ topicId: z.string().min(1), status: z.enum(["not-started", "studying", "completed"]) }));
  if (!data) return fail("Invalid status");
  await db();
  await TopicProgress.updateOne({ _id: data.topicId }, { $set: { status: data.status, updatedAt: new Date() } }, { upsert: true });
  return NextResponse.json({ ok: true });
}
