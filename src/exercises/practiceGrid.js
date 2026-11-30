import { EXERCISE_TYPES } from "./ExerciseTypeConstants";
import {
  ALL_FAMILY_KEYS,
  FLASHCARD_MEANING,
  FLASHCARD_WORD,
  RECALL_MEANING,
  RECALL_WORD,
  FAMILY_FLASHCARDS_MEANING,
  FAMILY_FLASHCARDS_WORD,
  FAMILY_MULTIPLE_CHOICE,
  FAMILY_TYPING,
  parseExerciseFamilies,
} from "./exerciseFamilies";

/*
  The practice style as three choices, each between two things that can both
  be on (at least one of each two). The api keeps the same grid in the
  practice_grid preference (api: core/exercises/practice_grid.py).

    where      sentences: the word inside an example sentence
               words:     the word on its own (matching, flashcards)
    direction  understand: see the learned word, find its meaning
               produce:    see the meaning, find the learned word
    answer     tap:  choose from options, or flip a card and grade yourself
               type: write the answer
*/
export const SENTENCES = "sentences";
export const WORDS = "words";
export const UNDERSTAND = "understand";
export const PRODUCE = "produce";
export const TAP = "tap";
export const TYPE = "type";
export const GRID_CHOICES = [SENTENCES, WORDS, UNDERSTAND, PRODUCE, TAP, TYPE];
export const GRID_PAIRS = [
  [SENTENCES, WORDS],
  [UNDERSTAND, PRODUCE],
  [TAP, TYPE],
];

export const DEFAULT_GRID = Object.freeze(Object.fromEntries(GRID_CHOICES.map((c) => [c, true])));

// Where each exercise sits in the grid. Match is the word on its own, never a
// sentence. ListenChooseMeaning is left out: it is only for A0 learners, whose
// sessions ignore the practice style.
export const EXERCISE_GRID_PLACE = Object.freeze({
  [EXERCISE_TYPES.match]: [WORDS, UNDERSTAND, TAP],
  [EXERCISE_TYPES.flashcardMeaning]: [WORDS, UNDERSTAND, TAP],
  [EXERCISE_TYPES.flashcardWord]: [WORDS, PRODUCE, TAP],
  [EXERCISE_TYPES.recallMeaning]: [WORDS, UNDERSTAND, TYPE],
  [EXERCISE_TYPES.recallWord]: [WORDS, PRODUCE, TYPE],
  [EXERCISE_TYPES.multipleChoiceL2toL1]: [SENTENCES, UNDERSTAND, TAP],
  [EXERCISE_TYPES.clickWordInContext]: [SENTENCES, UNDERSTAND, TAP],
  [EXERCISE_TYPES.multipleChoiceContext]: [SENTENCES, UNDERSTAND, TAP],
  [EXERCISE_TYPES.multipleChoice]: [SENTENCES, PRODUCE, TAP],
  [EXERCISE_TYPES.multipleChoiceAudio]: [SENTENCES, PRODUCE, TAP],
  [EXERCISE_TYPES.translateL2toL1]: [SENTENCES, UNDERSTAND, TYPE],
  [EXERCISE_TYPES.translateWhatYouHear]: [SENTENCES, UNDERSTAND, TYPE],
  [EXERCISE_TYPES.findWordInContextCloze]: [SENTENCES, PRODUCE, TYPE],
  [EXERCISE_TYPES.spellWhatYouHear]: [SENTENCES, PRODUCE, TYPE],
});

export function fitsGrid(exerciseType, grid) {
  const place = EXERCISE_GRID_PLACE[exerciseType];
  return Boolean(place) && place.every((choice) => grid[choice]);
}

function hasOneOfEachPair(grid) {
  return GRID_PAIRS.every(([a, b]) => grid[a] || grid[b]);
}

// The grid in a comma-separated list of choices, or null when the list names
// an unknown choice or leaves both of a pair off.
export function parsePracticeGrid(raw) {
  if (typeof raw !== "string") return null;
  const tokens = raw
    .split(",")
    .map((token) => token.trim())
    .filter((token) => token !== "");
  if (tokens.length === 0 || tokens.some((token) => !GRID_CHOICES.includes(token))) return null;
  const grid = Object.fromEntries(GRID_CHOICES.map((choice) => [choice, tokens.includes(choice)]));
  return hasOneOfEachPair(grid) ? grid : null;
}

export function serializePracticeGrid(grid) {
  return GRID_CHOICES.filter((choice) => grid[choice]).join(",");
}

// The grid an older build's choice amounts to; the same as the api's
// PracticeGrid.from_families. Sentence exercises there went both ways.
// TRANSITION SCAFFOLDING: once the api has sent practice_grid long enough
// (see the api's core/exercises/practice_grid.py for when), this goes.
export function gridFromFamilies(familiesRaw, selfGradeRaw) {
  const families = parseExerciseFamilies(familiesRaw) || new Set(ALL_FAMILY_KEYS);
  const selfGrade = selfGradeRaw === "true";
  const sentences = families.has(FAMILY_MULTIPLE_CHOICE) || families.has(FAMILY_TYPING);
  const words = families.has(FAMILY_FLASHCARDS_MEANING) || families.has(FAMILY_FLASHCARDS_WORD);
  return {
    [SENTENCES]: sentences,
    [WORDS]: words,
    [UNDERSTAND]: sentences || families.has(FAMILY_FLASHCARDS_MEANING),
    [PRODUCE]: sentences || families.has(FAMILY_FLASHCARDS_WORD),
    [TAP]: families.has(FAMILY_MULTIPLE_CHOICE) || (words && selfGrade),
    [TYPE]: families.has(FAMILY_TYPING) || (words && !selfGrade),
  };
}

