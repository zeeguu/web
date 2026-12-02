import { fn, userEvent, within } from "storybook/test";
import { UserContext } from "../contexts/UserContext";
import DailyLessonSettingsDialog from "./DailyLessonSettingsDialog";

// A fake API answering the few calls the dialog makes.
const api = {
  checkDailyLessonFeasibility: (ok) => ok({ feasible: true }),
  getUserPreferences: () =>
    Promise.resolve({
      audio_lesson_character: "man",
      audio_lesson_words: "3",
      audio_lesson_word_priority: "struggling",
    }),
  // As the API sends them: most recent first
  getAudioLessonSituations: (language, ok) =>
    ok([
      { raw_suggestion: "Talking with elderly neighbour lady", lesson_type: "situation", lessons: 4 },
      { raw_suggestion: "at the doctor's", lesson_type: "situation", lessons: 2 },
      { raw_suggestion: "football", lesson_type: "topic", lessons: 3 },
      { raw_suggestion: "a job interview", lesson_type: "situation", lessons: 1 },
    ]),
  hideAudioLessonSituation: () => {},
  unhideAudioLessonSituation: () => {},
  saveUserPreferences: (prefs, ok) => ok("OK"),
  getDailySubscription: (lang, ok) => ok({ lesson_type: "three_words_lesson", enabled: true }),
  setDailySubscriptionEnabled: (lang, enabled, ok) => ok(),
};

export default {
  title: "Audio lessons/DailyLessonSettingsDialog",
  component: DailyLessonSettingsDialog,
  args: {
    api,
    initialType: "situation",
    initialSuggestion: "Talking with elderly neighbour lady",
    alreadySubscribed: true,
    onSubmit: fn(),
    onDismiss: fn(),
    // What the API suggested after the latest situation lesson
    suggestedSituations: ["borrowing a ladder from the neighbour", "at the pharmacy"],
  },
  decorators: [
    (Story) => (
      <UserContext.Provider value={{ userDetails: { learned_language: "da", da_cefr_level: "B1" } }}>
        <Story />
      </UserContext.Provider>
    ),
  ],
};

// Nothing changed yet: the button just closes
export const Unchanged = {};

// A change to save: the button becomes the orange "Save settings"
export const Changed = {
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement.ownerDocument.body);
    await userEvent.click(await screen.findByRole("radio", { name: /at the pharmacy/i }));
  },
};

// Vocabulary: how many words, and which come first
export const Vocabulary = {
  args: { initialType: "three_words_lesson", initialSuggestion: "" },
};

// A different word count to save: the button becomes "Save settings"
export const VocabularyChanged = {
  args: Vocabulary.args,
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement.ownerDocument.body);
    await userEvent.click(await screen.findByRole("radio", { name: "5" }));
  },
};

// At A0: situations from a list, and who the learner speaks as
export const A0 = {
  args: { initialType: "situation", initialSuggestion: "ordering at a café" },
  decorators: [
    (Story) => (
      <UserContext.Provider value={{ userDetails: { learned_language: "da", da_cefr_level: 0 } }}>
        <Story />
      </UserContext.Provider>
    ),
  ],
};
