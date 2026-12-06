import { useState } from "react";
import { fn, userEvent, within } from "storybook/test";
import SituationPicker from "./SituationPicker";

const s = (raw_suggestion, lessons, canonical_suggestion = raw_suggestion, lesson_type = "situation") => ({
  raw_suggestion,
  canonical_suggestion,
  lesson_type,
  lessons,
});

// As GET audio_lesson_situations sends them, most recent first: the learner's
// own wording, as typed (sentences, typos, lowercase), and near-duplicates
const had = [
  s("two volley team mates, a setter an an outside hitter, talking after a lost match", 5, "volleyball teammates talking"),
  s("Discussing how it is going at work and different type of jobs", 4, "talking about work and jobs"),
  s("football", 2, "football", "topic"),
  s("Ordering a coffee", 6, "ordering coffee"),
  s("ordering coffee", 7),
  s("at the doctor's", 1),
  s("Getting direction to the closest S teain station", 1, "asking directions to train station"),
  s("Talking with elderly neighbour lady about her garden", 3, "talking with neighbor about garden"),
];

// The picker is controlled: the story keeps the subject
function Picker({ subject: initial, ...props }) {
  const [subject, setSubject] = useState(initial);
  return <SituationPicker {...props} subject={subject} setSubject={setSubject} placeholder="A situation" />;
}

const api = (situations) => ({
  getAudioLessonSituations: (language, ok) => ok(situations),
  hideAudioLessonSituation: fn(),
  unhideAudioLessonSituation: fn(),
});

export default {
  title: "Audio lessons/SituationPicker",
  component: SituationPicker,
  render: (args) => <Picker {...args} />,
  args: { language: "da" },
  // As wide as the daily lessons dialog on a 375px phone
  decorators: [
    (Story) => (
      <div style={{ width: "min(86vw, 330px)" }}>
        <Story />
      </div>
    ),
  ],
};

// Above A0: the current one in a field, what the API suggested, and a link
// to the learner's own
export const AboveA0 = {
  args: {
    api: api(had),
    a0: false,
    suggested: ["borrowing a ladder from the neighbour", "at the pharmacy"],
    subject: "Discussing how it is going at work and different type of jobs",
  },
};

// Above A0, "Past situations": all of them, each with a ✕ to remove it
export const AboveA0YourSituations = {
  args: AboveA0.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText(/^Past situations/));
  },
};

// Above A0, a saved situation they typed and never had a lesson in
export const AboveA0TypedTheirOwn = {
  args: { ...AboveA0.args, subject: "returning a parcel at the post office because it came broken" },
};

// A row removed: gone at once, with an Undo
export const AboveA0Removed = {
  args: AboveA0.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText(/^Past situations/));
    await userEvent.click(canvas.getAllByRole("button", { name: /^Remove/ })[1]);
  },
};

// Above A0, before any situation lesson: the text field
export const AboveA0NothingYet = { args: { api: api([]), a0: false, suggested: [], subject: "" } };

// At A0: the beginner list, as pills (unchanged)
export const A0 = { args: { api: api(had), a0: true, suggested: [], subject: "ordering at a café" } };
