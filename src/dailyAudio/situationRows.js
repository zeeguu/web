import { sameSituation } from "./a0Situations";

// The rows of the situation list above A0: one per situation the learner can
// pick, from what the API suggested after their latest lesson and the
// situations they had lessons in.
//
// The label is the learner's own wording (raw_suggestion), with the first
// letter capitalized. canonical_suggestion is not used as a label: it is in
// the learner's native language, not in the one they typed ("Football" →
// "voetbal", an English sentence → Ukrainian), and it drops words
// ("ordering at café", "Going out to eat" → "restaurant"); prod, Dec 2026.
// It is a good key for near-duplicates, though, so it merges rows.
//
// A row: {label, value, values, lessons, suggested}. value is what a tap saves
// (the learner's own wording, as the API matches it); values are all the
// wordings merged into the row, hidden together when the row is removed;
// suggested: only the API suggested it, the learner never had a lesson in it.

const key = (text) => (text || "").trim().replace(/\s+/g, " ").toLowerCase();

export function situationLabel(text) {
  const clean = (text || "").trim().replace(/\s+/g, " ");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

// "5 lessons", or nothing for one or none: a 1 next to most rows is noise.
export function lessonCountText(lessons) {
  return lessons >= 2 ? `${lessons} lessons` : null;
}

// suggested: the API's names (next_situations); situations: GET
// audio_lesson_situations, most recent first. Only those of lessonType
// ("situation", or "topic" for the topic picker) are kept, so nothing from an
// API without lesson_type, whose list mixes them. A
// lesson stored without the learner's wording goes by the canonical one.
export function situationRows(suggested, situations, lessonType = "situation") {
  const entries = [
    ...(suggested || []).filter(Boolean).map((s) => ({ value: s, canonical: null, lessons: 0, suggested: true })),
    ...(situations || [])
      .filter((s) => s.lesson_type === lessonType)
      .map((s) => ({
        value: s.raw_suggestion || s.canonical_suggestion,
        canonical: s.canonical_suggestion,
        lessons: s.lessons || 0,
      }))
      .filter((e) => e.value),
  ];

  // Entries whose labels match, or that the API canonicalized the same, are
  // one row, where the first of them appears
  const groups = [];
  for (const entry of entries) {
    const group = groups.find((g) =>
      g.some((e) => key(e.value) === key(entry.value) || (entry.canonical && key(e.canonical) === key(entry.canonical))),
    );
    if (group) group.push(entry);
    else groups.push([entry]);
  }

  return groups.map((group) => {
    // The wording they had lessons in most recently, else the suggestion
    const main = group.find((e) => e.lessons > 0) || group[0];
    return {
      label: situationLabel(main.value),
      value: main.value,
      values: [...new Set(group.map((e) => e.value))],
      lessons: group.reduce((n, e) => n + e.lessons, 0),
      suggested: group.every((e) => e.suggested),
    };
  });
}

export const rowHas = (row, subject) => row.values.some((v) => sameSituation(v, subject));

export const findRow = (rows, subject) => (subject ? rows.find((row) => rowHas(row, subject)) || null : null);
