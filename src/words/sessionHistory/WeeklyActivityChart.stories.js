import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import { dailyTotals, streakNote, weeklyTotals, withGoalDays } from "./weeklyActivity";
import { NEW_LEARNER, REGULAR, STORY_NOW, YEAR, storyGoalDays } from "./activityStoryData";

export default {
  title: "Activity/WeeklyActivityChart",
  component: WeeklyActivityChart,
};

// As at the top of History: the day calendar, then the weeks
function withCalendar(sessions) {
  const goals = storyGoalDays(sessions);
  return {
    weeks: weeklyTotals(sessions, STORY_NOW),
    children: (
      <DailyActivityCalendar
        weeks={withGoalDays(dailyTotals(sessions, STORY_NOW), goals)}
        today={STORY_NOW}
        streak={streakNote(goals)}
      />
    ),
  };
}

export const TwelveWeeks = { args: withCalendar(REGULAR) };

// The average counts from the first active week, not from twelve weeks back
export const NewLearner = { args: withCalendar(NEW_LEARNER) };

// The weekly bars on their own
export const BarsOnly = { args: { weeks: weeklyTotals(REGULAR, STORY_NOW) } };

// As on History: a year, the calendar and the bars in one scroller, opened at this week
export const ScrollingYear = {
  args: {
    weeks: weeklyTotals(YEAR, STORY_NOW, 52),
    cell: "1.1rem",
    children: (bars) => {
      const goals = storyGoalDays(YEAR, STORY_NOW, "2026-11-25");
      return (
        <DailyActivityCalendar
          weeks={withGoalDays(dailyTotals(YEAR, STORY_NOW, 52), goals)}
          today={STORY_NOW}
          months
          cell="1.1rem"
          below={bars}
          streak={streakNote(goals)}
          color="#2563EB"
        />
      );
    },
  },
};
