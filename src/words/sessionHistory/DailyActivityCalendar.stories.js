import DailyActivityCalendar from "./DailyActivityCalendar";
import { dailyTotals, streakNote, withGoalDays } from "./weeklyActivity";
import { AVATAR_PALETTES } from "../../profile/avatarOptions";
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

// On a year whose goal records begin 25 Nov, as the real ones do: before,
// every active day is green, since whether it reached the goal is not known
export const RecordsFromNovember = {
  args: calendar(YEAR, 52, { months: true, cell: "1.1rem" }, "2026-11-25"),
};

// In the learner's own colour, their avatar's: one story per palette
const byId = Object.fromEntries(AVATAR_PALETTES.map((p) => [p.id, p.characterColor]));
const inColor = (id) => ({ args: calendar(YEAR, 26, { months: true, cell: "1.1rem", color: byId[id] }, "2026-11-25") });
export const Amber = inColor("amber");
export const Rose = inColor("rose");
export const Plum = inColor("plum");
export const Cobalt = inColor("cobalt");
export const Teal = inColor("teal");
export const Slate = inColor("slate");
