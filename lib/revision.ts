/** Days until a topic comes up again, by how many times it has been revised. */
export const INTERVALS = [1, 3, 7, 14, 30, 60];
const DAY = 86_400_000;

export function nextRevision(previous: { level: number; history: Date[] } | null, remembered: boolean, now = new Date()) {
  // Forgetting starts the ladder again; remembering climbs one step.
  const level = remembered ? Math.min((previous?.level ?? -1) + 1, INTERVALS.length - 1) : 0;
  return { level, lastAt: now, dueAt: new Date(now.getTime() + INTERVALS[level] * DAY), history: [...(previous?.history ?? []), now] };
}
