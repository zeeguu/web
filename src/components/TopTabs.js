import * as s from "./TopTabs.sc";
import { TopTab } from "./TopTab";
import useScrollDirection from "../hooks/useScrollDirection";
import { useIsOffline } from "../contexts/ConnectivityContext";

// Renders a title and the corresponding tabs links
//
// stickyOnScroll: the row sticks to the top and slides away while scrolling
// down (the learner's feed and Words). Off where the tabs sit under a page
// header (teacher pages): sliding up, the row covered the header's back arrow.
//
// underlined: grey labels, the active one dark with a line under it, and no
// `|` between them. For tabs that close off a page header (the teacher's class
// and student pages), where the bold-vs-regular pair read as two links.
export default function TopTabs({
  title,
  tabsAndLinks,
  hasBackground = false,
  isCompact = false,
  stickyOnScroll = true,
  underlined = false,
}) {
  const scrollDirection = useScrollDirection();
  const isOffline = useIsOffline();

  // None of the top-tab destinations are usable without a connection, so hide
  // the whole tab bar while offline. Centralizing it here means every page that
  // uses TopTabs gets the behavior consistently, with no per-router plumbing.
  if (isOffline) return null;

  // Handle both object and array formats
  let tabsArray;
  if (Array.isArray(tabsAndLinks)) {
    tabsArray = tabsAndLinks;
  } else {
    tabsArray = Object.entries(tabsAndLinks).map(([text, link]) => ({ text, link }));
  }

  return (
    <s.TopTabsWrapper className={stickyOnScroll ? (scrollDirection === "down" ? "header--hidden" : "") : "in-flow"}>
      <s.TopTabs>
        <div
          className={`all__tabs${hasBackground ? " all__tabs--with-bg" : ""}${isCompact ? " all__tabs--compact" : ""}${
            underlined ? " all__tabs--underlined" : ""
          }`}
        >
          {tabsArray.map((tab, index) => (
            <div key={tab.link} style={{ display: "flex", alignItems: "center", gap: "0.8em" }}>
              <TopTab
                text={tab.text}
                link={tab.link}
                action={tab.action}
                isActive={tab.isActive}
                onClick={tab.onClick}
                replace={tab.replace}
                hasDot={tab.hasDot}
              />
              {/* Separators only make sense between text labels — never around
                  icon tabs (whose `text` is a JSX element, not a string). */}
              {!hasBackground && !underlined && typeof tab.text === "string" && index < tabsArray.length - 1 && (
                <span className="tab-separator">|</span>
              )}
            </div>
          ))}
        </div>
      </s.TopTabs>
    </s.TopTabsWrapper>
  );
}
