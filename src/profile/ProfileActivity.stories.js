import ProfileActivity from "./ProfileActivity";
import { APIContext } from "../contexts/APIContext";
import { YEAR, storyGoalDays } from "../words/sessionHistory/activityStoryData";

// The real component, its two calls answered with a made-up year. The year
// ends on the story's own date, so the last days of the calendar (today) may
// be empty.
function fakeApi(sessions) {
  return {
    getActivityTime: (from, to, onSuccess) => onSuccess(sessions),
    getGoalDays: (from, to, onSuccess) => onSuccess(storyGoalDays(sessions)),
  };
}

export default {
  title: "Profile/ProfileActivity",
  component: ProfileActivity,
  decorators: [
    (Story, { parameters }) => (
      <APIContext.Provider value={fakeApi(parameters.sessions)}>
        <div style={{ maxWidth: "50rem" }}>
          <Story />
        </div>
      </APIContext.Provider>
    ),
  ],
};

// A year on a wide screen; narrower than 768px (the Viewport toolbar), half a year
export const AYear = { parameters: { sessions: YEAR } };

// Nothing yet: no card at all
export const NoActivity = { parameters: { sessions: [] } };
