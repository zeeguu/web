import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import { MemoryRouter } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TodayAudio from "../../src/dailyAudio/TodayAudio";

/**
 * Settings > Listening > Daily lessons opens the Listen page with the Daily
 * lessons dialog open (route state openDailySettings).
 */
function renderListenPage(state, { configureFails = false } = {}) {
  const api = {
    configureDailySubscription: vi.fn((lang, type, suggestion, ok, fail) => (configureFails ? fail(new Error("500")) : ok?.())),
    setDailySubscriptionEnabled: vi.fn((lang, enabled, ok) => ok?.()),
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

  it("keeps daily lessons off after a new topic is saved: off is sent once the topic is", async () => {
    const api = renderListenPage({ openDailySettings: true });
    await screen.findByRole("dialog", { name: "Daily lesson settings" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    expect(api.configureDailySubscription).toHaveBeenCalled();
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", false, expect.any(Function), expect.any(Function)),
    );
  });

  it("says so when the topic could not be saved", async () => {
    const error = vi.spyOn(toast, "error").mockImplementation(() => {});
    const api = renderListenPage({ openDailySettings: true }, { configureFails: true });
    await screen.findByRole("dialog", { name: "Daily lesson settings" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(api.setDailySubscriptionEnabled).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
