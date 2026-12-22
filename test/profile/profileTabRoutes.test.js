import { describe, expect, it } from "vitest";
import { PROFILE_TABS, defaultProfileTab, profileTabPath } from "../../src/profile/profileTabRoutes";

describe("defaultProfileTab", () => {
  it("opens your own profile on Overview", () => {
    expect(defaultProfileTab(true, false)).toBe(PROFILE_TABS.OVERVIEW);
  });
  it("opens it on Badges while new ones wait", () => {
    expect(defaultProfileTab(true, true)).toBe(PROFILE_TABS.BADGES);
  });
  it("opens a friend's on Overview, whatever waits on yours", () => {
    expect(defaultProfileTab(false, true)).toBe(PROFILE_TABS.OVERVIEW);
  });
});

describe("profileTabPath", () => {
  it("names every tab of your own profile", () => {
    expect(profileTabPath(undefined, PROFILE_TABS.OVERVIEW)).toBe("/profile/overview");
    expect(profileTabPath(undefined, PROFILE_TABS.BADGES)).toBe("/profile/badges");
  });
  it("puts someone else's under /user, Overview without a slug", () => {
    expect(profileTabPath("ana b", PROFILE_TABS.OVERVIEW)).toBe("/user/ana%20b");
    expect(profileTabPath("ana b", PROFILE_TABS.BADGES)).toBe("/user/ana%20b/badges");
    expect(profileTabPath("ana b", PROFILE_TABS.FRIENDS)).toBe("/user/ana%20b/friends");
  });
});
