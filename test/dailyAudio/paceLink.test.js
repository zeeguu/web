import { describe, it, expect } from "vitest";
import { paceSummary } from "../../src/dailyAudio/PaceLink";

const settings = (a0, repetition) => ({
  a0,
  answer_time: { value: "0", choices: [{ value: "0", label: "5–10 seconds" }] },
  repetition: { value: "0", choices: [{ value: "0", label: repetition }] },
});

describe("paceSummary", () => {
  it("above A0: the time to answer and how often the answer is said", () => {
    expect(paceSummary(settings(false, "each answer said twice"))).toBe("Pace: 5–10 s to answer, said twice");
  });

  it("at A0: the time to answer only", () => {
    expect(paceSummary(settings(true, "each new word comes back 5 times"))).toBe("Pace: 5–10 s to answer");
  });

  it("without the settings: Pace", () => {
    expect(paceSummary(null)).toBe("Pace");
  });
});
