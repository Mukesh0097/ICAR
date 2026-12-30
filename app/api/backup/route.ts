import { NextResponse } from "next/server";
import { body, fail } from "@/lib/api";
import { importSchema } from "@/lib/backup";
import { db } from "@/lib/db";
import { AttemptModel, Bookmark, Mistake, Plan, Revision, TopicProgress } from "@/models";

// Both directions work in small pages so requests stay within Vercel's body size limit.
const PAGE = 10;

export async function GET(req: Request) {
  const skip = Math.max(0, Number(new URL(req.url).searchParams.get("skip")) || 0);
  await db();
  const [attempts, total, progress, mistakes, bookmarks, revisions, plans] = await Promise.all([
    AttemptModel.find().sort({ startedAt: 1, _id: 1 }).skip(skip).limit(PAGE).lean(),
    AttemptModel.countDocuments(),
    skip ? [] : TopicProgress.find().lean(),
    skip ? [] : Mistake.find().lean(),
    skip ? [] : Bookmark.find().lean(),
    skip ? [] : Revision.find().lean(),
    skip ? [] : Plan.find().lean(),
  ]);
  return NextResponse.json({ attempts, total, progress, mistakes, bookmarks, revisions, plans });
}

/** Merges a backup into the database. Records with the same id are replaced; nothing is deleted. */
export async function POST(req: Request) {
  const data = await body(req, importSchema);
  if (!data) return fail("This is not a valid backup file");
  if (data.dryRun) return NextResponse.json({ ok: true, skipped: 0 });
  await db();
  for (const { _id, ...p } of data.progress) await TopicProgress.replaceOne({ _id }, p, { upsert: true });
  for (const { _id, ...m } of data.mistakes) await Mistake.replaceOne({ _id }, m, { upsert: true });
  for (const { _id, ...b } of data.bookmarks) await Bookmark.replaceOne({ _id }, b, { upsert: true });
  for (const { _id, ...r } of data.revisions) await Revision.replaceOne({ _id }, r, { upsert: true });
  for (const { _id, ...p } of data.plans) await Plan.replaceOne({ _id }, p, { upsert: true });
  let skipped = 0;
  for (const { _id, ...a } of data.attempts) {
    try {
      await AttemptModel.replaceOne({ _id }, a as never, { upsert: true });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
      skipped++; // another unfinished attempt of this test already exists here
    }
  }
  return NextResponse.json({ ok: true, skipped });
}
