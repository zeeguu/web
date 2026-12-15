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
 * the day's regeneration is left (the API's can_regenerate). How the toast
 * looks, with and without the offer, is in its stories; here only what the
 * stories cannot show: what Regenerate asks for, and silence when nothing
 * changed.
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

// The pace the API offers: how long the learner gets to answer, and how often
// each answer is said
const paceSettings = {
  a0: false,
  answer_time: {
    value: "0",
    choices: [
      { value: "-1", label: "4–8 seconds", short: "4–8" },
      { value: "0", label: "5–10 seconds", short: "5–10" },
      { value: "1", label: "6–12 seconds", short: "6–12" },
    ],
  },
  repetition: {
    value: "0",
    choices: [
      { value: "0", label: "each answer said once", short: "once" },
      { value: "1", label: "each answer said twice", short: "twice" },
    ],
  },
};

// Daily lessons about "sleep", turned on
const subscription = { lesson_type: "topic", raw_suggestion: "sleep", enabled: true };

const doNothing = () => {};

function renderListenPage(today) {
  const store = {};
  vi.stubGlobal("localStorage", {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => (store[k] = String(v)),
    removeItem: (k) => delete store[k],
  });

  // A fake of the API calls the Listen page makes. Each answers at once by
  // calling its success callback (ok). generateDailyLesson does nothing; it
  // records its calls (vi.fn), so a test can check what it was asked for.
  const api = {
    getDailySubscription: (lang, ok) => ok(subscription),
    getTodaysLesson: (lang, ok) => ok(today),
    configureDailySubscription: (lang, type, suggestion, ok) => ok?.(),
    setDailySubscriptionEnabled: (lang, enabled, ok) => ok?.(),
    getAudioLessonSettings: (ok) => ok(paceSettings),
    getAudioLessonSituations: (lang, ok) => ok([]),
    getAudioLessonGenerationProgress: (ok) => ok(null),
    getUserPreferences: () => Promise.resolve({}),
    saveUserPreferences: (prefs, ok) => ok?.("OK"),
    checkDailyLessonFeasibility: (ok) => ok({ feasible: true }),
    getPastDailyLessons: (limit, offset, ok) => ok({ lessons: [], pagination: { total: 0 } }),
    getLessonDialogues: doNothing,
    logUserActivity: doNothing,
    updateLessonState: doNothing,
    generateDailyLesson: vi.fn(),
  };
  render(
    <MemoryRouter initialEntries={["/daily-audio"]}>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{
            userDetails: { learned_language: "da", da_cefr_level: 3 },
            setUserDetails: doNothing,
            userPreferences: { daily_goal_minutes: 10 },
            setUserPreferences: doNothing,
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
  it("regenerates today's lesson with the subject the daily lessons have now", async () => {
    const api = renderListenPage(lesson({ can_regenerate: true }));
    await changePace();
    await screen.findByText("Changes apply from tomorrow's lesson");
    fireEvent.click(screen.getByRole("button", { name: "Regenerate today's" }));
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    // With the subject the daily lessons have now
    expect(api.generateDailyLesson.mock.calls[0].slice(2)).toEqual(["sleep", "topic"]);
  });

  it("says nothing before anything changed", async () => {
    renderListenPage(lesson({ can_regenerate: true }));
    fireEvent.click((await screen.findByText("Pace")).closest("button"));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Pace" })).getByText("Close"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Pace" })).toBeNull());
    expect(screen.queryByText("Changes apply from tomorrow's lesson")).toBeNull();
  });
});
