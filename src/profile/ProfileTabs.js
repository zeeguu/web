import TopTabs from "../components/TopTabs";
import * as s from "./ProfileTabs.sc";

// The tab row at the top of a profile. It sits above everything that differs
// between the tabs: a switch scrolls the page to the top (AppLayout), so with
// anything tall above the row, the row and the content jump.
//
// `tabs`: [{ key, label, link, hasNews }]. Every tab is a page of its own (see
// profileTabRoutes), so the tabs are links: they survive a reload and can be
// opened in a new tab. They replace the history entry instead of adding one,
// so back leaves the profile rather than stepping through the tabs.
export function ProfileTabs({ tabs, activeTab }) {
  return (
    <s.ProfileTabRow>
      <TopTabs
        isCompact
        underlined
        stickyOnScroll={false}
        tabsAndLinks={tabs.map(({ key, label, link, hasNews }) => ({
          text: label,
          link,
          replace: true,
          // bare /profile opens a tab too, so the URL alone can't say which
          isActive: () => key === activeTab,
          hasDot: hasNews && key !== activeTab,
        }))}
      />
    </s.ProfileTabRow>
  );
}
