import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TodayAudio from "../../src/dailyAudio/TodayAudio";

/**
 * After the learner changes a setting of their daily lesson, the Listen page
 * says when the change applies, and offers to make today's lesson again while
 * the day's regeneration is left (the API's can_regenerate).
 */
const lesson = (fields) => ({
  lesson_id: 7,
  title: "Why we sleep",
  lesson_type: "topic",
  canonical_suggestion: "sleep",
  audio_url: "",
  words: [],
  subscription_status: "active",
  ...fields,
});

function renderListenPage(today) {
  const store = {};
  vi.stubGlobal("localStorage", {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => (store[k] = String(v)),
    removeItem: (k) => delete store[k],
  });
  const api = {
    getDailySubscription: vi.fn((lang, ok) => ok({ lesson_type: "topic", raw_suggestion: "sleep", enabled: true })),
    getTodaysLesson: vi.fn((lang, ok) => ok(today)),
    configureDailySubscription: vi.fn((lang, type, suggestion, ok) => ok?.()),
    setDailySubscriptionEnabled: vi.fn((lang, enabled, ok) => ok?.()),
    getAudioLessonSettings: vi.fn((ok) =>
      ok({
        a0: false,
        answer_time: { value: "0", choices: ["4–8", "5–10", "6–12"].map((x, i) => ({ value: String(i - 1), label: `${x} seconds`, short: x })) },
        repetition: { value: "0", choices: ["once", "twice"].map((t, i) => ({ value: String(i), label: `each answer said ${t}`, short: t })) },
      }),
    ),
    getAudioLessonSituations: vi.fn((lang, ok) => ok([])),
    getLessonDialogues: vi.fn(),
    logUserActivity: vi.fn(),
    updateLessonState: vi.fn(),
    getAudioLessonGenerationProgress: vi.fn((ok) => ok(null)),
    getUserPreferences: vi.fn(() => Promise.resolve({})),
    saveUserPreferences: vi.fn((prefs, ok) => ok?.("OK")),
    generateDailyLesson: vi.fn(),
    checkDailyLessonFeasibility: vi.fn((ok) => ok({ feasible: true })),
    getPastDailyLessons: vi.fn((limit, offset, ok) => ok({ lessons: [], pagination: { total: 0 } })),
  };
  render(
    <MemoryRouter initialEntries={["/daily-audio"]}>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{
            userDetails: { learned_language: "da", da_cefr_level: 3 },
            setUserDetails: vi.fn(),
            userPreferences: { daily_goal_minutes: 10 },
            setUserPreferences: vi.fn(),
          }}
        >
          <TodayAudio />
          <ToastContainer />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return api;
}

// Change the pace in its dialog, then close it
async function changePace() {
  fireEvent.click((await screen.findByText("Pace")).closest("button"));
  const dialog = await screen.findByRole("dialog", { name: "Pace" });
  fireEvent.click(within(dialog).getByRole("radio", { name: "6–12" }));
  fireEvent.click(within(dialog).getByText("Close"));
}

afterEach(() => {
  toast.dismiss();
  vi.unstubAllGlobals();
});

describe("After a settings change, the Listen page", () => {
  it("offers to regenerate today's lesson while the day's regeneration is left", async () => {
    const api = renderListenPage(lesson({ can_regenerate: true }));
    await changePace();
    await screen.findByText("Changes apply from tomorrow's lesson");
    fireEvent.click(screen.getByRole("button", { name: "Regenerate today's" }));
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    // With the subject the daily lessons have now
    expect(api.generateDailyLesson.mock.calls[0].slice(2)).toEqual(["sleep", "topic"]);
  });

  it("only says the change applies from tomorrow once the regeneration is used", async () => {
    renderListenPage(lesson({ can_regenerate: false }));
    await changePace();
    await screen.findByText("Changes apply from tomorrow's lesson");
    expect(screen.queryByRole("button", { name: "Regenerate today's" })).toBeNull();
  });

  it("with no lesson made today, says the change applies now", async () => {
    renderListenPage({ subscription_status: "active", lesson: null });
    await changePace();
    await screen.findByText("Applied to today's lesson.");
  });

  it("does the same after a new topic is saved", async () => {
    const api = renderListenPage(lesson({ can_regenerate: true }));
    fireEvent.click((await screen.findByText("Type")).closest("button"));
    await screen.findByRole("dialog", { name: "Lesson type" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    await screen.findByText("Changes apply from tomorrow's lesson");
    expect(api.configureDailySubscription).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Regenerate today's" })).toBeTruthy();
  });

  it("says nothing before anything changed", async () => {
    renderListenPage(lesson({ can_regenerate: true }));
    fireEvent.click((await screen.findByText("Pace")).closest("button"));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Pace" })).getByText("Close"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Pace" })).toBeNull());
    expect(screen.queryByText("Changes apply from tomorrow's lesson")).toBeNull();
  });
});
