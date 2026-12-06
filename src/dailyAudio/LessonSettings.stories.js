import { fn } from "storybook/test";
import { UserContext } from "../contexts/UserContext";
import LessonSettings from "./LessonSettings";

// As the API labels the steps (GET audio_lesson_settings)
const api = {
  getAudioLessonSettings: (ok) =>
    ok({
      a0: false,
      answer_time: {
        value: "0",
        choices: ["3–6", "4–8", "5–10", "6–12", "7–14"].map((x, i) => ({ value: String(i - 2), label: `${x} seconds` })),
      },
      repetition: {
        value: "0",
        choices: ["once", "twice", "three times"].map((t, i) => ({ value: String(i - 1), label: `each answer said ${t}` })),
      },
    }),
};

export default {
  title: "Audio lessons/LessonSettings",
  component: LessonSettings,
  args: {
    type: "situation",
    subject: "Talking to a nine year old about their school day",
    api,
    onChangeType: fn(),
  },
  decorators: [
    (Story) => (
      <UserContext.Provider
        value={{ userPreferences: { audio_lesson_words: "3", audio_lesson_word_priority: "struggling" } }}
      >
        <div style={{ maxWidth: 600, padding: 16 }}>
          <Story />
        </div>
      </UserContext.Provider>
    ),
  ],
};

export const Situation = {};

export const Vocabulary = {
  args: { type: "three_words_lesson", subject: "" },
};

export const LongTopic = {
  args: { type: "topic", subject: "asking a colleague whether I can borrow the lab equipment over the weekend" },
};

// Today's lesson is finished: the card stands out
export const Finished = { args: { done: true } };
