import { describe, expect, it } from "vitest";
import { learnerMovedOn } from "../../src/translate/photoText";

describe("learnerMovedOn", () => {
  const atStart = { searchWord: "", direction: "toNative" };

  it("is false while the learner waits", () => {
    expect(learnerMovedOn(atStart, { ...atStart })).toBe(false);
  });

  it("is true once they typed something else", () => {
    expect(learnerMovedOn(atStart, { ...atStart, searchWord: "hej" })).toBe(true);
  });

  it("is true once they swapped the direction", () => {
    expect(learnerMovedOn(atStart, { ...atStart, direction: "toLearned" })).toBe(true);
  });
});
