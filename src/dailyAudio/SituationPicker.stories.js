import { useState } from "react";
import SituationPicker from "./SituationPicker";

// As GET audio_lesson_situations sends them: most recent first
const had = [
  { raw_suggestion: "at the doctor's", lesson_type: "situation", lessons: 3 },
  { raw_suggestion: "football", lesson_type: "topic", lessons: 2 },
  { raw_suggestion: "a job interview", lesson_type: "situation", lessons: 1 },
  { raw_suggestion: "ordering at a café", lesson_type: "situation", lessons: 2 },
];

// The picker is controlled: the story keeps the subject
function Picker({ subject: initial, ...props }) {
  const [subject, setSubject] = useState(initial);
  return <SituationPicker {...props} subject={subject} setSubject={setSubject} placeholder="A situation" />;
}

const api = (situations) => ({ getAudioLessonSituations: (language, ok) => ok(situations) });

export default {
  title: "Audio lessons/SituationPicker",
  component: SituationPicker,
  render: (args) => <Picker {...args} />,
  args: { language: "da" },
};

// Above A0: the current one, what the API suggested, then the ones had
export const AboveA0 = {
  args: { api: api(had), a0: false, suggested: ["at the pharmacy"], subject: "at the doctor's" },
};

// Above A0, before any situation lesson: the text field
export const AboveA0NothingYet = { args: { api: api([]), a0: false, suggested: [], subject: "" } };

// At A0: the beginner list
export const A0 = { args: { api: api(had), a0: true, suggested: [], subject: "ordering at a café" } };
