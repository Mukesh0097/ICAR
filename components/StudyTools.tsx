"use client";
import { Bookmark, BookmarkCheck, Check, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const send = (url: string, method: string, data: unknown) =>
  fetch(url, { method, body: JSON.stringify(data) }).then((r) => r.ok, () => false);

export function BookmarkButton({ kind, refId, initial }: { kind: "topic" | "question"; refId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const router = useRouter();
  async function toggle() {
    setOn(!on);
    if (await send("/api/bookmarks", "PUT", { kind, refId, on: !on })) router.refresh();
    else { setOn(on); toast.error("Could not save"); }
  }
  return (
    <Button variant="ghost" size="sm" onClick={toggle} aria-pressed={on}>
      {on ? <BookmarkCheck className="text-primary" /> : <Bookmark />}{on ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}

export function ReviseButtons({ topicId }: { topicId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function mark(remembered: boolean) {
    setBusy(true);
    if (await send("/api/revision", "POST", { topicId, remembered })) { toast.success("Revision recorded"); router.refresh(); }
    else toast.error("Could not save");
    setBusy(false);
  }
  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={busy} onClick={() => mark(true)}><Check />Revised</Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => mark(false)}><RotateCcw />Forgot it</Button>
    </div>
  );
}

/** A thin bar showing how far down the page the reader is. */
export function ReadingProgress() {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    const update = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setPercent(room > 0 ? Math.min(100, (100 * window.scrollY) / room) : 100);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return <div aria-hidden className="fixed top-0 left-0 z-20 h-1 bg-primary md:left-60" style={{ right: `${100 - percent}%` }} />;
}
