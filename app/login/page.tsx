"use client";
import { useState } from "react";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const password = new FormData(e.currentTarget).get("password");
    const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ password }) });
    if (res.ok) return window.location.assign("/");
    setError((await res.json()).error);
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="card mx-auto mt-10 flex max-w-sm flex-col gap-3">
      <h1 className="text-xl font-bold">Sign in</h1>
      <input name="password" type="password" required autoFocus placeholder="Password" className="rounded-lg border border-neutral-400 bg-transparent px-3 py-2" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn-primary" disabled={busy}>Sign in</button>
    </form>
  );
}
