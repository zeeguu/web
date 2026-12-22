import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation, useParams } from "react-router-dom";
import ProfileRouter from "../../src/profile/_ProfileRouter";
import { UserContext } from "../../src/contexts/UserContext";

vi.mock("../../src/profile/UserProfile", () => ({
  default: function UserProfile() {
    const { friendUsername = "me", profileTab = "-" } = useParams();
    return <div data-testid="shown">{`${useLocation().pathname} ${friendUsername} ${profileTab}`}</div>;
  },
}));

function shownAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <UserContext.Provider value={{ session: "s", userDetails: {} }}>
        <ProfileRouter />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return screen.getByTestId("shown").textContent;
}

describe("ProfileRouter", () => {
  it.each([
    ["/profile", "/profile me -"],
    ["/profile/overview", "/profile/overview me overview"],
    ["/user/anna", "/user/anna anna -"],
    ["/user/anna/badges", "/user/anna/badges anna badges"],
    // a username that is also a tab
    ["/user/overview", "/user/overview overview -"],
    ["/user/friends/badges", "/user/friends/badges friends badges"],
    // only you have a ranking
    ["/user/anna/leaderboards", "/user/anna anna -"],
    // old links
    ["/profile/anna", "/user/anna anna -"],
    ["/profile/anna/friends", "/user/anna/friends anna friends"],
    ["/profile/anna/leaderboards", "/user/anna anna -"],
    ["/user", "/profile me -"],
  ])("%s", (path, expected) => {
    expect(shownAt(path)).toBe(expected);
  });
});
