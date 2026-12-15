import { vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TodayAudio from "../../src/dailyAudio/TodayAudio";

// The Listen page (TodayAudio), rendered against a fake API, for the tests
// that need the whole page.

// Today's lesson as the API sends it, with fields to override
export const todaysLesson = (fields) => ({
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

const doNothing = () => {};

// lesson: what the API answers for today; by default no lesson, daily lessons off
// subscription: the daily lessons' settings; by default "football", off
// level: the learner's CEFR level, 0 for A0
// preferences: the learner's saved preferences, as the API and the context
//   have them (with daily_goal_minutes, else they count as not loaded yet)
// pastLessons: how many past lessons there are
// configureFails: saving the daily lessons' settings fails
export function renderListenPage({
  lesson = { subscription_status: "off" },
  subscription = { lesson_type: "topic", raw_suggestion: "football", enabled: false },
  level = 3,
  preferences = { daily_goal_minutes: 10 },
  pastLessons = 0,
  configureFails = false,
} = {}) {
  // Each call answers at once by calling its success callback (ok). The ones
  // a test checks record their calls (vi.fn).
  const api = {
    getDailySubscription: (lang, ok) => ok(subscription),
    getTodaysLesson: (lang, ok) => ok(lesson),
    getAudioLessonSettings: (ok) => ok(paceSettings),
    getAudioLessonSituations: (lang, ok) => ok([]),
    getAudioLessonGenerationProgress: (ok) => ok(null),
    checkDailyLessonFeasibility: (ok) => ok({ feasible: true }),
    getPastDailyLessons: (limit, offset, ok) => ok({ lessons: [], pagination: { total: pastLessons } }),
    getLessonDialogues: doNothing,
    logUserActivity: doNothing,
    updateLessonState: doNothing,

    configureDailySubscription: vi.fn((lang, type, suggestion, ok, fail) =>
      configureFails ? fail(new Error("500")) : ok?.(),
    ),
    setDailySubscriptionEnabled: vi.fn((lang, enabled, ok) => ok?.()),
    getUserPreferences: vi.fn(() => Promise.resolve(preferences)),
    saveUserPreferences: vi.fn((prefs, ok) => ok?.("OK")),
    generateDailyLesson: vi.fn(),
  };

  render(
    <MemoryRouter initialEntries={["/daily-audio"]}>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{
            userDetails: { learned_language: "da", da_cefr_level: level },
            setUserDetails: doNothing,
            userPreferences: preferences,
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
