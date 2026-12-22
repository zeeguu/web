import { describe, it, expect } from "vitest";
import exerciseUrl from "../../../src/exercises/utils/exerciseUrl";
import { EXERCISE_TYPES } from "../../../src/exercises/ExerciseTypeConstants";
import { WEB_URL } from "../../../src/config";

const A = { id: 1 };
const B = { id: 2 };

describe("exerciseUrl", () => {
  it("links to the selected word", () => {
    expect(exerciseUrl(EXERCISE_TYPES.translateL2toL1, [A, B], B)).toBe(`${WEB_URL}/exercise/TranslateL2toL1/2`);
  });

  it("lists every word of an exercise over several words", () => {
    expect(exerciseUrl(EXERCISE_TYPES.match, [A, B], A)).toBe(`${WEB_URL}/exercise/Match/1,2`);
  });

  it("is empty until there is an exercise to link to", () => {
    expect(exerciseUrl(undefined, [A], A)).toBe("");
    expect(exerciseUrl(EXERCISE_TYPES.translateL2toL1, undefined, null)).toBe("");
  });
});
