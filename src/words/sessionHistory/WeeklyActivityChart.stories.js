import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import { LOOKS } from "./DailyActivityCalendar.sc";
import { dailyTotals, weeklyTotals } from "./weeklyActivity";
import { NEW_LEARNER, REGULAR, STORY_NOW } from "./activityStoryData";

export default {
  title: "Activity/WeeklyActivityChart",
  component: WeeklyActivityChart,
};

// As at the top of History: the day calendar, then the weeks
function withCalendar(sessions, look = LOOKS.INK) {
  return {
    weeks: weeklyTotals(sessions, STORY_NOW),
    children: <DailyActivityCalendar weeks={dailyTotals(sessions, STORY_NOW)} today={STORY_NOW} look={look} />,
  };
}

export const TwelveWeeks = { args: withCalendar(REGULAR) };

// The calendar's squares split by kind, as the bars are: fainter for a
// shorter day, or smaller
export const TwelveWeeksFaded = { args: withCalendar(REGULAR, LOOKS.FADED) };
export const TwelveWeeksSized = { args: withCalendar(REGULAR, LOOKS.SIZED) };

// The average counts from the first active week, not from twelve weeks back
export const NewLearner = { args: withCalendar(NEW_LEARNER) };

// The weekly bars on their own
export const BarsOnly = { args: { weeks: weeklyTotals(REGULAR, STORY_NOW) } };
