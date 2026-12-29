import { describe, expect, it } from "vitest";
import { loadContent, validate } from "@/lib/content";

describe("content rules", () => {
  it("accepts the shipped content", () => expect(validate(loadContent())).toEqual([]));
  it("rejects a mock question reused in a topic test or bank", () => {
    const c = loadContent();
    const mock = c.questions.find((q) => q.pool === "mock")!;
    c.questions.push({ ...mock, id: "copy", pool: "bank" });
    expect(validate(c).join()).toContain("same question");
  });
  it("rejects a PYQ without a source", () => {
    const c = loadContent();
    c.questions[0] = { ...c.questions[0], label: "official-pyq", pool: "pyq" };
    expect(validate(c).join()).toContain("needs its year");
  });
});
