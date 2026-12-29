import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { submit } from "@/lib/attempts";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await submit((await ctx.params).id, "user");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail("Could not submit, please retry", 500);
  }
}
