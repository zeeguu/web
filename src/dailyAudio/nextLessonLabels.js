import { findA0Situation } from "./a0Situations";
import { chipLabel } from "./lessonTypeChip";

// The words the Listen page uses for the next lesson (LessonSettings).

// The subject as the learner chose it. a0: named from the A0 list only for an
// A0 learner; anyone else's topic is shown as they typed it.
export function subjectLabel(subject, a0 = false) {
  if (!subject || !subject.trim()) return null;
  const situation = a0 ? findA0Situation(subject) : null;
  return situation ? `${situation.emoji} ${situation.label}` : subject.trim();
}

// What the lessons are about, as the lesson type row says it: the subject, or
// for Vocabulary how they are made (detail, "3 words, priority to struggling
// ones"). Falls back on the type's name.
export function aboutLabel(type, subject, a0 = false, detail = null) {
  if (type === "three_words_lesson") return detail || "Three of your study words";
  return subjectLabel(subject, a0) || chipLabel(type);
}

// How Vocabulary lessons are made, from the user preferences, or null
export function vocabularyDetail(type, preferences) {
  if (type !== "three_words_lesson" || !preferences?.audio_lesson_words) return null;
  const priority = preferences.audio_lesson_word_priority === "due" ? "scheduled" : "struggling";
  return `${preferences.audio_lesson_words} words, priority to ${priority} ones`;
}
