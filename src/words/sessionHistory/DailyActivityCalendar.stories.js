import DailyActivityCalendar from "./DailyActivityCalendar";
import { MARKS } from "./DailyActivityCalendar.sc";
import { dailyTotals, streakNote, withGoalDays } from "./weeklyActivity";
import { NEW_LEARNER, REGULAR, STORY_NOW, YEAR, storyGoalDays } from "./activityStoryData";

export default {
  title: "Activity/DailyActivityCalendar",
  component: DailyActivityCalendar,
  decorators: [(Story) => <div style={{ maxWidth: "26rem" }}>{Story()}</div>],
};

function calendar(sessions, weeks, props = {}, knownFrom = null) {
  const goals = storyGoalDays(sessions, STORY_NOW, knownFrom);
  return {
    weeks: withGoalDays(dailyTotals(sessions, STORY_NOW, weeks), goals),
    today: STORY_NOW,
    streak: streakNote(goals),
    ...props,
  };
}

// As on History: twelve weeks, the days of the goal ringed
export const TwelveWeeks = { args: calendar(REGULAR, 12) };

export const NewLearner = { args: calendar(NEW_LEARNER, 12) };

// No goal days known (or /goal_days failed): no rings, no streak
export const WithoutGoalDays = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW },
};

// As on the profile: a year of fixed squares, scrolling sideways, opened at today
export const ScrollingYear = {
  args: calendar(YEAR, 52, { months: true, cell: "1.1rem" }),
};

// To compare, the two ways a goal day can show, on a year whose goal records
// begin 25 Nov (as the real ones do): a dot, or green only for goal days and
// grey for days short of it. Before the records, days stay green.
export const MarkDot = {
  args: calendar(YEAR, 52, { months: true, cell: "1.1rem" }, "2026-11-25"),
};

export const MarkColor = {
  args: calendar(YEAR, 52, { months: true, cell: "1.1rem", mark: MARKS.COLOR }, "2026-11-25"),
};
