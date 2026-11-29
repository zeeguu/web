import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NextLessonRow from "../../src/dailyAudio/NextLessonRow";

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
