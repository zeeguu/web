import DailyActivityCalendar from "./DailyActivityCalendar";
import { LOOKS } from "./DailyActivityCalendar.sc";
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

// Each square split by kind, in the colours of the bars, fainter for a shorter day
export const SplitFaded = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW, look: LOOKS.FADED },
};

// Split by kind, full colour, the square smaller for a shorter day
export const SplitSized = {
  args: { weeks: dailyTotals(REGULAR, STORY_NOW), today: STORY_NOW, look: LOOKS.SIZED },
};
