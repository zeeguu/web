import { fn } from "storybook/test";
import { APIContext } from "../../../contexts/APIContext";
import { UserContext } from "../../../contexts/UserContext";
import AudioLessons from "./AudioLessons";

// As the API labels the steps above A0 (GET audio_lesson_settings)
const settings = {
  a0: false,
  answer_time: {
    value: "0",
    choices: ["3–6", "4–8", "5–10", "6–12", "7–14"].map((s, i) => ({ value: String(i - 2), label: `${s} seconds` })),
  },
  repetition: {
    value: "0",
    choices: ["once", "twice", "three times"].map((t, i) => ({ value: String(i - 1), label: `each answer said ${t}` })),
  },
};

const api = {
  getAudioLessonSettings: (ok) => ok(settings),
  saveUserPreferences: (prefs, ok) => ok("OK"),
};

const withContexts = (level) => (Story) => (
  <APIContext.Provider value={api}>
    <UserContext.Provider
      value={{
        userDetails: { learned_language: "da", da_cefr_level: level },
        userPreferences: { daily_goal_minutes: "10", audio_lesson_minutes: "10" },
        setUserPreferences: fn(),
      }}
    >
      <Story />
    </UserContext.Provider>
  </APIContext.Provider>
);

export default {
  title: "Settings/Pace",
  component: AudioLessons,
  parameters: { layout: "fullscreen" },
};

// Above A0: time to answer and repetition
export const AboveA0 = { decorators: [withContexts(3)] };

// At A0 the length too
export const A0 = { decorators: [withContexts(0)] };
