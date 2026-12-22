import { ProfileTabs } from "./ProfileTabs";

export default {
  title: "Tabs/ProfileTabs",
  component: ProfileTabs,
};

const OWN = ["Overview", "Badges", "Friends", "Ranking"].map((label) => ({
  key: label,
  label,
  link: `/profile/${label.toLowerCase()}`,
}));

export const YourOwn = { args: { tabs: OWN, activeTab: "Overview" } };

// New badges and a friend request waiting
export const WithNews = {
  args: { tabs: OWN.map((tab) => ({ ...tab, hasNews: ["Badges", "Friends"].includes(tab.key) })), activeTab: "Overview" },
};

export const AFriends = { args: { tabs: OWN.slice(0, 3), activeTab: "Badges" } };
