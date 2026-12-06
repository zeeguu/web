import { describe, it, expect } from "vitest";
import { paceValue } from "../../src/dailyAudio/PaceDialog";

const settings = (a0, repetition) => ({
  a0,
  answer_time: { value: "0", choices: [{ value: "0", label: "5–10 seconds" }] },
  repetition: { value: "0", choices: [{ value: "0", label: repetition }] },
});

describe("paceValue", () => {
  it("above A0: the time to answer and how often the answer is said", () => {
    expect(paceValue(settings(false, "each answer said twice"))).toBe("5–10 s to answer, said twice");
  });

  it("at A0: the time to answer only", () => {
    expect(paceValue(settings(true, "each new word comes back 5 times"))).toBe("5–10 s to answer");
  });

  it("without the settings: null", () => {
    expect(paceValue(null)).toBeNull();
  });
});
