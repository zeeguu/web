// Your own profile is /profile, someone else's /user/ana: apart, so that no
// username can be mistaken for one of your tabs.
//
// Each tab is a route of its own, so that opening a friend's profile from the
// Friends tab and coming back lands you on Friends again, instead of resetting
// to Overview. Someone else's Overview carries no slug: it is /user/ana. Your
// own tabs all carry one, as bare /profile opens on one of two
// (defaultProfileTab) and goes on to that one's path.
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
const USER_PROFILE_TABS = [PROFILE_TABS.OVERVIEW, PROFILE_TABS.BADGES, PROFILE_TABS.FRIENDS];

// path-to-regexp alternatives, e.g. ":profileTab(overview|badges)"
const tabParam = (tabs) => `:profileTab(${tabs.join("|")})`;

export const OWN_PROFILE_TAB_PATH = `/profile/${tabParam(OWN_PROFILE_TABS)}`;
export const USER_PROFILE_TAB_PATH = `/user/:friendUsername/${tabParam(USER_PROFILE_TABS)}`;

export function userProfilePath(username) {
  return `/user/${encodeURIComponent(username)}`;
}

export function profileTabPath(friendUsername, tab) {
  if (!friendUsername) return `/profile/${tab}`;
  const profilePath = userProfilePath(friendUsername);
  return tab === PROFILE_TABS.OVERVIEW ? profilePath : `${profilePath}/${tab}`;
}
