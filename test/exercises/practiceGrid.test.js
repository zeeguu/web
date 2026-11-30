import { describe, it, expect } from "vitest";
import {
  DEFAULT_GRID,
  EXERCISE_GRID_PLACE,
  GRID_CHOICES,
  GRID_PAIRS,
  describePracticeGrid,
  fitsGrid,
  gridFromFamilies,
  gridFromPreferences,
  parsePracticeGrid,
  selectExerciseSequence,
  serializePracticeGrid,
  toggleGridChoice,
} from "../../src/exercises/practiceGrid";
import { buildExerciseSession } from "../../src/exercises/assignBookmarksToExercises";
import { EXTENDED_SEQUENCE, EXTENDED_SEQUENCE_NO_AUDIO, ALL_EXERCISES } from "../../src/exercises/exerciseSequenceTypes";
import { EXERCISE_TYPES, PRODUCTION_EXERCISE_TYPES } from "../../src/exercises/ExerciseTypeConstants";
import { RECALL_MEANING, RECALL_WORD, FLASHCARD_MEANING, FLASHCARD_WORD } from "../../src/exercises/exerciseFamilies";

// Every grid with at least one of each pair: 3 x 3 x 3.
const PAIR_STATES = [
  [true, false],
  [false, true],
  [true, true],
];
const ALL_GRIDS = [];
for (const [s, w] of PAIR_STATES)
  for (const [u, p] of PAIR_STATES)
    for (const [ta, ty] of PAIR_STATES)
      ALL_GRIDS.push({ sentences: s, words: w, understand: u, produce: p, tap: ta, type: ty });

const named = (grid) => serializePracticeGrid(grid);
const typesIn = (sequence) => sequence.map((ex) => ex.exerciseType);

// The api's rule (PracticeGrid.practices_production): a word must be produced
// before it is learned only when the grid can show a production exercise.
const apiPracticesProduction = (grid) => grid.produce && (grid.type || grid.words);

// Twelve words, three per level, with distinct sentences and meanings, so
// every exercise -- Match too -- can find the words it needs.
const bookmarks = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  from: `word${i + 1}`,
  to: `meaning${i + 1}`,
  context: `Sentence number ${i + 1}.`,
  level: (i % 4) + 1,
}));

describe("the practice grid", () => {
  it("has 27 grids", () => {
    expect(ALL_GRIDS).toHaveLength(27);
  });

  it("places every exercise of the sequences and every card", () => {
    const all = [...ALL_EXERCISES, RECALL_MEANING, RECALL_WORD, FLASHCARD_MEANING, FLASHCARD_WORD];
    for (const exercise of all.filter((ex) => ex.exerciseType)) {
      expect(EXERCISE_GRID_PLACE[exercise.exerciseType], exercise.exerciseType).toBeDefined();
    }
  });

  it("puts Match with the words on their own, never in sentences", () => {
    expect(fitsGrid(EXERCISE_TYPES.match, { ...DEFAULT_GRID, sentences: true, words: false })).toBe(false);
    expect(fitsGrid(EXERCISE_TYPES.match, { ...DEFAULT_GRID, sentences: false, words: true })).toBe(true);
  });

  it("parses and serializes, refusing unknown choices and empty pairs", () => {
    for (const grid of ALL_GRIDS) expect(parsePracticeGrid(named(grid))).toEqual(grid);
    expect(parsePracticeGrid("sentences,understand,tap,banana")).toBeNull();
    expect(parsePracticeGrid("sentences,understand")).toBeNull();
    expect(parsePracticeGrid("")).toBeNull();
    expect(parsePracticeGrid(undefined)).toBeNull();
  });

  it("will not switch off the last choice of a pair", () => {
    const flashcardsOnly = { ...DEFAULT_GRID, sentences: false, type: false };
    expect(toggleGridChoice(flashcardsOnly, "words")).toBeNull();
    expect(toggleGridChoice(flashcardsOnly, "tap")).toBeNull();
    expect(toggleGridChoice(flashcardsOnly, "understand")).toEqual({ ...flashcardsOnly, understand: false });
  });

  it("reads the saved grid, or derives it from the families of older builds", () => {
    expect(gridFromPreferences({ practice_grid: "words,understand,tap" })).toEqual({
      sentences: false, words: true, understand: true, produce: false, tap: true, type: false,
    });
    expect(gridFromPreferences({})).toEqual(DEFAULT_GRID);
    expect(gridFromPreferences({ exercise_families: "flashcards_meaning", flashcard_self_grade: "true" })).toEqual({
      sentences: false, words: true, understand: true, produce: false, tap: true, type: false,
    });
    // A grid the api could not parse falls back to the families too.
    expect(gridFromPreferences({ practice_grid: "words", exercise_families: "typing" })).toEqual(
      gridFromFamilies("typing", undefined),
    );
  });

  it("derives grids from families like the api's PracticeGrid.from_families", () => {
    expect(gridFromFamilies("multiple_choice,typing", "false")).toEqual({
      sentences: true, words: false, understand: true, produce: true, tap: true, type: true,
    });
    expect(gridFromFamilies("multiple_choice,flashcards_word", "false")).toEqual({
      sentences: true, words: true, understand: true, produce: true, tap: true, type: true,
    });
  });
});

