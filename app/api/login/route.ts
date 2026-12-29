import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/api";
import { COOKIE, SESSION_DAYS, makeToken, passwordMatches } from "@/lib/auth";

export async function POST(req: Request) {
  const password = process.env.APP_PASSWORD;
  if (!password) return fail("APP_PASSWORD is not set on the server", 500);
  const data = await body(req, z.object({ password: z.string() }));
  if (!data || !(await passwordMatches(data.password, password))) {
    await new Promise((r) => setTimeout(r, 1000)); // slows guessing
    return fail("Wrong password", 401);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await makeToken(password), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86_400,
  });
  return res;
}
