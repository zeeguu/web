// Each profile tab is a route of its own, so that opening a friend's profile
// from the Friends tab and coming back lands you on Friends again, instead of
// resetting to Overview. A friend's default tab carries no slug: /profile/ana
// is Overview. Your own tabs all carry one, as bare /profile opens on one of two
// (defaultProfileTab), and a tab's link must say which it is.
//
// The slugs are reserved words in the /profile/:friendUsername space: they are
// matched before the username route, so a user called "friends" would not be
// reachable at /profile/friends.
export const PROFILE_TABS = {
  OVERVIEW: "overview",
  BADGES: "badges",
  FRIENDS: "friends",
  LEADERBOARDS: "leaderboards",
};

// A profile opens on Overview; your own on Badges while new ones wait to be
// seen (the menu's count led you here for them).
export function defaultProfileTab(isOwnProfile, hasNewBadges) {
  return isOwnProfile && hasNewBadges ? PROFILE_TABS.BADGES : PROFILE_TABS.OVERVIEW;
}

const OWN_PROFILE_TABS = [PROFILE_TABS.OVERVIEW, PROFILE_TABS.BADGES, PROFILE_TABS.FRIENDS, PROFILE_TABS.LEADERBOARDS];
const FRIEND_PROFILE_TABS = [PROFILE_TABS.OVERVIEW, PROFILE_TABS.BADGES, PROFILE_TABS.FRIENDS];

// path-to-regexp alternatives, e.g. ":profileTab(overview|badges)"
const tabParam = (tabs) => `:profileTab(${tabs.join("|")})`;

export const OWN_PROFILE_TAB_PATH = `/profile/${tabParam(OWN_PROFILE_TABS)}`;
export const FRIEND_PROFILE_TAB_PATH = `/profile/:friendUsername/${tabParam(FRIEND_PROFILE_TABS)}`;

export function profileTabPath(friendUsername, tab) {
  if (!friendUsername) return `/profile/${tab}`;
  const profilePath = `/profile/${encodeURIComponent(friendUsername)}`;
  return tab === PROFILE_TABS.OVERVIEW ? profilePath : `${profilePath}/${tab}`;
}
