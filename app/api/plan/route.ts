import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { Plan } from "@/models";

const schema = z.object({
  weekdayMinutes: z.number().int().min(0).max(960), weekendMinutes: z.number().int().min(0).max(960),
  dailyQuestions: z.number().int().min(0).max(300), mockEveryDays: z.number().int().min(0).max(90),
  examDate: z.union([z.literal(""), z.iso.date()]),
});

export async function PUT(req: Request) {
  const data = await body(req, schema);
  if (!data) return fail("Check the numbers and the date");
  await db();
  await Plan.replaceOne({ _id: "plan" }, data, { upsert: true });
  return NextResponse.json({ ok: true });
}