describe.each([
  ["with audio", EXTENDED_SEQUENCE],
  ["without audio", EXTENDED_SEQUENCE_NO_AUDIO],
])("sessions for each of the 27 grids, %s", (_, baseSequence) => {
  it.each(ALL_GRIDS.map((grid) => [named(grid), grid]))("%s: only exercises the grid allows", (_, grid) => {
    const { sequence } = selectExerciseSequence({ baseSequence, grid });
    expect(sequence.length).toBeGreaterThan(0);
    for (const type of typesIn(sequence)) expect(fitsGrid(type, grid), type).toBe(true);
  });

  it.each(ALL_GRIDS.map((grid) => [named(grid), grid]))("%s: every word gets an exercise", (_, grid) => {
    const session = buildExerciseSession(
      bookmarks.map((b) => ({ ...b })),
      { baseSequence, grid, random: () => 0.99 },
    );
    const tested = session.flatMap((ex) => ex.bookmarks.slice(0, ex.testedCount ?? ex.bookmarks.length));
    expect(new Set(tested.map((b) => b.id))).toEqual(new Set(bookmarks.map((b) => b.id)));
  });

  it.each(ALL_GRIDS.map((grid) => [named(grid), grid]))(
    "%s: a production exercise comes up exactly when the api expects one",
    (_, grid) => {
      const { sequence } = selectExerciseSequence({ baseSequence, grid });
      const hasProduction = typesIn(sequence).some((type) => PRODUCTION_EXERCISE_TYPES.includes(type));
      expect(hasProduction).toBe(apiPracticesProduction(grid));
    },
  );
});

describe("cards in the session", () => {
  const flashcardsOnly = { ...DEFAULT_GRID, sentences: false, type: false };

  it("flip cards both ways, with Match, when a learner wants flashcards only", () => {
    const { sequence } = selectExerciseSequence({ baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, grid: flashcardsOnly });
    expect(new Set(typesIn(sequence))).toEqual(
      new Set([EXERCISE_TYPES.match, EXERCISE_TYPES.flashcardMeaning, EXERCISE_TYPES.flashcardWord]),
    );
  });

  it("typed and flipped cards both, when both tapping and typing are on", () => {
    const grid = { ...DEFAULT_GRID, sentences: false };
    const { sequence } = selectExerciseSequence({ baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, grid });
    expect(typesIn(sequence)).toEqual(
      expect.arrayContaining([
        EXERCISE_TYPES.recallMeaning,
        EXERCISE_TYPES.flashcardMeaning,
        EXERCISE_TYPES.recallWord,
        EXERCISE_TYPES.flashcardWord,
      ]),
    );
  });

  it("the other card of a direction when the server disabled one", () => {
    const { sequence } = selectExerciseSequence({
      baseSequence: EXTENDED_SEQUENCE_NO_AUDIO,
      grid: { ...flashcardsOnly, produce: false },
      disabledTypes: [EXERCISE_TYPES.flashcardMeaning],
    });
    expect(typesIn(sequence)).toContain(EXERCISE_TYPES.recallMeaning);
    expect(typesIn(sequence)).not.toContain(EXERCISE_TYPES.flashcardMeaning);
  });

  it("none sprinkled in when words on their own are off", () => {
    const { sprinkleOptions } = selectExerciseSequence({
      baseSequence: EXTENDED_SEQUENCE_NO_AUDIO,
      grid: { ...DEFAULT_GRID, words: false },
    });
    expect(sprinkleOptions.enableMeaning).toBe(false);
    expect(sprinkleOptions.enableWord).toBe(false);
  });
});

describe("describePracticeGrid", () => {
  it("names what a grid brings", () => {
    expect(describePracticeGrid(DEFAULT_GRID, "DA", "EN")).toBe(
      "Multiple choice in sentences, typing in sentences, matching, flip cards and typed flashcards, both ways.",
    );
    expect(describePracticeGrid({ ...DEFAULT_GRID, sentences: false, type: false, produce: false }, "DA", "EN")).toBe(
      "Matching and flip cards, DA → EN only.",
    );
    expect(describePracticeGrid({ ...DEFAULT_GRID, words: false, tap: false, understand: false }, "DA", "EN")).toBe(
      "Typing in sentences, EN → DA only.",
    );
  });

  it("describes every grid", () => {
    for (const grid of ALL_GRIDS) expect(describePracticeGrid(grid)).toMatch(/^[A-Z].+\.$/);
  });

  it("covers every pair", () => {
    expect(GRID_PAIRS.flat().sort()).toEqual([...GRID_CHOICES].sort());
  });
});
