import React from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { findA0Situation } from "./a0Situations";
import { chipLabel } from "./lessonTypeChip";
import {
  NextLessonButton,
  NextLessonText,
  NextLessonLabel,
  NextLessonSubject,
  NextLessonDetail,
  ChangeLink,
  InlineLine,
  InlineSubject,
  InlineChange,
} from "./NextLessonRow.sc";

// The subject as the learner chose it. a0: named from the A0 list only for an
// A0 learner; anyone else's topic is shown as they typed it.
export function subjectLabel(subject, a0 = false) {
  if (!subject || !subject.trim()) return null;
  const situation = a0 ? findA0Situation(subject) : null;
  return situation ? `${situation.emoji} ${situation.label}` : subject.trim();
}

// The label once the current lesson is finished. nextDate is the API's
// next_lesson_date ("YYYY-MM-DD", the learner's local day), which follows their
// weekday schedule and is null when no date can honestly be promised (lessons
// off, paused, or no lesson made today yet). Then we say "next", not a day.
export function comingUpLabel(nextDate, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nextDate || "");
  if (!m) return "Coming up next";
  const day = new Date(+m[1], +m[2] - 1, +m[3]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((day - today) / 86400000);
  if (days === 1) return "Coming up tomorrow";
  if (days > 1 && days < 7) return `Coming up ${day.toLocaleDateString("en", { weekday: "long" })}`;
  return "Coming up next";
}

// What the next lesson will be about, and the way to change it.
//
// This is deliberately separate from the current lesson's topic chip. The two
// used to be one control ("Topic: … ⚙" on the lesson), but the settings apply
// from the next lesson: after a change, the chip still named this lesson's
// topic, so it looked as if the change had not been saved. Here the row shows
// the saved preference, so a change shows up the moment it is made.
//
// done: the current lesson is finished. The row then says when the next one
// comes (comingUpLabel) and stands out, since the next lesson is now the
// natural thing to think about.
//
// inline: one line instead of a card ("café · Change"), for the screens
// without a lesson, where it sits between a heading and the Generate button
// and a card competed with that button. No "Next:" before the subject: right
// above "Generate now" it is plain what the subject is for.
// quiet: before the current lesson is finished, the row is the setting, so
// it says "Daily lessons" and has no box: the same row as the card it becomes
// once the lesson is finished, minus the emphasis. Both end in "Change ›".
//
// waiting: this lesson is unfinished and new ones are held until it is
// listened to (the API's `paused`), so the next one comes after this one.
//
// inCard: a row of a card that holds it (TodayEpisodeCard's settings card),
// which owns the fill and the border. detail: a line under the subject, how
// the lessons are made ("3 words · struggling first"). words: for Vocabulary,
// the words the next lesson would teach (the API's next_lesson_words), said in
// place of "Vocabulary", which says what kind of lesson but not what is in it
// (the caller then names the kind in the detail line).
export default function NextLessonRow({
  type,
  subject,
  a0,
  onClick,
  done = false,
  waiting = false,
  nextDate = null,
  inline = false,
  quiet = false,
  inCard = false,
  detail = null,
  words = null,
}) {
  // Each word or expression kept on one line ("i øvrigt" not split)
  const vocabularyWords =
    type === "three_words_lesson" && words?.length ? words.map((w) => w.replace(/ /g, "\u00a0")).join(", ") : null;
  const label = vocabularyWords || (type !== "three_words_lesson" && subjectLabel(subject, a0)) || chipLabel(type);
  if (inline) {
    return (
      <InlineLine>
        <InlineSubject>{label}</InlineSubject> ·{" "}
        <InlineChange type="button" onClick={onClick} aria-label={`Change the next lesson: ${label}`}>
          Change
        </InlineChange>
      </InlineLine>
    );
  }
  return (
    <NextLessonButton
      type="button"
      $done={done}
      $quiet={quiet}
      $inCard={inCard}
      onClick={onClick}
      aria-label={quiet ? `Daily lessons: ${label}. Change` : `Next lesson: ${label}. Change`}
    >
      <NextLessonText>
        <NextLessonLabel>
          {done ? comingUpLabel(nextDate) : quiet ? "Daily lessons" : waiting ? "After this one" : "Next lesson"}
        </NextLessonLabel>
        <NextLessonSubject $done={done}>{label}</NextLessonSubject>
        {detail && <NextLessonDetail>{detail}</NextLessonDetail>}
      </NextLessonText>
      <ChangeLink>
        Change
        <ChevronRightRoundedIcon style={{ fontSize: "1.2rem" }} />
      </ChangeLink>
    </NextLessonButton>
  );
}
