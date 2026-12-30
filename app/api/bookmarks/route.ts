import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { Bookmark } from "@/models";

export async function PUT(req: Request) {
  const data = await body(req, z.object({ kind: z.enum(["topic", "question"]), refId: z.string().min(1).max(200), on: z.boolean() }));
  if (!data) return fail("Invalid bookmark");
  const { kind, refId, on } = data;
  await db();
  const _id = `${kind}:${refId}`;
  if (on) await Bookmark.updateOne({ _id }, { $setOnInsert: { kind, refId, createdAt: new Date() } }, { upsert: true });
  else await Bookmark.deleteOne({ _id });
  return NextResponse.json({ ok: true });
}
