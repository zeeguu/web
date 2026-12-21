import DailyActivityCalendar from "./DailyActivityCalendar";
import { LOOKS } from "./DailyActivityCalendar.sc";
import { dailyTotals, streakNote, withGoalDays } from "./weeklyActivity";
import { NEW_LEARNER, REGULAR, STORY_NOW } from "./activityStoryData";

export default {
  title: "Activity/DailyActivityCalendar",
  component: DailyActivityCalendar,
  decorators: [(Story) => <div style={{ maxWidth: "26rem" }}>{Story()}</div>],
};

export const TwelveWeeks = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW },
};

export const NewLearner = {
  args: { weeks: dailyTotals(NEW_LEARNER, STORY_NOW), today: STORY_NOW },
};

// Each square split by kind, in the colours of the bars, fainter for a shorter day
export const SplitFaded = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW, look: LOOKS.FADED },
};

// Split by kind, full colour, the square smaller for a shorter day
export const SplitSized = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW, look: LOOKS.SIZED },
};

// Made-up goal days: from 5 Nov on (as if the records began then) each day
// with 15 minutes reached a 15-minute goal; before, only the longest streak
// is known, so its days have no goal of their own.
function storyGoalDays(weeks) {
  const days = weeks.flat();
  const recordsFrom = new Date(2026, 10, 5);
  const key = (date) => date.toLocaleDateString("sv-SE"); // YYYY-MM-DD, local
  const recorded = days
    .filter((day) => !day.future && day.date >= recordsFrom && day.total >= 15 * 60 * 1000)
    .map((day) => ({ date: key(day.date), goal_minutes: 15 }));
  const longest = days.slice(14, 23).map((day) => ({ date: key(day.date), goal_minutes: null }));
  return { days: [...longest, ...recorded], daily_streak: 2, max_streak: 9 };
}

const REGULAR_WEEKS = dailyTotals(REGULAR, STORY_NOW);
const REGULAR_GOALS = storyGoalDays(REGULAR_WEEKS);

// What History shows: split, faded, the days of the goal ringed, the longest streak under it
export const WithGoalDays = {
  args: {
    weeks: withGoalDays(REGULAR_WEEKS, REGULAR_GOALS),
    today: STORY_NOW,
    look: LOOKS.FADED,
    streak: streakNote({ ...REGULAR_GOALS, max_streak_end: "2026-10-15" }),
  },
};
