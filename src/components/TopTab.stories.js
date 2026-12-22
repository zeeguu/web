import { TopTab } from "./TopTab";
import { TopTabs } from "./TopTabs.sc";

// One tab of TopTabs, which gives it its look
export default {
  title: "Tabs/TopTab",
  component: TopTab,
  decorators: [
    (Story) => (
      <TopTabs>
        <Story />
      </TopTabs>
    ),
  ],
};

export const Active = { args: { text: "Learned", link: "/" } };

export const Inactive = { args: { text: "Learned", link: "/learned" } };

export const WithCount = { args: { ...Inactive.args, hasNotification: true, notificationText: "3" } };

export const WithDot = { args: { ...Inactive.args, hasDot: true } };
