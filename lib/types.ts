import type { Paper } from "@/config/exam";

export type Label = "official-pyq" | "memory-pyq" | "predicted" | "practice";
export type Difficulty = "easy" | "medium" | "hard";
export type Pool = "bank" | "topic-test" | "subject-test" | "mock" | "pyq";
export type ProgressStatus = "not-started" | "studying" | "completed";
export type TestKind = "topic" | "subject" | "pyq" | "mock" | "mistakes";

export const LABELS: Record<Label, string> = {
  "official-pyq": "Official PYQ",
  "memory-pyq": "Memory-based PYQ",
  predicted: "Predicted",
  practice: "Practice",
};

export interface QuestionSnapshot {
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  label: Label;
  pyq?: { year: number; exam: string; sourceUrl: string } | null;
  check: { status: "verified" | "doubtful"; note?: string };
}

export interface Response {
  questionId: string;
  topicId: string;
  subjectId: string;
  section: string;
  q: QuestionSnapshot;
  selected: number | null;
  marked: boolean;
  visited: boolean;
  timeMs: number;
  result?: "correct" | "wrong" | "skipped" | null;
}

export interface Rules { marks: number; negative: number; durationSec: number }

export interface Breakdown { id: string; correct: number; wrong: number; skipped: number; timeMs: number }

export interface Result {
  score: number; maxScore: number; correct: number; wrong: number; skipped: number;
  lostToNegative: number; bySubject: Breakdown[]; byTopic: Breakdown[];
}

export interface Attempt {
  _id: string;
  testId: string;
  title: string;
  kind: TestKind;
  paper: Paper;
  status: "in-progress" | "submitted";
  startedAt: Date;
  deadlineAt: Date;
  submittedAt?: Date | null;
  submitReason?: "user" | "timeout" | null;
  rules: Rules;
  responses: Response[];
  result?: Result | null;
  version: number;
}
