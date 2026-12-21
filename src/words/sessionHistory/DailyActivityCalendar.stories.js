import DailyActivityCalendar from "./DailyActivityCalendar";
import { dailyTotals } from "./weeklyActivity";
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

// Each square split by kind, in the colours of the bars
export const SplitByActivity = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW, split: true },
};
