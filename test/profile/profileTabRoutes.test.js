import { describe, expect, it } from "vitest";
import { PROFILE_TABS, defaultProfileTab, profileTabPath } from "../../src/profile/profileTabRoutes";

describe("defaultProfileTab", () => {
  it("opens your own profile on Activity", () => {
    expect(defaultProfileTab(true, false)).toBe(PROFILE_TABS.ACTIVITY);
  });
  it("opens it on Badges while new ones wait", () => {
    expect(defaultProfileTab(true, true)).toBe(PROFILE_TABS.BADGES);
  });
  it("opens a friend's on Badges", () => {
    expect(defaultProfileTab(false, false)).toBe(PROFILE_TABS.BADGES);
  });
});

describe("profileTabPath", () => {
  it("names every tab of your own profile", () => {
    expect(profileTabPath(undefined, PROFILE_TABS.ACTIVITY)).toBe("/profile/activity");
    expect(profileTabPath(undefined, PROFILE_TABS.BADGES)).toBe("/profile/badges");
  });
  it("leaves a friend's Badges at the bare profile", () => {
    expect(profileTabPath("ana b", PROFILE_TABS.BADGES)).toBe("/profile/ana%20b");
    expect(profileTabPath("ana b", PROFILE_TABS.FRIENDS)).toBe("/profile/ana%20b/friends");
  });
});
