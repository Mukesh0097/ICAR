import mongoose from "mongoose";

const g = globalThis as unknown as { _mongo?: Promise<typeof mongoose> };

/** One connection, reused across serverless invocations on a warm instance. */
export function db() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  g._mongo ??= mongoose.connect(uri, { bufferCommands: false, maxPoolSize: 5 }).catch((e) => {
    g._mongo = undefined;
    throw e;
  });
  return g._mongo;
}
