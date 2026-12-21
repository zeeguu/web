import { describe, it, expect } from "vitest";
import {
  firstWeekStart,
  weeklyTotals,
  averageOfPastWeeks,
} from "../../../src/words/sessionHistory/weeklyActivity";

const now = new Date(2026, 9, 15, 14, 30); // Thu 15 Oct 2026, 14:30 local
const MIN = 60 * 1000;
const at = (y, m, d, h = 12) => new Date(y, m, d, h).toISOString();

describe("firstWeekStart", () => {
  it("is the Monday eleven weeks before this week's", () => {
    expect(firstWeekStart(now)).toEqual(new Date(2026, 6, 27)); // Mon 27 Jul
  });

  it("treats Sunday as the end of the week, not the start", () => {
    const sunday = new Date(2026, 9, 18, 20);
    expect(firstWeekStart(sunday, 1)).toEqual(new Date(2026, 9, 12));
  });
});

describe("weeklyTotals", () => {
  it("has every week, oldest first, empty ones with zeros", () => {
    const weeks = weeklyTotals([], now);
    expect(weeks).toHaveLength(12);
    expect(weeks[11].start).toEqual(new Date(2026, 9, 12));
    expect(weeks[0]).toMatchObject({ total: 0, reading: 0, exercise: 0, browsing: 0, audio: 0 });
  });

  it("adds each session to its week and kind", () => {
    const weeks = weeklyTotals(
      [
        { session_type: "reading", start_time: at(2026, 9, 12, 0), duration: 10 * MIN }, // Monday 00:00
        { session_type: "reading", start_time: at(2026, 9, 14), duration: 5 * MIN },
        { session_type: "audio", start_time: at(2026, 9, 11, 23), duration: 7 * MIN }, // Sunday before
      ],
      now,
    );
    expect(weeks[11]).toMatchObject({ reading: 15 * MIN, audio: 0, total: 15 * MIN });
    expect(weeks[10]).toMatchObject({ audio: 7 * MIN, total: 7 * MIN });
  });

  it("leaves out sessions before the first week and unknown kinds", () => {
    const weeks = weeklyTotals(
      [
        { session_type: "reading", start_time: at(2026, 6, 26), duration: MIN },
        { session_type: "video", start_time: at(2026, 9, 14), duration: MIN },
      ],
      now,
    );
    expect(weeks.reduce((sum, w) => sum + w.total, 0)).toBe(0);
  });
});

describe("averageOfPastWeeks", () => {
  const week = (total) => ({ total });

  it("leaves out this week, which isn't over", () => {
    expect(averageOfPastWeeks([week(60), week(120), week(5)])).toBe(90);
  });

  it("starts counting at the first active week", () => {
    expect(averageOfPastWeeks([week(0), week(0), week(60), week(0), week(999)])).toBe(30);
  });

  it("is zero with nothing before this week", () => {
    expect(averageOfPastWeeks([week(0), week(40)])).toBe(0);
  });
});
