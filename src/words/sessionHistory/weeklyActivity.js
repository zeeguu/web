// Time per week, split by kind of activity, from what /activity_time returns
// ([{ session_type, start_time, duration }], times in UTC). Weeks start on
// Monday in the viewer's own time zone, as "This week" in periodRange does.

import { ACTIVITY_KINDS } from "../../components/ActivityLegend";

export const WEEKS_SHOWN = 12;

export function startOfWeek(date) {
  const monday = new Date(date);
  const day = monday.getDay();
  monday.setDate(monday.getDate() - day + (day === 0 ? -6 : 1));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// The Monday `count` weeks back, this week included: where the chart starts.
export function firstWeekStart(now = new Date(), count = WEEKS_SHOWN) {
  const monday = startOfWeek(now);
  monday.setDate(monday.getDate() - 7 * (count - 1));
  return monday;
}

// [{ start, total, reading, exercise, browsing, audio }] in ms, oldest week
// first, the current week last; weeks without activity are there with zeros.
export function weeklyTotals(sessions, now = new Date(), count = WEEKS_SHOWN) {
  const first = firstWeekStart(now, count);
  const weeks = Array.from({ length: count }, (_, i) => {
    const start = new Date(first);
    start.setDate(first.getDate() + 7 * i); // setDate, not +7 days of ms: DST
    const week = { start, total: 0 };
    ACTIVITY_KINDS.forEach(({ key }) => (week[key] = 0));
    return week;
  });

  sessions.forEach(({ session_type, start_time, duration }) => {
    const index = weeks.findLastIndex((w) => w.start <= new Date(start_time));
    if (index < 0 || !(session_type in weeks[index]) || !duration) return;
    weeks[index][session_type] += duration;
    weeks[index].total += duration;
  });

  return weeks;
}

// The average over the weeks before this one: this week is not over yet.
// Weeks before the learner's first activity in the range don't pull it down.
export function averageOfPastWeeks(weeks) {
  const past = weeks.slice(0, -1);
  const firstActive = past.findIndex((w) => w.total > 0);
  if (firstActive < 0) return 0;
  const counted = past.slice(firstActive);
  return counted.reduce((sum, w) => sum + w.total, 0) / counted.length;
}
