import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import PastLessons from "../../src/dailyAudio/PastLessons";

// Past Lessons is its own page; its back arrow returns to the Listen page.
function renderPastLessons(initialEntries, initialIndex) {
  const api = {
    getPastDailyLessons: vi.fn((limit, offset, ok) => ok({ lessons: [], pagination: { total: 0, has_more: false } })),
  };
  let history;
  render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
      <APIContext.Provider value={api}>
        <UserContext.Provider value={{ userDetails: { learned_language: "da" } }}>
          <PastLessons />
          <Route render={(props) => ((history = props.history), null)} />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return () => history;
}

describe("The Past Lessons back arrow", () => {
  it("goes back in history when opened from the Listen page's link", async () => {
    const history = renderPastLessons(
      ["/daily-audio", { pathname: "/daily-audio/past-lessons", state: { fromListen: true } }],
      1,
    );
    fireEvent.click(await screen.findByText("Listen"));
    expect(history().location.pathname).toBe("/daily-audio");
    // Went back rather than adding an entry: Past Lessons is now ahead, not behind
    expect(history().index).toBe(0);
  });

  it("goes to the Listen page when opened directly", async () => {
    const history = renderPastLessons(["/daily-audio/past-lessons"], 0);
    fireEvent.click(await screen.findByText("Listen"));
    expect(history().location.pathname).toBe("/daily-audio");
  });
});
