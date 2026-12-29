import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { startOrResume } from "@/lib/attempts";

export async function POST(req: Request) {
  const data = await body(req, z.object({ testId: z.string().min(1) }));
  if (!data) return fail("testId is required");
  try {
    return NextResponse.json({ id: await startOrResume(data.testId) });
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Could not start the test");
  }
}
