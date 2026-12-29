import { NextResponse } from "next/server";
import { z } from "zod";

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | null> {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}
