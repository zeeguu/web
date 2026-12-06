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

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default {
  title: "Audio lessons/LessonSettings",
  component: LessonSettings,
  args: {
    type: "situation",
    subject: "Talking to a nine year old about their school day",
    api,
    onChangeType: fn(),
    schedule: { on: true, onChange: fn((enabled, done) => done()) },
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

// Today's lesson is finished: the card stands out and says when the next comes
export const Finished = { args: { done: true, nextDate: tomorrow() } };

export const DailyOff = { args: { schedule: { on: false, onChange: fn() } } };

// No schedule given: no Schedule row
export const NoSchedule = { args: { schedule: null } };
