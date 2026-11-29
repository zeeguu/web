import React from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { findA0Situation } from "./a0Situations";
import { chipLabel } from "./lessonTypeChip";
import {
  NextLessonButton,
  NextLessonText,
  NextLessonLabel,
  NextLessonSubject,
  ChangeLink,
} from "./NextLessonRow.sc";

// The subject as the learner chose it. a0: named from the A0 list only for an
// A0 learner; anyone else's topic is shown as they typed it.
export function subjectLabel(subject, a0 = false) {
  if (!subject || !subject.trim()) return null;
  const situation = a0 ? findA0Situation(subject) : null;
  return situation ? `${situation.emoji} ${situation.label}` : subject.trim();
}

// What the next lesson will be about, and the way to change it.
//
// This is deliberately separate from the current lesson's topic chip. The two
// used to be one control ("Topic: … ⚙" on the lesson), but the settings apply
// from the next lesson: after a change, the chip still named this lesson's
// topic, so it looked as if the change had not been saved. Here the row shows
// the saved preference, so a change shows up the moment it is made.
//
// done: the current lesson is finished. The row then says "Coming up next" and
// stands out, since the next lesson is now the natural thing to think about.
export default function NextLessonRow({ type, subject, a0, onClick, done = false }) {
  const label = (type !== "three_words_lesson" && subjectLabel(subject, a0)) || chipLabel(type);
  return (
    <NextLessonButton type="button" $done={done} onClick={onClick} aria-label={`Next lesson: ${label}. Change`}>
      <NextLessonText>
        <NextLessonLabel>{done ? "Coming up next" : "Next lesson"}</NextLessonLabel>
        <NextLessonSubject $done={done}>{label}</NextLessonSubject>
      </NextLessonText>
      <ChangeLink>
        Change
        <ChevronRightRoundedIcon style={{ fontSize: "1.2rem" }} />
      </ChangeLink>
    </NextLessonButton>
  );
}
