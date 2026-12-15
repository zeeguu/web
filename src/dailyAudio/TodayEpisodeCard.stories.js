import { fn, userEvent, within } from "storybook/test";
import { Link } from "react-router-dom";
import { SubtleTextButton } from "./LessonView.sc";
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
  subscription_status: "active",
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
    onTurnOnDaily: fn(),
    nextLesson: { type: "situation", subject: "Talking with elderly neighbour lady" },
  },
};

// A new lesson, not started
export const New = {};

// Finished: the bar shows the end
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

// Finished
export const VocabularyFinished = {
  decorators: [withVocabularySettings],
  args: { ...Vocabulary.args, lessonData: { ...Vocabulary.args.lessonData, is_completed: true, listened_count: 1 } },
};

// No next lesson given: no card
export const WithoutNextLesson = { args: { nextLesson: null } };

// Daily lessons off: "Lesson settings", what Generate now will make
export const VocabularyOff = {
  decorators: [withVocabularySettings],
  args: { ...Vocabulary.args, lessonData: { ...Vocabulary.args.lessonData, subscription_status: "off" } },
};

// The quiet link at the page's bottom: Previous days
// (TodayAudio passes it as `bottom`; the Listen page has no tabs)
export const WithPastLessonsLink = {
  args: {
    bottom: (
      <SubtleTextButton as={Link} to="/daily-audio/past-lessons">
        Previous days
      </SubtleTextButton>
    ),
  },
};

// Proposed colours, for comparing with WithPastLessonsLink (today's). The
// Listen page's colours by role (index.css), set as a designer would: orange
// kept for what you act on (Play, progress), the title and heading in deep
// amber in light mode (4.6:1 and 5.7:1, where the orange was 1.7:1), the ▶
// in dark ink on the orange (10:1, as on the other orange buttons), the
// links in the secondary grey (6.9:1 light, 7.9:1 dark; they were 2.8 and
// 3.8), and a hairline round the cards in light mode, where they barely
// showed on the page. Dark mode keeps its orange title: there it is 10:1.
const proposedColours = (Story, context) => {
  const light = context.globals.theme !== "dark";
  const roles = {
    "--quiet-link-color": "var(--text-secondary)",
    "--play-icon-color": "var(--orange-btn-text)",
    ...(light && {
      "--lesson-title-color": "#a86400",
      "--orange-text": "#8a5a1f",
      "--card-outline": "var(--border-light)",
    }),
  };
  return (
    <div style={roles}>
      <Story />
    </div>
  );
};

export const ProposedColours = {
  args: WithPastLessonsLink.args,
  decorators: [proposedColours],
};

export const ProposedColoursFinished = {
  args: { ...Finished.args, ...WithPastLessonsLink.args },
  decorators: [proposedColours],
};
