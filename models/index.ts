import mongoose, { Schema, type Model } from "mongoose";
import type { Attempt, ContentStatus, Difficulty, Label, Pool, ProgressStatus, Pyq, Source, TestKind } from "../lib/types";
import type { Paper } from "../config/exam";

export interface TopicDoc {
  _id: string; paper: Paper; subject: { id: string; name: string }; unit: { id: string; name: string };
  name: string; order: number; origin: "official" | "breakdown";
  explanation: string; revisionNote: string; probableTypes: { type: string; example: string; why: string }[];
  status?: ContentStatus; sources?: Source[];
  retired: boolean;
}
export interface QuestionDoc {
  _id: string; topicId: string; pool: Pool; label: Label; difficulty: Difficulty; stem: string; options: string[];
  answer: number; explanation: string; pyq?: Pyq | null;
  check: { status: "verified" | "doubtful"; note?: string }; retired: boolean;
}
export interface TestDoc {
  _id: string; kind: TestKind; paper: Paper; title: string; order: number; sample: boolean;
  topicId?: string | null; sections: { name: string; questionIds: string[] }[]; retired: boolean;
}
export interface ProgressDoc { _id: string; status: ProgressStatus; updatedAt: Date }
export interface MistakeDoc {
  _id: string; topicId: string; timesWrong: number; lastWrongAt: Date; correctStreak: number; resolved: boolean;
}

const str = { type: String, required: true };
const model = <T>(name: string, schema: Schema) =>
  (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema as Schema<T>);

export const Topic = model<TopicDoc>("Topic", new Schema({
  _id: str, paper: str, subject: { id: String, name: String }, unit: { id: String, name: String },
  name: str, order: Number, origin: str, explanation: String, revisionNote: String,
  probableTypes: [{ _id: false, type: { type: String }, example: String, why: String }],
  status: String,
  sources: [{ _id: false, title: String, publisher: String, year: Number, locator: String, url: String, supports: String }],
  retired: { type: Boolean, default: false },
}, { versionKey: false }));

const question = new Schema({
  _id: str, topicId: str, pool: str, label: str, difficulty: str, stem: str, options: [String],
  answer: { type: Number, required: true }, explanation: String,
  pyq: { type: { year: Number, exam: String, sourceUrl: String, paper: String, number: String, answerKeyUrl: String }, default: null },
  check: { status: String, note: String }, retired: { type: Boolean, default: false },
}, { versionKey: false });
question.index({ topicId: 1, pool: 1, difficulty: 1 });
export const Question = model<QuestionDoc>("Question", question);

export const Test = model<TestDoc>("Test", new Schema({
  _id: str, kind: str, paper: str, title: str, order: Number, sample: Boolean, topicId: String,
  sections: [{ _id: false, name: String, questionIds: [String] }], retired: { type: Boolean, default: false },
}, { versionKey: false }));

export const TopicProgress = model<ProgressDoc>("TopicProgress", new Schema(
  { _id: str, status: str, updatedAt: Date }, { versionKey: false }));

const attempt = new Schema({
  _id: str, testId: str, title: str, kind: str, paper: str, status: str,
  startedAt: Date, deadlineAt: Date, submittedAt: Date, submitReason: String,
  rules: { marks: Number, negative: Number, durationSec: Number },
  responses: [{
    _id: false, questionId: String, topicId: String, subjectId: String, section: String,
    q: { type: Schema.Types.Mixed }, selected: { type: Number, default: null }, marked: Boolean, visited: Boolean,
    timeMs: Number, result: String,
  }],
  result: { type: Schema.Types.Mixed, default: null },
  version: { type: Number, default: 0 },
}, { versionKey: false, minimize: false });
attempt.index({ status: 1, startedAt: -1 });
attempt.index({ kind: 1, submittedAt: -1 });
// One unfinished attempt per test, so every device resumes the same one.
attempt.index({ testId: 1 }, { unique: true, partialFilterExpression: { status: "in-progress" } });
export const AttemptModel = model<Attempt>("Attempt", attempt);

const mistake = new Schema({
  _id: str, topicId: str, timesWrong: Number, lastWrongAt: Date, correctStreak: Number, resolved: Boolean,
}, { versionKey: false });
mistake.index({ resolved: 1, topicId: 1 });
export const Mistake = model<MistakeDoc>("Mistake", mistake);

export interface BookmarkDoc { _id: string; kind: "topic" | "question"; refId: string; createdAt: Date }
export interface RevisionDoc { _id: string; level: number; lastAt: Date; dueAt: Date; history: Date[] }
export interface PlanDoc { _id: string; weekdayMinutes: number; weekendMinutes: number; dailyQuestions: number; examDate: string; mockEveryDays: number }

export const Bookmark = model<BookmarkDoc>("Bookmark", new Schema(
  { _id: str, kind: str, refId: str, createdAt: Date }, { versionKey: false }));
export const Revision = model<RevisionDoc>("Revision", new Schema(
  { _id: str, level: Number, lastAt: Date, dueAt: Date, history: [Date] }, { versionKey: false }));
export const Plan = model<PlanDoc>("Plan", new Schema(
  { _id: str, weekdayMinutes: Number, weekendMinutes: Number, dailyQuestions: Number, examDate: String, mockEveryDays: Number },
  { versionKey: false }));