// The learner's grid: as saved, or (from an api that does not send it yet)
// what their exercise families amount to.
export function gridFromPreferences(preferences) {
  return (
    parsePracticeGrid(preferences?.practice_grid) ||
    gridFromFamilies(preferences?.exercise_families, preferences?.flashcard_self_grade)
  );
}

// The grid with one choice switched, or null when that would leave both of a
// pair off.
export function toggleGridChoice(grid, choice) {
  const next = { ...grid, [choice]: !grid[choice] };
  return hasOneOfEachPair(next) ? next : null;
}

// "You'll get: …" -- the kinds of exercises a grid brings, in the learner's
// words. Audio is its own switch, so it is not mentioned.
export function describePracticeGrid(grid, learnedCode = "L2", nativeCode = "L1") {
  const kinds = [];
  if (grid[SENTENCES] && grid[TAP]) kinds.push("multiple choice in sentences");
  if (grid[SENTENCES] && grid[TYPE]) kinds.push("typing in sentences");
  if (grid[WORDS] && grid[TAP] && grid[UNDERSTAND]) kinds.push("matching");
  if (grid[WORDS] && grid[TAP]) kinds.push("flip cards");
  if (grid[WORDS] && grid[TYPE]) kinds.push("typed flashcards");

  let direction = "both ways";
  if (!grid[PRODUCE]) direction = `${learnedCode} → ${nativeCode} only`;
  if (!grid[UNDERSTAND]) direction = `${nativeCode} → ${learnedCode} only`;

  const list = kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} and ${kinds[kinds.length - 1]}` : kinds[0];
  const sentence = `${list}, ${direction}.`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/*
  The exercises a session draws from, for this grid. Sentence exercises come
  from the base sequence; words on their own get Match (from the base sequence)
  and a card per direction: typed recall when typing is on, a card to flip when
  tapping is on, both when both are.

  With sentences on, cards fill the levels no sentence exercise covers and are
  sprinkled in now and then (sprinkleRecallTests). With words alone, cards cover
  every level; Match needs three words, so a card stands beside it at level 1.

  A type the server disabled is replaced by the other card of its direction, as
  a kill switch outranks a preference.
*/
export function selectExerciseSequence({ baseSequence, disabledTypes = [], grid = DEFAULT_GRID }) {
  const allowed = (exercise) => !disabledTypes.includes(exercise.exerciseType);
  const fromBase = baseSequence.filter((ex) => fitsGrid(ex.exerciseType, grid) && allowed(ex));
  const sentenceExercises = fromBase.filter((ex) => !EXERCISE_GRID_PLACE[ex.exerciseType].includes(WORDS));
  const wordExercises = fromBase.filter((ex) => EXERCISE_GRID_PLACE[ex.exerciseType].includes(WORDS));

  const cardsFor = (direction, typed, flipped) => {
    if (!grid[WORDS] || !grid[direction]) return [];
    const wanted = [...(grid[TYPE] ? [typed] : []), ...(grid[TAP] ? [flipped] : [])].filter(allowed);
    if (wanted.length > 0) return wanted;
    return [typed, flipped].filter(allowed).slice(0, 1);
  };
  const meaningCards = cardsFor(UNDERSTAND, RECALL_MEANING, FLASHCARD_MEANING);
  const wordCards = cardsFor(PRODUCE, RECALL_WORD, FLASHCARD_WORD);
  const cards = [...meaningCards, ...wordCards];

  const sprinkleOptions = {
    meaningCard: meaningCards[0] || RECALL_MEANING,
    wordCard: wordCards[0] || RECALL_WORD,
    enableMeaning: meaningCards.length > 0,
    enableWord: wordCards.length > 0,
  };

  if (sentenceExercises.length === 0) {
    const sequence = [...wordExercises, ...cards];
    return {
      sequence: sequence.length > 0 ? withOneWordExerciseAtEveryLevel(sequence) : baseSequence.filter(allowed),
      sprinkleOptions: { ...sprinkleOptions, enableMeaning: false, enableWord: false },
    };
  }

  const coveredLevels = new Set(sentenceExercises.map((ex) => ex.level));
  const gapFillers = cards.filter((card) => !coveredLevels.has(card.level));
  return {
    sequence: withOneWordExerciseAtEveryLevel([...sentenceExercises, ...wordExercises, ...gapFillers]),
    sprinkleOptions,
  };
}

// The level whose exercises stand in for a level that has none, nearest
// first, keeping understanding (1-2) and producing (3-4) apart where it can.
export const LEVEL_FALLBACK_ORDER = {
  1: [1, 2, 3, 4],
  2: [2, 1, 3, 4],
  3: [3, 4, 2, 1],
  4: [4, 3, 2, 1],
};

/*
  A level whose exercises all need several words (Match, three sentences to
  choose from) leaves the words that do not make up a full set unpractised.
  Such a level also gets the one-word exercises of the nearest level that has
  some. Only a narrowed grid leaves a level like that: the full sequences have
  a one-word exercise at every level.
*/
export function withOneWordExerciseAtEveryLevel(sequence) {
  const oneWordAt = (level) => sequence.filter((ex) => ex.level === level && ex.requiredBookmarks === 1);
  const borrowed = [];
  for (const level of [1, 2, 3, 4]) {
    if (oneWordAt(level).length > 0) continue;
    const from = LEVEL_FALLBACK_ORDER[level].find((other) => other !== level && oneWordAt(other).length > 0);
    if (from === undefined) continue;
    const hasLevel = sequence.some((ex) => ex.level === level);
    // A level with nothing of its own already falls back as a whole.
    if (!hasLevel) continue;
    borrowed.push(...oneWordAt(from).map((ex) => ({ ...ex, level })));
  }
  return [...sequence, ...borrowed];
}
