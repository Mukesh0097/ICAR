export interface PlanSettings { weekdayMinutes: number; weekendMinutes: number; dailyQuestions: number; examDate: string; mockEveryDays: number }
/** Defaults suit study around a full-time job. */
export const DEFAULT_PLAN: PlanSettings = { weekdayMinutes: 90, weekendMinutes: 240, dailyQuestions: 30, examDate: "", mockEveryDays: 14 };

export interface PlanTopic { id: string; name: string; subject: string; words: number }
export interface PlanDay { date: string; minutes: number; topics: PlanTopic[]; revisions: string[]; mock: boolean }

/** Reading at study pace, then time for the topic's questions. */
export const minutesFor = (t: Pick<PlanTopic, "words">) => Math.round(t.words / 100) + 25;

/** Takes a turn from each subject, so no week is all one subject. */
export function interleave(topics: PlanTopic[]) {
  const queues = new Map<string, PlanTopic[]>();
  for (const t of topics) queues.set(t.subject, [...(queues.get(t.subject) ?? []), t]);
  const out: PlanTopic[] = [];
  for (let i = 0; out.length < topics.length; i++) for (const q of queues.values()) if (q[i]) out.push(q[i]);
  return out;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** `start` and due dates are calendar days written as YYYY-MM-DD. */
export function schedule(pending: PlanTopic[], due: { name: string; date: string }[], s: PlanSettings, start: string, days = 7): PlanDay[] {
  const queue = interleave(pending);
  const out: PlanDay[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const date = iso(d);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const minutes = weekend ? s.weekendMinutes : s.weekdayMinutes;
    const revisions = due.filter((r) => r.date === date || (i === 0 && r.date < date)).map((r) => r.name);
    // Mocks land on Sundays, at most one every `mockEveryDays`.
    const week = Math.floor(d.getTime() / (7 * 86_400_000));
    const mock = d.getUTCDay() === 0 && s.mockEveryDays > 0 && week % Math.max(1, Math.round(s.mockEveryDays / 7)) === 0;
    let left = minutes - revisions.length * 10 - s.dailyQuestions - (mock ? 120 : 0);
    const topics: PlanTopic[] = [];
    // Always one new topic on a study day, so a short day still moves forward.
    while (queue.length && minutes > 0 && (!topics.length || minutesFor(queue[0]) <= left)) {
      left -= minutesFor(queue[0]);
      topics.push(queue.shift()!);
    }
    out.push({ date, minutes, topics, revisions, mock });
  }
  return out;
}

export const daysUntil = (date: string, today: string) =>
  date ? Math.ceil((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) : null;

/** Today's date in India, as YYYY-MM-DD. */
export const todayInIndia = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
