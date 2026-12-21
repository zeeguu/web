import WeeklyActivityChart from "./WeeklyActivityChart";
import { weeklyTotals } from "./weeklyActivity";

const MIN = 60 * 1000;
const now = new Date(2026, 11, 17, 18); // a Thursday

// A session of `minutes` of `kind`, `weeksAgo` weeks back, on a Tuesday
function session(kind, weeksAgo, minutes) {
  const start = new Date(now);
  start.setDate(start.getDate() - 7 * weeksAgo - 2);
  return { session_type: kind, start_time: start.toISOString(), duration: minutes * MIN };
}

const regular = [
  [0, 35, 20, 10, 0],
  [1, 60, 30, 15, 12],
  [2, 45, 25, 5, 12],
  [3, 20, 10, 5, 0],
  [4, 0, 0, 0, 0],
  [5, 80, 40, 20, 24],
  [6, 70, 35, 10, 12],
  [7, 50, 20, 10, 0],
  [8, 30, 15, 5, 12],
  [9, 25, 10, 10, 0],
  [10, 40, 15, 5, 0],
  [11, 35, 10, 5, 0],
].flatMap(([weeksAgo, reading, exercise, browsing, audio]) => [
  session("reading", weeksAgo, reading),
  session("exercise", weeksAgo, exercise),
  session("browsing", weeksAgo, browsing),
  session("audio", weeksAgo, audio),
]);

export default {
  title: "Activity/WeeklyActivityChart",
  component: WeeklyActivityChart,
};

export const TwelveWeeks = {
  args: { weeks: weeklyTotals(regular, now) },
};

// Started three weeks ago: the average counts from the first active week
export const NewLearner = {
  args: {
    weeks: weeklyTotals(
      [session("reading", 2, 15), session("exercise", 1, 25), session("reading", 0, 10)],
      now,
    ),
  },
};

// Nothing this week yet: the bar is a stub, "This week" says 0 min
export const QuietWeek = {
  args: { weeks: weeklyTotals(regular.filter((s) => new Date(s.start_time) < new Date(2026, 11, 14)), now) },
};
