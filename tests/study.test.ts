import { describe, expect, it } from "vitest";
import { loadContent, validate } from "@/lib/content";
import { headings, keyPoints } from "@/lib/notes";
import { DEFAULT_PLAN, interleave, schedule } from "@/lib/planner";
import { INTERVALS, nextRevision } from "@/lib/revision";
import { byDifficulty, toRevise } from "@/lib/stats";
import type { Response } from "@/lib/types";

describe("notes", () => {
  const md = "## Basics\nA **kernel** is the core of an operating system. Other text.\n### Types\n| **x** | y |";
  it("lists headings", () => expect(headings(md).map((h) => h.id)).toEqual(["basics", "types"]));
  it("pulls sentences with a highlighted term", () =>
    expect(keyPoints(md)).toEqual([{ term: "kernel", text: "A kernel is the core of an operating system." }]));
});

describe("spaced revision", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  it("climbs one step each time and stops at the top", () => {
    let r = nextRevision(null, true, now);
    expect(r.level).toBe(0);
    for (let i = 0; i < 10; i++) r = nextRevision(r, true, now);
    expect(r.level).toBe(INTERVALS.length - 1);
    expect(r.history).toHaveLength(11);
  });
  it("starts again after forgetting", () => expect(nextRevision({ level: 4, history: [] }, false, now).level).toBe(0));
});

describe("planner", () => {
  const t = (id: string, subject: string) => ({ id, name: id, subject, words: 500 });
  it("alternates subjects", () =>
    expect(interleave([t("a1", "a"), t("a2", "a"), t("b1", "b")]).map((x) => x.id)).toEqual(["a1", "b1", "a2"]));
  it("gives at least one topic on a short day, none on a rest day, and more at the weekend", () => {
    const topics = Array.from({ length: 40 }, (_, i) => t(`t${i}`, "s"));
    // 2026-01-02 is a Friday.
    const days = schedule(topics, [{ name: "old", date: "2025-12-01" }], { ...DEFAULT_PLAN, weekdayMinutes: 40, weekendMinutes: 300 }, "2026-01-02", 4);
    expect(days[0].topics).toHaveLength(1);
    expect(days[0].revisions).toEqual(["old"]);
    expect(days[1].topics.length).toBeGreaterThan(1);
    expect(schedule(topics, [], { ...DEFAULT_PLAN, weekdayMinutes: 0 }, "2026-01-05", 1)[0].topics).toEqual([]);
  });
});

describe("analytics", () => {
  const r = (difficulty: "easy" | "hard", result: "correct" | "wrong") =>
    ({ result, timeMs: 1000, q: { difficulty } }) as Response;
  it("groups by difficulty", () =>
    expect(byDifficulty([r("hard", "wrong"), r("easy", "correct")]).map((x) => [x.id, x.correct])).toEqual([["easy", 1], ["hard", 0]]));
  it("recommends the weakest topics first", () =>
    expect(toRevise([{ id: "a", correct: 1, wrong: 1, skipped: 0, timeMs: 0 }, { id: "b", correct: 0, wrong: 2, skipped: 0, timeMs: 0 },
      { id: "c", correct: 2, wrong: 0, skipped: 0, timeMs: 0 }]).map((x) => x.id)).toEqual(["b", "a"]));
});

describe("provenance rules", () => {
  const change = (patch: object) => {
    const c = loadContent();
    c.questions[0] = { ...c.questions[0], ...patch };
    return validate(c).join();
  };
  const pyq = { year: 2020, exam: "X", sourceUrl: "https://example.org/p.pdf" };
  it("wants a paper and number on an official PYQ", () =>
    expect(change({ label: "official-pyq", pool: "pyq", pyq })).toContain("paper and question number"));
  it("wants the original of an adapted question", () => expect(change({ label: "adapted-pyq" })).toContain("reference to its original"));
  it("will not call notes verified without a source", () => {
    const c = loadContent();
    c.notes[0] = { ...c.notes[0], status: "verified", sources: [] };
    expect(validate(c).join()).toContain("need a source");
  });
});
