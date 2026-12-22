import ProfileActivity from "./ProfileActivity";
import { APIContext } from "../contexts/APIContext";
import { YEAR, storyGoalDays } from "../words/sessionHistory/activityStoryData";

// The real component, its two calls answered with a made-up year. The year
// ends on the story's own date, so the last days of the calendar (today) may
// be empty.
function fakeApi({ sessions, goalDays, fails }) {
  return {
    getActivityTime: (from, to, onSuccess, onError) => (fails ? onError() : onSuccess(sessions)),
    getGoalDays: (from, to, onSuccess) => onSuccess(goalDays || storyGoalDays(sessions || [])),
  };
}

export default {
  title: "Profile/ProfileActivity",
  component: ProfileActivity,
  decorators: [
    (Story, { parameters }) => (
      <APIContext.Provider value={fakeApi(parameters)}>
        <div style={{ maxWidth: "50rem" }}>
          <Story />
        </div>
      </APIContext.Provider>
    ),
  ],
};

// A made-up year, scrolled to its end; narrower, less of it shows at once
export const AYear = { args: { memberSince: "2024-01-10T00:00:00.000Z" }, parameters: { sessions: YEAR } };

// Nothing yet: an empty year
export const NoActivity = { args: { memberSince: "2026-12-20T00:00:00.000Z" }, parameters: { sessions: [] } };

// Back after more than a year: the streak from before still shows
export const Returning = {
  args: AYear.args,
  parameters: {
    sessions: [],
    goalDays: { days: [], known_from: null, daily_streak: 0, max_streak: 40, max_streak_end: "2025-06-01" },
  },
};

export const CouldNotLoad = { args: AYear.args, parameters: { fails: true } };
