import { describe, it, expect } from "vitest";
import { assignBookmarksToA0Exercises, buildExerciseSession } from "../../src/exercises/assignBookmarksToExercises";
import { EXTENDED_SEQUENCE_NO_AUDIO } from "../../src/exercises/exerciseSequenceTypes";
import { DEFAULT_GRID } from "../../src/exercises/practiceGrid";
import { rebuildRemainingSession, wordsStillToCome } from "../../src/exercises/rebuildRemainingSession";
import RecallMeaning from "../../src/exercises/exerciseTypes/recallTest/RecallMeaning";
import RecallWord from "../../src/exercises/exerciseTypes/recallTest/RecallWord";

const word = (id, level) => ({ id, from: `w${id}`, to: `t${id}`, context: `c${id}`, level });
const words = Array.from({ length: 12 }, (_, i) => word(i + 1, (i % 4) + 1));
const allFamilies = (bookmarks) =>
  buildExerciseSession(bookmarks, { baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, random: () => 0.99 });
const typedFlashcardsOnly = (bookmarks) =>
  buildExerciseSession(bookmarks, {
    baseSequence: EXTENDED_SEQUENCE_NO_AUDIO,
    grid: { ...DEFAULT_GRID, sentences: false, tap: false },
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
    const rebuilt = rebuildRemainingSession(session, 2, typedFlashcardsOnly);
    expect(rebuilt.slice(0, 3)).toEqual(session.slice(0, 3));
  });

  it("gives the words still to come exercises under the new settings", () => {
    const session = allFamilies(words);
    const rebuilt = rebuildRemainingSession(session, 2, typedFlashcardsOnly);
    for (const ex of rebuilt.slice(3)) {
      expect([RecallMeaning, RecallWord]).toContain(ex.type);
    }
  });

  it("still tests every word exactly once", () => {
    const session = allFamilies(words);
    for (let current = 0; current < session.length; current++) {
      const rebuilt = rebuildRemainingSession(session, current, typedFlashcardsOnly);
      expect(testedIds(rebuilt).sort((a, b) => a - b)).toEqual(words.map((w) => w.id));
    }
  });

  it("replaces the exercise on screen too, when asked, giving its words a new one", () => {
    const session = allFamilies(words);
    const rebuilt = rebuildRemainingSession(session, 2, typedFlashcardsOnly, { replaceCurrent: true });
    expect(rebuilt.slice(0, 2)).toEqual(session.slice(0, 2));
    expect([RecallMeaning, RecallWord]).toContain(rebuilt[2].type);
    expect(testedIds(rebuilt).sort((a, b) => a - b)).toEqual(words.map((w) => w.id));
  });

  it("keeps the exercise on screen when its words would find no new one", () => {
    const session = allFamilies(words);
    const nothing = () => [];
    expect(rebuildRemainingSession(session, 2, nothing, { replaceCurrent: true }).slice(0, 3)).toEqual(
      session.slice(0, 3),
    );
  });

  it("records each exercise's type, so a change can tell whether it still fits", () => {
    expect(allFamilies(words).every((ex) => typeof ex.exerciseType === "string")).toBe(true);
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
    expect(rebuildRemainingSession(session, last, typedFlashcardsOnly)).toEqual(session);
  });

  it("counts only the heard word of an A0 exercise, not its two wrong meanings", () => {
    const a0 = assignBookmarksToA0Exercises(words.slice(0, 4));
    expect(wordsStillToCome(a0, -1).map((w) => w.id)).toEqual([1, 2, 3, 4]);
  });

  it("preserves isRetry and retryCount on queued retry cards when the practice style changes", () => {
    const base = allFamilies(words.slice(0, 4));
    const retryCard = { ...base[0], testedCount: 1, isRetry: true, retryCount: 1 };
    const withRetry = [base[0], base[1], retryCard, ...base.slice(2)];

    const rebuilt = rebuildRemainingSession(withRetry, 0, typedFlashcardsOnly);

    const retries = rebuilt.slice(1).filter((ex) => ex.isRetry);
    expect(retries).toHaveLength(1);
    expect(retries[0].bookmarks[0].id).toBe(base[0].bookmarks[0].id);
    expect(retries[0].retryCount).toBe(1);
    expect([RecallMeaning, RecallWord]).toContain(retries[0].type);
  });

  it("keeps every tested bookmark when rebuilding a multi-word drill Match via buildRetry", () => {
    const four = words.slice(0, 4);
    const current = { type: RecallMeaning, bookmarks: [four[0]], testedCount: 1, isRetry: true, isDrill: true, retryCount: 0 };
    const matchCard = { type: RecallMeaning, bookmarks: four.slice(1), testedCount: 3, isRetry: true, isDrill: true, retryCount: 0 };

    const rebuilt = rebuildRemainingSession([current, matchCard], 0, typedFlashcardsOnly, {
      buildRetry: (bs) => typedFlashcardsOnly(bs),
    });

    expect(rebuilt).toHaveLength(4);
    expect(testedIds(rebuilt).sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    expect(rebuilt.every((ex) => ex.isRetry && ex.isDrill)).toBe(true);
  });
});
