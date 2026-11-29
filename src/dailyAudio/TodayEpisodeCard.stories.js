import { fn, userEvent, within } from "storybook/test";
import TodayEpisodeCard from "./TodayEpisodeCard";

// A fake API answering the few calls the lesson screen makes on its own
const api = {
  logUserActivity: () => {},
  getLessonDialogue: () => {},
  updateLessonState: () => {},
  deleteTodaysLesson: () => {},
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
    await userEvent.click(within(canvasElement).getByRole("button", { name: "More actions" }));
  },
};
