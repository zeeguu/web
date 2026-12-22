// Each profile tab is a route of its own, so that opening a friend's profile
// from the Friends tab and coming back lands you on Friends again, instead of
// resetting to Badges. A friend's default tab carries no slug: /profile/ana
// is Badges. Your own tabs all carry one, as bare /profile opens on one of two
// (defaultProfileTab), and a tab's link must say which it is.
//
// The slugs are reserved words in the /profile/:friendUsername space: they are
// matched before the username route, so a user called "friends" would not be
// reachable at /profile/friends.
export const PROFILE_TABS = {
  BADGES: "badges",
  FRIENDS: "friends",
  LEADERBOARDS: "leaderboards",
  ACTIVITY: "activity",
};

// Your own profile opens on Activity, or on Badges while new ones wait to be
// seen (the menu's count led you here for them); a friend's on Badges.
export function defaultProfileTab(isOwnProfile, hasNewBadges) {
  return isOwnProfile && !hasNewBadges ? PROFILE_TABS.ACTIVITY : PROFILE_TABS.BADGES;
}

const OWN_PROFILE_TABS = [PROFILE_TABS.BADGES, PROFILE_TABS.FRIENDS, PROFILE_TABS.LEADERBOARDS, PROFILE_TABS.ACTIVITY];
const FRIEND_PROFILE_TABS = [PROFILE_TABS.BADGES, PROFILE_TABS.FRIENDS];

// path-to-regexp alternatives, e.g. ":profileTab(badges|friends)"
const tabParam = (tabs) => `:profileTab(${tabs.join("|")})`;

export const OWN_PROFILE_TAB_PATH = `/profile/${tabParam(OWN_PROFILE_TABS)}`;
export const FRIEND_PROFILE_TAB_PATH = `/profile/:friendUsername/${tabParam(FRIEND_PROFILE_TABS)}`;

export function profileTabPath(friendUsername, tab) {
  if (!friendUsername) return `/profile/${tab}`;
  const profilePath = `/profile/${encodeURIComponent(friendUsername)}`;
  return tab === PROFILE_TABS.BADGES ? profilePath : `${profilePath}/${tab}`;
}
