import useTabbedRoute from "../hooks/useTabbedRoute";
import * as s from "./SwipeableTabContent.sc";

// What the open tab of your own profile shows; swiping it left or right goes to
// the next or previous tab, as on Read and Translate (and tuned like them).
// Parts that scroll sideways themselves, as the calendar, keep their swipes
// with data-tab-swipe-ignore. Not for someone else's profile: there a swipe
// right goes back.
//
// A component of its own, as the gesture needs its element from the start, and
// the profile first shows that it is loading.
export default function SwipeableTabContent({ tabPaths, children }) {
  const swipeRef = useTabbedRoute(tabPaths, {
    // as a tap on a tab: back leaves the profile
    replace: true,
    swipeOptions: { threshold: 90, deadzone: 12, lockRatio: 1.6, qualifyRatio: 2 },
  });
  return <s.SwipeArea ref={swipeRef}>{children}</s.SwipeArea>;
}
