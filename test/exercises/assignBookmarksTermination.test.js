import { describe, it, expect } from "vitest";
import { assignBookmarksToExercises } from "../../src/exercises/assignBookmarksToExercises";

// An exercise that needs three words with different sentences and meanings.
const Needs3 = { type: () => null, exerciseType: "Needs3", requiredBookmarks: 3, testedBookmarks: 1, level: 1 };
const word = (id, context) => ({ id, from: `w${id}`, to: `t${id}`, context, level: 1 });

describe("Assigning words when no exercise fits them", () => {
  it("ends, instead of looping forever, when the words share a sentence", () => {
    const words = [word(1, "same"), word(2, "same"), word(3, "same")];
    const session = assignBookmarksToExercises(words, [Needs3]);
    expect(Array.isArray(session)).toBe(true);
  }, 2000);

  it("ends when fewer words are left than any exercise needs", () => {
    const words = [word(1, "a"), word(2, "b")];
    const session = assignBookmarksToExercises(words, [Needs3]);
    expect(session).toEqual([]);
  }, 2000);
});
