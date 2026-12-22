import ProfileActivity from "./ProfileActivity";
import { ProfileTabs } from "./ProfileTabs";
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

// A made-up year, scrolled to its end; narrower, less of it shows at once
export const AYear = { args: { memberSince: "2024-01-10T00:00:00.000Z" }, parameters: { sessions: YEAR } };

// Nothing yet: an empty year
export const NoActivity = { args: { memberSince: "2026-12-20T00:00:00.000Z" }, parameters: { sessions: [] } };

// As on your own profile: the first of four tabs
export const InItsTab = {
  parameters: { sessions: YEAR },
  render: () => (
    <ProfileTabs
      tabs={["Activity", "Badges", "Friends", "Leaderboards"].map((label) => ({
        key: label,
        label,
        link: "/profile",
      }))}
      activeTab="Activity"
    >
      <ProfileActivity memberSince="2024-01-10T00:00:00.000Z" />
    </ProfileTabs>
  ),
};
