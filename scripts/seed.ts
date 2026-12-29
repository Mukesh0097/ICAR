import mongoose from "mongoose";
import { loadContent, validate } from "../lib/content";
import { db } from "../lib/db";
import { seed } from "../lib/seed";

for (const file of [".env.local", ".env"]) { try { process.loadEnvFile(file); } catch {} }

const content = loadContent();
if (process.argv.includes("--check")) {
  const errors = validate(content);
  console.log(errors.length ? errors.join("\n") : `Content OK: ${content.questions.length} questions`);
  process.exit(errors.length ? 1 : 0);
}
await db();
console.log("Seeded", await seed(content));
await mongoose.disconnect();
