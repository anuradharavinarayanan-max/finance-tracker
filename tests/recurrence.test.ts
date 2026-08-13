import { describe, expect, it } from "vitest";
import { advanceRecurrence, occurrenceKey } from "@/lib/recurrence";

describe("recurrence scheduling", () => {
  const start = new Date("2026-01-15T00:00:00.000Z");

  it("advances weekly, monthly, and yearly schedules", () => {
    expect(advanceRecurrence(start, "WEEKLY").toISOString()).toBe("2026-01-22T00:00:00.000Z");
    expect(advanceRecurrence(start, "MONTHLY").toISOString()).toBe("2026-02-15T00:00:00.000Z");
    expect(advanceRecurrence(start, "YEARLY").toISOString()).toBe("2027-01-15T00:00:00.000Z");
  });

  it("creates a stable unique key for each schedule occurrence", () => {
    expect(occurrenceKey("schedule-1", start)).toBe("schedule-1:2026-01-15T00:00:00.000Z");
    expect(occurrenceKey("schedule-1", start)).toBe(occurrenceKey("schedule-1", new Date(start)));
  });
});
