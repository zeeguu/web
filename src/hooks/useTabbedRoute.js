import { useHistory, useLocation } from "react-router-dom";
import useTabSwipe from "./useTabSwipe";

// Wires horizontal swipe gestures to navigation between tab routes.
// `swipeOptions` is forwarded to useTabSwipe to tune sensitivity per surface.
// `replace`: a swipe replaces the history entry instead of adding one.
export default function useTabbedRoute(tabPaths, { swipeOptions, replace = false } = {}) {
  const history = useHistory();
  const location = useLocation();
  const currentTabIndex = tabPaths.indexOf(location.pathname);

  const canSwipe = (direction) => {
    const next = currentTabIndex + direction;
    return currentTabIndex !== -1 && next >= 0 && next < tabPaths.length;
  };
  const onSwipe = (direction) => {
    if (!canSwipe(direction)) return;
    const path = tabPaths[currentTabIndex + direction];
    if (replace) history.replace(path);
    else history.push(path);
  };

  return useTabSwipe(onSwipe, canSwipe, swipeOptions);
}
