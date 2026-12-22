import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProfileActivity from "../../src/profile/ProfileActivity";
import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";

function show(getActivityTime, maxStreak = 0) {
  const api = {
    getActivityTime,
    getGoalDays: (from, to, onSuccess) => onSuccess({ days: [], daily_streak: 0, max_streak: maxStreak }),
  };
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ userDetails: {} }}>
        <APIContext.Provider value={api}>
          <ProfileActivity memberSince="2024-01-10T00:00:00.000Z" />
        </APIContext.Provider>
      </UserContext.Provider>
    </MemoryRouter>,
  );
}

function expectFooter() {
  expect(screen.getByText(/Member since/)).toBeTruthy();
  expect(screen.getByText(/See detailed history/)).toBeTruthy();
}

describe("ProfileActivity without a calendar to show", () => {
  it("says it is loading", () => {
    show(() => {});
    expect(screen.getByText(/Loading your activity/)).toBeTruthy();
    expectFooter();
  });
  it("says when it could not load", () => {
    show((from, to, onSuccess, onError) => onError());
    expect(screen.getByText(/Could not load your activity/)).toBeTruthy();
    expectFooter();
  });
  it("greets a newcomer", () => {
    show((from, to, onSuccess) => onSuccess([]));
    expect(screen.getByText(/Nothing here yet/)).toBeTruthy();
    expectFooter();
  });
  it("keeps the streak of someone back after a year", () => {
    show((from, to, onSuccess) => onSuccess([]), 40);
    expect(screen.getByText(/Nothing in the last year/)).toBeTruthy();
    expect(screen.getByText(/Longest streak: 40 days/)).toBeTruthy();
    expectFooter();
  });
});
