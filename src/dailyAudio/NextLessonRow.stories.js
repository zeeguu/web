import { fn } from "storybook/test";
import NextLessonRow from "./NextLessonRow";

export default {
  title: "Audio lessons/NextLessonRow",
  component: NextLessonRow,
  args: { onClick: fn() },
  decorators: [(Story) => <div style={{ maxWidth: 400, padding: 16 }}><Story /></div>],
};

export const Topic = { args: { type: "topic", subject: "talking to a professor colleague" } };

// This lesson is unfinished, and new ones wait until it is listened to
export const Waiting = { args: { type: "topic", subject: "talking to a professor colleague", waiting: true } };

export const A0Situation = { args: { type: "situation", subject: "ordering at a café", a0: true } };

export const Vocabulary = { args: { type: "three_words_lesson", subject: "" } };

export const LongTopic = {
  args: { type: "topic", subject: "asking a colleague whether I can borrow the lab equipment over the weekend" },
};

const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// After the current lesson is finished
export const AfterFinishing = {
  args: { type: "topic", subject: "ordering at a café", done: true, nextDate: inDays(1) },
};

// Weekday schedule: the next lesson is a few days away
export const AfterFinishingLaterThisWeek = {
  args: { type: "topic", subject: "ordering at a café", done: true, nextDate: inDays(3) },
};

// No date the API can promise (e.g. this was yesterday's lesson)
export const AfterFinishingNoDate = { args: { type: "topic", subject: "ordering at a café", done: true } };

// On the screens without a lesson: a sentence under the heading
export const Inline = { args: { type: "situation", subject: "Talking with elderly neighbour lady", inline: true } };

// Under a lesson not yet finished: a quiet line, with what it is
export const InlineUnderLesson = {
  args: { type: "situation", subject: "Talking with elderly neighbour lady", inline: true, lead: "Daily lessons:" },
};
