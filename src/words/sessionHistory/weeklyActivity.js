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

function startOfDay(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

// The same weeks a day at a time: [week][Monday..Sunday] of
// { date, total, reading, exercise, browsing, audio (ms), future }, oldest
// week first, so the calendar's columns line up with the weekly bars. Days
// after today are there, marked future.
export function dailyTotals(sessions, now = new Date(), count = WEEKS_SHOWN) {
  const first = firstWeekStart(now, count);
  const today = startOfDay(now);
  const days = Array.from({ length: 7 * count }, (_, i) => {
    const date = new Date(first);
    date.setDate(first.getDate() + i); // setDate, not +24 h of ms: DST
    const day = { date, total: 0, future: date > today };
    ACTIVITY_KINDS.forEach(({ key }) => (day[key] = 0));
    return day;
  });
  const byDay = new Map(days.map((day) => [day.date.getTime(), day]));

  sessions.forEach(({ session_type, start_time, duration }) => {
    const day = byDay.get(startOfDay(new Date(start_time)).getTime());
    if (!day || !duration || !ACTIVITY_KINDS.some(({ key }) => key === session_type)) return;
    day[session_type] += duration;
    day.total += duration;
  });

  return Array.from({ length: count }, (_, week) => days.slice(7 * week, 7 * week + 7));
}

// How dark a day's square is: 0 for nothing, then up to 4 by minutes. Fixed
// steps, not relative to the busiest day, so a square means the same in
// every week and for every learner.
export const LEVEL_MINUTES = [10, 20, 40];

export function dayLevel(totalMs) {
  if (!totalMs) return 0;
  const minutes = totalMs / 60000;
  return 1 + LEVEL_MINUTES.filter((step) => minutes >= step).length;
}

// A local date as /goal_days writes it: YYYY-MM-DD
function localDateKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The weeks of dailyTotals with each day's `goal` from /goal_days: { minutes }
// when the day reached the goal (minutes null when only a streak tells, so
// the goal of that day is not known), null when it did not or nothing tells.
// `goalUnknown`: nobody knows whether the day reached the goal: it is from
// before the records (known_from) and not in a streak, or there are no goal
// days at all (null: not loaded, or failed).
export function withGoalDays(weeks, goalDays) {
  const reached = new Map((goalDays?.days || []).map((day) => [day.date, day.goal_minutes]));
  const knownFrom = goalDays?.known_from;
  return weeks.map((week) =>
    week.map((day) => {
      const key = localDateKey(day.date);
      const goal = reached.has(key) ? { minutes: reached.get(key) } : null;
      const goalUnknown = !goal && (!goalDays || (!!knownFrom && key < knownFrom));
      return { ...day, goal, goalUnknown };
    }),
  );
}

function daysWord(n) {
  return n === 1 ? "1 day" : `${n} days`;
}

// The note under the calendar about the longest streak, from /goal_days:
// null before there is one.
export function streakNote(goalDays) {
  const longest = goalDays?.max_streak || 0;
  if (!longest) return null;
  const current = goalDays.daily_streak || 0;
  if (current >= longest) return `Longest streak: ${daysWord(longest)}, the one you're on`;
  const end = goalDays.max_streak_end && new Date(`${goalDays.max_streak_end}T12:00`);
  const ended = end ? ` (to ${end.toLocaleDateString([], { day: "numeric", month: "short" })})` : "";
  const now = current ? ` · now ${daysWord(current)}` : "";
  return `Longest streak: ${daysWord(longest)}${ended}${now}`;
}

// Where the month names go above a calendar of `weeks` (as dailyTotals):
// [{ week (column index), name }] for each week holding a month's first day.
// A name too close to the right edge to fit is left out.
export function monthLabels(weeks, minColumns = 3) {
  const labels = [];
  weeks.forEach((week, index) => {
    const first = week.find((day) => day.date.getDate() === 1);
    if (!first || index > weeks.length - minColumns) return;
    labels.push({ week: index, name: first.date.toLocaleDateString([], { month: "short" }) });
  });
  return labels;
}

// The calendar's colour as a custom property for its Frame, which makes the
// shades from it (DailyActivityCalendar.sc); none keeps index.css's greens.
export function calendarShades(color) {
  return color ? { "--calendar-own": color } : {};
}
