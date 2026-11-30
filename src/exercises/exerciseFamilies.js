import { EXERCISE_TYPES } from "./ExerciseTypeConstants";
import RecallWord from "./exerciseTypes/recallTest/RecallWord";
import RecallMeaning from "./exerciseTypes/recallTest/RecallMeaning";
import FlashcardWord from "./exerciseTypes/recallTest/FlashcardWord";
import FlashcardMeaning from "./exerciseTypes/recallTest/FlashcardMeaning";

export const RECALL_MEANING = {
  type: RecallMeaning,
  exerciseType: EXERCISE_TYPES.recallMeaning,
  requiredBookmarks: 1,
  testedBookmarks: 1,
  level: 2,
};
export const RECALL_WORD = {
  type: RecallWord,
  exerciseType: EXERCISE_TYPES.recallWord,
  requiredBookmarks: 1,
  testedBookmarks: 1,
  level: 4,
};
export const FLASHCARD_MEANING = {
  type: FlashcardMeaning,
  exerciseType: EXERCISE_TYPES.flashcardMeaning,
  requiredBookmarks: 1,
  testedBookmarks: 1,
  level: 2,
};
export const FLASHCARD_WORD = {
  type: FlashcardWord,
  exerciseType: EXERCISE_TYPES.flashcardWord,
  requiredBookmarks: 1,
  testedBookmarks: 1,
  level: 4,
};

export const FAMILY_MULTIPLE_CHOICE = "multiple_choice";
export const FAMILY_TYPING = "typing";
export const FAMILY_FLASHCARDS_MEANING = "flashcards_meaning";
export const FAMILY_FLASHCARDS_WORD = "flashcards_word";

export const ALL_FAMILY_KEYS = [
  FAMILY_MULTIPLE_CHOICE,
  FAMILY_TYPING,
  FAMILY_FLASHCARDS_MEANING,
  FAMILY_FLASHCARDS_WORD,
];

// Parse comma-separated family names from user_preferences.
// Returns a Set of valid keys, or null when absent/empty/invalid.
export function parseExerciseFamilies(raw) {
  if (typeof raw !== "string") return null;
  const tokens = raw
    .split(",")
    .map((token) => token.trim())
    .filter((token) => token !== "");
  if (tokens.length === 0) return null;
  if (tokens.some((token) => !ALL_FAMILY_KEYS.includes(token))) return null;
  return new Set(tokens);
}

export function serializeExerciseFamilies(familySet) {
  return ALL_FAMILY_KEYS.filter((key) => familySet.has(key)).join(",");
}
