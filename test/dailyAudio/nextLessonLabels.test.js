import { describe, it, expect } from "vitest";
import { aboutLabel, vocabularyDetail } from "../../src/dailyAudio/nextLessonLabels";

describe("aboutLabel", () => {
  it("names a situation from the A0 list with its emoji for an A0 learner", () => {
    expect(aboutLabel("situation", "ordering at a café", true)).toBe("☕ At the café");
  });

  it("names a topic above A0 as typed, even when it matches an A0 situation", () => {
    expect(aboutLabel("topic", "asking the time")).toBe("asking the time");
  });

  it("says how a Vocabulary lesson is made", () => {
    const detail = vocabularyDetail("three_words_lesson", { audio_lesson_words: "3", audio_lesson_word_priority: "due" });
    expect(aboutLabel("three_words_lesson", "", false, detail)).toBe("3 words, priority to scheduled ones");
  });

  it("falls back on the type's name with no subject", () => {
    expect(aboutLabel("topic", "")).toBe("Topic");
  });
});
