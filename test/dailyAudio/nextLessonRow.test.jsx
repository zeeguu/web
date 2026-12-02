import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NextLessonRow, { comingUpLabel } from "../../src/dailyAudio/NextLessonRow";

describe("NextLessonRow", () => {
  it("names a situation from the A0 list with its emoji for an A0 learner", () => {
    render(<NextLessonRow type="situation" subject="ordering at a café" a0 />);
    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Next lesson: ☕ At the café. Change");
  });

  it("names a topic above A0 as typed, even when it matches an A0 situation", () => {
    render(<NextLessonRow type="topic" subject="asking the time" />);
    expect(screen.getByRole("button").textContent).toContain("asking the time");
  });

  it("says Vocabulary for a three-words lesson", () => {
    render(<NextLessonRow type="three_words_lesson" subject="" />);
    expect(screen.getByRole("button").textContent).toContain("Vocabulary");
  });
});

describe("comingUpLabel", () => {
  const now = new Date(2026, 10, 29, 22, 30); // Sunday 29 Nov 2026, late evening

  it("says tomorrow for the next day", () => {
    expect(comingUpLabel("2026-11-30", now)).toBe("Coming up tomorrow");
  });

  it("names the weekday when it is later this week", () => {
    expect(comingUpLabel("2026-12-02", now)).toBe("Coming up Wednesday");
  });

  it("says next when there is no date, or it is not within the week", () => {
    expect(comingUpLabel(null, now)).toBe("Coming up next");
    expect(comingUpLabel("2026-11-29", now)).toBe("Coming up next");
    expect(comingUpLabel("2026-12-10", now)).toBe("Coming up next");
  });
});
