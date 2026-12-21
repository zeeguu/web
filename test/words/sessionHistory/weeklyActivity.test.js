import { describe, it, expect } from "vitest";
import {
  firstWeekStart,
  weeklyTotals,
  averageOfPastWeeks,
  dailyTotals,
  dayLevel,
  withGoalDays,
  streakNote,
  monthLabels,
  calendarShades,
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

describe("dailyTotals", () => {
  it("is twelve weeks of Monday to Sunday, after today marked future", () => {
    const weeks = dailyTotals([], now);
    expect(weeks).toHaveLength(12);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[0][0].date).toEqual(new Date(2026, 6, 27));
    const thisWeek = weeks[11];
    expect(thisWeek.map((d) => d.future)).toEqual([false, false, false, false, true, true, true]);
  });

  it("adds sessions to the local day they started on", () => {
    const weeks = dailyTotals(
      [
        { session_type: "reading", start_time: at(2026, 9, 14, 0), duration: 5 * MIN },
        { session_type: "audio", start_time: at(2026, 9, 14, 23), duration: 7 * MIN },
        { session_type: "reading", start_time: at(2026, 9, 13, 23), duration: 1 * MIN },
        { session_type: "reading", start_time: at(2026, 6, 26), duration: MIN }, // before
      ],
      now,
    );
    expect(weeks[11][2]).toMatchObject({ total: 12 * MIN, reading: 5 * MIN, audio: 7 * MIN }); // Wednesday
    expect(weeks[11][1].total).toBe(MIN);
    expect(weeks.flat().reduce((sum, d) => sum + d.total, 0)).toBe(13 * MIN);
  });
});

describe("dayLevel", () => {
  it("steps up at 10, 20 and 40 minutes", () => {
    expect([0, 1, 9.9, 10, 19, 20, 39, 40, 300].map((m) => dayLevel(m * MIN))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe("withGoalDays", () => {
  const weeks = dailyTotals([], now, 1); // Mon 12 .. Sun 18 Oct

  it("marks the days the goal was reached, with that day's goal", () => {
    const marked = withGoalDays(weeks, {
      days: [
        { date: "2026-10-13", goal_minutes: 10 },
        { date: "2026-10-14", goal_minutes: null },
      ],
    });
    expect(marked[0].map((day) => day.goal)).toEqual([
      null,
      { minutes: 10 },
      { minutes: null },
      null,
      null,
      null,
      null,
    ]);
  });

  it("marks the days before the records as unknown, unless a streak tells", () => {
    const marked = withGoalDays(weeks, {
      days: [{ date: "2026-10-12", goal_minutes: null }],
      known_from: "2026-10-14",
    });
    expect(marked[0].map((day) => day.goalUnknown)).toEqual([false, true, false, false, false, false, false]);
  });

  it("knows nothing about the goal without goal days", () => {
    const marked = withGoalDays(weeks, null)[0];
    expect(marked.every((day) => day.goal === null && day.goalUnknown)).toBe(true);
  });

  it("knows the goal was missed every day when none reached it", () => {
    const marked = withGoalDays(weeks, { days: [], known_from: "2026-10-01" })[0];
    expect(marked.every((day) => day.goal === null && !day.goalUnknown)).toBe(true);
  });
});

describe("streakNote", () => {
  it("says nothing before a first streak", () => {
    expect(streakNote({ max_streak: 0, daily_streak: 0 })).toBeNull();
    expect(streakNote(null)).toBeNull();
  });

  it("gives the longest streak, when it ended and the current one", () => {
    const note = streakNote({ max_streak: 23, max_streak_end: "2026-03-04", daily_streak: 4 });
    expect(note).toMatch(/^Longest streak: 23 days \(to .*4.*\) · now 4 days$/);
  });

  it("leaves out a current streak that is broken", () => {
    expect(streakNote({ max_streak: 2, max_streak_end: null, daily_streak: 0 })).toBe(
      "Longest streak: 2 days",
    );
  });

  it("says so when the current streak is the longest", () => {
    expect(streakNote({ max_streak: 1, daily_streak: 1 })).toBe(
      "Longest streak: 1 day, the one you're on",
    );
  });
});

describe("monthLabels", () => {
  it("names each month over the week its first day falls in", () => {
    const weeks = dailyTotals([], now, 12); // Mon 27 Jul .. Sun 18 Oct
    const labels = monthLabels(weeks);
    expect(labels.map(({ week }) => week)).toEqual([0, 5, 9]); // 1 Aug, 1 Sep, 1 Oct
    expect(labels[1].name).toBe(new Date(2026, 8, 1).toLocaleDateString([], { month: "short" }));
  });

  it("leaves out a month whose name would not fit at the right edge", () => {
    const weeks = dailyTotals([], now, 12);
    expect(monthLabels(weeks, 4).map(({ week }) => week)).toEqual([0, 5]);
  });
});

describe("calendarShades", () => {
  it("hands the colour to the calendar", () => {
    expect(calendarShades("#2563EB")).toEqual({ "--calendar-own": "#2563EB" });
  });

  it("keeps the greens without a colour", () => {
    expect(calendarShades(undefined)).toEqual({});
  });
});
