"use client";
import { GraduationCap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
    <Card className="w-full max-w-sm !p-7">
      <span className="mb-4 grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground"><GraduationCap className="size-6" /></span>
      <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">ICAR T-3 / T-4, Information Technology</p>
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="password" className="block text-sm font-medium">Password</label>
        <input id="password" name="password" type="password" required autoFocus autoComplete="current-password"
          className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/30" />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button size="lg" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </Card>
  );
}
