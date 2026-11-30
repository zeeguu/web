import { describe, it, expect } from "vitest";
import { assignBookmarksToA0Exercises, buildExerciseSession } from "../../src/exercises/assignBookmarksToExercises";
import { EXTENDED_SEQUENCE_NO_AUDIO } from "../../src/exercises/exerciseSequenceTypes";
import { FAMILY_FLASHCARDS_MEANING, FAMILY_FLASHCARDS_WORD } from "../../src/exercises/exerciseFamilies";
import { rebuildRemainingSession, wordsStillToCome } from "../../src/exercises/rebuildRemainingSession";
import FlashcardMeaning from "../../src/exercises/exerciseTypes/recallTest/FlashcardMeaning";
import FlashcardWord from "../../src/exercises/exerciseTypes/recallTest/FlashcardWord";

const word = (id, level) => ({ id, from: `w${id}`, to: `t${id}`, context: `c${id}`, level });
const words = Array.from({ length: 12 }, (_, i) => word(i + 1, (i % 4) + 1));
const allFamilies = (bookmarks) =>
  buildExerciseSession(bookmarks, { baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, random: () => 0.99 });
const flashcardsOnly = (bookmarks) =>
  buildExerciseSession(bookmarks, {
    baseSequence: EXTENDED_SEQUENCE_NO_AUDIO,
    enabledFamilies: new Set([FAMILY_FLASHCARDS_MEANING, FAMILY_FLASHCARDS_WORD]),
    selfGradeFlashcards: true,
  });
const testedIds = (progression) =>
  progression.flatMap((ex) => ex.bookmarks.slice(0, ex.testedCount ?? ex.bookmarks.length).map((b) => b.id));

describe("Rebuilding the rest of a session after the practice style changes", () => {
  it("every exercise records which of its words it tests", () => {
    const session = allFamilies(words);
    expect(session.every((ex) => Number.isInteger(ex.testedCount))).toBe(true);
    expect(testedIds(session).sort((a, b) => a - b)).toEqual(words.map((w) => w.id));
  });

  it("keeps the exercises up to the current one as they are", () => {
    const session = allFamilies(words);
    const rebuilt = rebuildRemainingSession(session, 2, flashcardsOnly);
    expect(rebuilt.slice(0, 3)).toEqual(session.slice(0, 3));
  });

  it("gives the words still to come exercises under the new settings", () => {
    const session = allFamilies(words);
    const rebuilt = rebuildRemainingSession(session, 2, flashcardsOnly);
    for (const ex of rebuilt.slice(3)) {
      expect([FlashcardMeaning, FlashcardWord]).toContain(ex.type);
    }
  });

  it("still tests every word exactly once", () => {
    const session = allFamilies(words);
    for (let current = 0; current < session.length; current++) {
      const rebuilt = rebuildRemainingSession(session, current, flashcardsOnly);
      expect(testedIds(rebuilt).sort((a, b) => a - b)).toEqual(words.map((w) => w.id));
    }
  });

  it("a word shown only as another option in the current exercise still gets its own turn", () => {
    const [a, b, c, d] = [word(1, 1), word(2, 1), word(3, 1), word(4, 1)];
    const Other = () => null;
    const session = [
      { type: Other, bookmarks: [a, b, c], testedCount: 1 },
      { type: Other, bookmarks: [b], testedCount: 1 },
      { type: Other, bookmarks: [c, d], testedCount: 2 },
    ];
    expect(wordsStillToCome(session, 0).map((w) => w.id)).toEqual([2, 3, 4]);
  });

  it("ends after the current exercise when no words are left", () => {
    const session = allFamilies(words);
    const last = session.length - 1;
    expect(rebuildRemainingSession(session, last, flashcardsOnly)).toEqual(session);
  });

  it("counts only the heard word of an A0 exercise, not its two wrong meanings", () => {
    const a0 = assignBookmarksToA0Exercises(words.slice(0, 4));
    expect(wordsStillToCome(a0, -1).map((w) => w.id)).toEqual([1, 2, 3, 4]);
  });
});
