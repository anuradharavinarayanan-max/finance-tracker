export const recurrenceFrequencies = ["WEEKLY", "MONTHLY", "YEARLY"] as const;
export type RecurrenceFrequency = (typeof recurrenceFrequencies)[number];

export function advanceRecurrence(date: Date, frequency: RecurrenceFrequency) {
  const next = new Date(date);
  if (frequency === "WEEKLY") next.setUTCDate(next.getUTCDate() + 7);
  if (frequency === "MONTHLY") next.setUTCMonth(next.getUTCMonth() + 1);
  if (frequency === "YEARLY") next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next;
}

export function occurrenceKey(scheduleId: string, runAt: Date) {
  return `${scheduleId}:${runAt.toISOString()}`;
}
