import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TodayAudio from "../../src/dailyAudio/TodayAudio";

/**
 * Settings > Listening > Daily lessons opens the Listen page with the Daily
 * lessons dialog open (route state openDailySettings).
 */
function renderListenPage(state) {
  const api = {
    getDailySubscription: vi.fn((lang, ok) => ok({ lesson_type: "topic", raw_suggestion: "football", enabled: false })),
    getTodaysLesson: vi.fn((lang, ok) => ok({ subscription_status: "off" })),
    getAudioLessonGenerationProgress: vi.fn((ok) => ok(null)),
    getUserPreferences: vi.fn(() => Promise.resolve({})),
    checkDailyLessonFeasibility: vi.fn((ok) => ok({ feasible: true })),
  };
  render(
    <MemoryRouter initialEntries={[{ pathname: "/daily-audio", state }]}>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{ userDetails: { learned_language: "da", da_cefr_level: 3 }, setUserDetails: vi.fn() }}
        >
          <TodayAudio />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return api;
}

describe("The Listen page", () => {
  it("opens the Daily lessons dialog when Settings asks for it", async () => {
    renderListenPage({ openDailySettings: true });
    expect(await screen.findByRole("dialog", { name: "Daily lesson settings" })).toBeTruthy();
  });

  it("does not open it otherwise", async () => {
    renderListenPage(undefined);
    await screen.findByText("Daily lessons are off");
    expect(screen.queryByRole("dialog", { name: "Daily lesson settings" })).toBeNull();
  });
});
