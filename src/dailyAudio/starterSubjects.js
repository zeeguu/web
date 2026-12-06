// What "Suggested for you" offers above A0 when the API has nothing to
// suggest: before a learner's first situation lesson in a language (the API
// suggests situations only after one), and for topics always (it suggests
// none). So the picker never opens on an empty field the learner has to fill
// from nothing. One the learner already had lessons in shows under "Past"
// instead. A0 has its own curated list (a0Situations.js).

export const STARTER_SITUATIONS = [
  "Ordering at a restaurant",
  "At the doctor's",
  "Small talk with a neighbor",
  "A job interview",
  "Returning something in a shop",
];

export const STARTER_TOPICS = ["Cooking", "Travel", "Sleep and health", "Climate", "Football"];

// The suggestions for a picker of this kind: the API's, else the starters
export function suggestionsFor(kind, apiSuggested) {
  if (kind === "topic") return STARTER_TOPICS;
  return apiSuggested && apiSuggested.filter(Boolean).length ? apiSuggested : STARTER_SITUATIONS;
}
