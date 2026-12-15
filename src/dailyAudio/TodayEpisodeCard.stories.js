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

// Proposed colours, for comparing with WithPastLessonsLink (today's): the
// Listen page's roles (index.css) each on a step of the orange scale,
// instead of one orange for everything.
//   light: title amber 700 (3.9:1, enough for large text; the orange was
//          1.7:1), heading and chevrons 800 (5.8:1), cards a 100 tint
//          with a 200 edge
//   both:  ▶ in 800 on the 400 Play button (3.5:1, white was 1.7:1), the
//          links in the secondary grey (6.9:1 light, 7.9:1 dark; were 2.8, 3.8)
// Dark mode keeps the brand orange for the title: there it is 10:1.
const proposedColours = (Story, context) => {
  const light = context.globals.theme !== "dark";
  const roles = {
    "--quiet-link-color": "var(--text-secondary)",
    "--play-icon-color": "var(--orange-800)",
    // The bar in see-through brand orange, track and fill: full, in the
    // solid orange, it was the loudest thing on the card
    "--player-track-color": "var(--orange-400-faint)",
    "--player-progress-color": "var(--orange-400-soft)",
    ...(light && {
      "--lesson-title-color": "var(--orange-700)",
      "--orange-text": "var(--orange-800)",
      "--card-bg": "var(--orange-100)",
      "--card-outline": "var(--orange-200)",
      // The New pill indigo, across the wheel from amber: the red fought
      // the amber title. In dark the red's pink already reads violet on the
      // navy.
      "--new-pill-text": "var(--indigo-text)",
      "--new-pill-bg": "var(--indigo-tint)",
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

// The New pill and the title on the player's card, a step smaller: the card
// is the lesson, and Dialogue / Share / More plainly act on the title above.
export const TitleInCard = {
  args: { ...WithPastLessonsLink.args, titleInCard: true },
  decorators: [proposedColours],
};

export const TitleInCardFinished = {
  args: { ...Finished.args, ...WithPastLessonsLink.args, titleInCard: true },
  decorators: [proposedColours],
};

