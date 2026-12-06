import { describe, it, expect } from "vitest";
import { aboutLabel, comingUpLabel, vocabularyDetail } from "../../src/dailyAudio/nextLessonLabels";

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
