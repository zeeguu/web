import PaceLink from "./PaceLink";

// As the API labels the steps (GET audio_lesson_settings)
const settings = (a0) => ({
  a0,
  answer_time: { value: "0", choices: [{ value: "0", label: "5–10 seconds" }] },
  repetition: {
    value: "0",
    choices: [{ value: "0", label: a0 ? "each new word comes back 5 times" : "each answer said twice" }],
  },
});

const api = (a0) => ({ getAudioLessonSettings: (ok) => ok(settings(a0)) });

export default {
  title: "Audio lessons/PaceLink",
  component: PaceLink,
};

// Above A0: time to answer and how often the answer is said
export const AboveA0 = { args: { api: api(false) } };

// At A0: the time to answer only
export const A0 = { args: { api: api(true) } };

// Before the settings load, or with an API without them
export const WithoutSettings = { args: { api: { getAudioLessonSettings: () => {} } } };
