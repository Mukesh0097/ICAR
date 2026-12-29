import mongoose from "mongoose";
import { loadContent, validate } from "../lib/content";
import { db } from "../lib/db";
import { seed } from "../lib/seed";

for (const file of [".env.local", ".env"]) { try { process.loadEnvFile(file); } catch {} }

// Vercel runs this during every build. Only production may write, so unmerged content never reaches the live database.
if (process.argv.includes("--deploy") && process.env.VERCEL_ENV !== "production") {
  console.log("[seed] Skipped: not a Vercel production build.");
  process.exit(0);
}

const content = loadContent();
if (process.argv.includes("--check")) {
  const errors = validate(content);
  console.log(errors.length ? errors.join("\n") : `Content OK: ${content.questions.length} questions`);
  process.exit(errors.length ? 1 : 0);
}

/** Says what to fix. The connection string is never printed, because build logs are kept. */
function hint(message: string) {
  if (/MONGODB_URI is not set/.test(message)) return "Add MONGODB_URI in Vercel > Settings > Environment Variables (Production).";
  if (/auth/i.test(message)) return "Check the database user name and password in MONGODB_URI. URL-encode @ : / # ? in the password.";
  if (/ENOTFOUND|querySrv|Invalid scheme|parse/i.test(message)) return "MONGODB_URI looks wrong. Copy the connection string from Atlas again.";
  if (/whitelist|Server selection|ECONNREFUSED|ETIMEDOUT|timed out|Could not connect/i.test(message)) return "In Atlas > Network Access, allow 0.0.0.0/0 and check the cluster is running.";
  return "See the error above.";
}

try {
  await db();
  console.log("[seed] Done:", await seed(content));
  await mongoose.disconnect();
} catch (e) {
  const message = (e instanceof Error ? e.message : String(e)).replace(/mongodb(\+srv)?:\/\/\S+/g, "[connection string]");
  console.error(`[seed] FAILED: ${message}\n[seed] Fix: ${hint(message)}`);
  process.exit(1);
}
