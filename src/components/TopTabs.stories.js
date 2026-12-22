import TopTabs from "./TopTabs";

export default {
  title: "Tabs/TopTabs",
  component: TopTabs,
};

const tabsAndLinks = [
  { text: "In Learning", link: "/" },
  { text: "Learned", link: "/learned" },
];

// As on Words
export const Default = { args: { tabsAndLinks } };

// Closing off a page header, as on the teacher's class pages and the profile
export const Underlined = {
  args: { tabsAndLinks, isCompact: true, stickyOnScroll: false, underlined: true },
};

// Something new waits behind the second tab
export const WithDot = {
  args: {
    tabsAndLinks: [tabsAndLinks[0], { ...tabsAndLinks[1], hasDot: true }],
    isCompact: true,
    stickyOnScroll: false,
    underlined: true,
  },
};
