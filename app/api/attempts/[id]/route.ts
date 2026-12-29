import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { submit } from "@/lib/attempts";
import { db } from "@/lib/db";
import { isExpired } from "@/lib/scoring";
import { AttemptModel } from "@/models";

const schema = z.object({
  items: z.array(z.object({
    i: z.number().int().min(0).max(499), selected: z.number().int().min(0).max(3).nullable(),
    marked: z.boolean(), visited: z.boolean(), timeMs: z.number().min(0).max(86_400_000),
  })).max(500),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data = await body(req, schema);
  if (!data) return fail("Invalid save");
  await db();
  const a = await AttemptModel.findById(id, { status: 1, deadlineAt: 1, "responses.questionId": 1 }).lean();
  if (!a) return fail("Attempt not found", 404);
  if (a.status === "submitted") return fail("Already submitted", 409);
  if (isExpired(a.deadlineAt)) {
    await submit(id, "timeout");
    return fail("Time is over", 409);
  }
  const set: Record<string, unknown> = {};
  const max: Record<string, number> = {};
  for (const { i, selected, marked, visited, timeMs } of data.items) {
    if (i >= a.responses.length) continue;
    set[`responses.${i}.selected`] = selected;
    set[`responses.${i}.marked`] = marked;
    set[`responses.${i}.visited`] = visited;
    max[`responses.${i}.timeMs`] = Math.round(timeMs);
  }
  if (Object.keys(set).length) {
    const written = await AttemptModel.updateOne({ _id: id, status: "in-progress" }, { $set: set, $max: max, $inc: { version: 1 } });
    if (!written.matchedCount) return fail("Already submitted", 409);
  }
  return NextResponse.json({ ok: true });
}
