import DailyActivityCalendar from "./DailyActivityCalendar";
import { dailyTotals, streakNote, withGoalDays } from "./weeklyActivity";
import { NEW_LEARNER, REGULAR, STORY_NOW, YEAR, storyGoalDays } from "./activityStoryData";

export default {
  title: "Activity/DailyActivityCalendar",
  component: DailyActivityCalendar,
  decorators: [(Story) => <div style={{ maxWidth: "26rem" }}>{Story()}</div>],
};

function calendar(sessions, weeks, props = {}) {
  const goals = storyGoalDays(sessions);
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

// As on the profile: a year, with the months above
export const Year = {
  args: calendar(YEAR, 52, { months: true }),
  decorators: [(Story) => <div style={{ maxWidth: "46rem" }}>{Story()}</div>],
};

// As on the profile on a phone: half a year
export const HalfYear = {
  args: calendar(YEAR, 26, { months: true }),
  decorators: [(Story) => <div style={{ maxWidth: "21rem" }}>{Story()}</div>],
};
