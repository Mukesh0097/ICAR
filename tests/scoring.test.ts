import { describe, expect, it } from "vitest";
import { exam, rulesFor } from "@/config/exam";
import { isExpired, score } from "@/lib/scoring";
import type { Response } from "@/lib/types";

const r = (selected: number | null, answer = 0, topicId = "t1", subjectId = "s1", timeMs = 1000): Response => ({
  questionId: Math.random().toString(), topicId, subjectId, section: "x", selected, marked: false, visited: true, timeMs,
  q: { stem: "", options: ["a", "b", "c", "d"], answer, explanation: "", label: "practice", check: { status: "verified" } },
});
const many = (n: number, selected: number | null) => Array.from({ length: n }, () => r(selected));

describe("score", () => {
  it("applies Prelims marking", () => {
    const { result } = score([...many(60, 0), ...many(20, 1), ...many(20, null)], rulesFor("prelims", 100));
    expect(result).toMatchObject({ correct: 60, wrong: 20, skipped: 20, score: 55, maxScore: 100, lostToNegative: 5 });
  });
  it("applies Mains marking", () => {
    const { result } = score([...many(60, 0), ...many(20, 1), ...many(20, null)], rulesFor("mains", 100));
    expect(result).toMatchObject({ score: 160, maxScore: 300, lostToNegative: 20 });
  });
  it("can go below zero", () => {
    expect(score(many(3, 2), rulesFor("prelims", 3)).result.score).toBe(-0.75);
  });
  it("treats option 0 as an answer, not as skipped", () => {
    expect(score([r(0, 0)], rulesFor("prelims", 1)).result.correct).toBe(1);
  });
  it("splits by subject and topic with time", () => {
    const { result } = score([r(0, 0, "t1", "s1", 100), r(1, 0, "t2", "s1", 200)], rulesFor("prelims", 2));
    expect(result.bySubject).toEqual([{ id: "s1", correct: 1, wrong: 1, skipped: 0, timeMs: 300 }]);
    expect(result.byTopic).toHaveLength(2);
  });
});

describe("timing", () => {
  it("matches the real paper", () => {
    expect(rulesFor("prelims", exam.prelims.questions).durationSec).toBe(3600);
    expect(rulesFor("mains", exam.mains.questions).durationSec).toBe(7200);
    expect(rulesFor("mains", 10).durationSec).toBe(720);
  });
  it("expires only after the grace period", () => {
    const d = new Date(1_000_000);
    expect(isExpired(d, new Date(1_004_000))).toBe(false);
    expect(isExpired(d, new Date(1_006_000))).toBe(true);
  });
});

describe("summarise", () => {
  it("adds attempts together and lists weak topics", async () => {
    const { summarise } = await import("@/lib/stats");
    const rules = rulesFor("prelims", 2);
    const a = score([r(1), r(1)], rules), b = score([r(0), r(null)], rules);
    const s = summarise([{ result: a.result }, { result: b.result }]);
    expect(s.lostToNegative).toBe(0.5);
    expect(s.weak.map((w) => w.id)).toEqual(["t1"]);
  });
});
