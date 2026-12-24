import { centeringOffset } from "../../../src/exercises/utils/centeringOffset";

describe("centeringOffset", () => {
  it("splits the space left by the longest line", () => {
    expect(centeringOffset(340, [120, 240, 90])).toBe(50);
  });

  it("does not move text that fills its box", () => {
    expect(centeringOffset(340, [340])).toBe(0);
  });

  it("never moves text to the left when a word overflows", () => {
    expect(centeringOffset(340, [360])).toBe(0);
  });

  it("stays put when there is nothing to measure", () => {
    expect(centeringOffset(340, [])).toBe(0);
  });
});
