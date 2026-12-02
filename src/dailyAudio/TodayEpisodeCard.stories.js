import { fn, userEvent, within } from "storybook/test";
import { UserContext } from "../contexts/UserContext";
import TodayEpisodeCard from "./TodayEpisodeCard";

// A fake API answering the few calls the lesson screen makes on its own
const api = {
  logUserActivity: () => {},
  getLessonDialogues: () => {},
  updateLessonState: () => {},
  deleteTodaysLesson: () => {},
  getAudioLessonSettings: (ok) =>
    ok({
      a0: false,
      answer_time: { value: "0", choices: [{ value: "0", label: "5–10 seconds" }] },
      repetition: { value: "0", choices: [{ value: "0", label: "each answer said twice" }] },
    }),
};

const listeningSession = { start: () => {}, pause: () => {}, end: () => {}, update: () => {} };

const lesson = {
  lesson_id: 1,
  title: "Professor Berg Asks About Borrowing Lab Equipment",
  lesson_type: "topic",
  canonical_suggestion: "talking to professor colleague",
  audio_url: "",
  duration_seconds: 370,
  has_dialogue: true,
  words: [],
};

export default {
  title: "Audio lessons/TodayEpisodeCard",
  component: TodayEpisodeCard,
  args: {
    api,
    lessonData: lesson,
    setLessonData: fn(),
    userDetails: { learned_language: "da" },
    setUserDetails: fn(),
    listeningSession,
    currentPlaybackTime: 0,
    setCurrentPlaybackTime: fn(),
    onChangeTopic: fn(),
    nextLesson: { type: "situation", subject: "Talking with elderly neighbour lady" },
  },
};

// A new lesson, not started
export const New = {};

// Finished: the Next lesson row says when the next one comes
export const Finished = {
  args: {
    lessonData: { ...lesson, is_completed: true, listened_count: 1, next_lesson_date: null },
  },
};

// Not finished, and new lessons wait until it is listened to
export const Waiting = {
  args: { lessonData: { ...lesson, paused: true, pause_position_seconds: 40 } },
};

// The ⋯ menu open: the rare actions, Report and Delete
export const MoreActions = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "More" }));
  },
};

// The learner's Vocabulary settings, shown under "Daily lessons"
const withVocabularySettings = (Story) => (
  <UserContext.Provider value={{ userPreferences: { audio_lesson_words: "3", audio_lesson_word_priority: "struggling" } }}>
    <Story />
  </UserContext.Provider>
);

// A Vocabulary lesson: its words, each with its translation, are the title
export const Vocabulary = {
  decorators: [withVocabularySettings],
  args: {
    lessonData: {
      ...lesson,
      title: "har været der (has been there), alligevel (anyway), i hvert fald (at least)",
      lesson_type: "three_words_lesson",
      canonical_suggestion: null,
      words: [
        { from: "har været der", to: "has been there" },
        { from: "alligevel", to: "anyway" },
        { from: "i hvert fald", to: "at least" },
      ],
    },
    nextLesson: { type: "three_words_lesson", subject: "" },
  },
};

// Finished, with the settings card's orange border, and the words the next
// lesson would teach (api: next_lesson_words)
export const VocabularyFinished = {
  decorators: [withVocabularySettings],
  args: {
    ...Vocabulary.args,
    lessonData: {
      ...Vocabulary.args.lessonData,
      is_completed: true,
      listened_count: 1,
      next_lesson_date: null,
      next_lesson_words: [
        { origin: "at savne", translation: "to miss" },
        { origin: "hyggelig", translation: "cosy" },
        { origin: "i øvrigt", translation: "by the way" },
      ],
    },
  },
};

// No daily lessons row: the card holds only the settings link
export const WithoutNextLesson = { args: { nextLesson: null } };

// Daily lessons off: the row says so
export const VocabularyOff = {
  decorators: [withVocabularySettings],
  args: { ...Vocabulary.args, lessonData: { ...Vocabulary.args.lessonData, subscription_status: "off" } },
};
