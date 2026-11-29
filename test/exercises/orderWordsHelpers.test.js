import { describe, it, expect } from "vitest";
import {
  capClueMessages,
  constructPlaceholderWordProp,
  filterPlaceholders,
  getWordById,
  getWordsFromWordProps,
  getWordsInSentence,
  initializeWordProps,
  removeEmptyTokens,
  setAllInWordsStatus,
} from "../../src/exercises/exerciseTypes/orderWords/orderWordsHelpers";

describe("orderWordsHelpers", () => {
  it("removes empty tokens and strips a leading article dash", () => {
    expect(removeEmptyTokens(["a", "", "b", ""])).toEqual(["a", "b"]);
    expect(getWordsInSentence("- Det er en kat.")).toEqual(["Det", "er", "en", "kat"]);
    expect(getWordsInSentence("Hello, world!")).toEqual(["Hello,", "world"]);
  });

  it("initializes word props and extracts words back out", () => {
    const props = initializeWordProps(["kaffe", "te", "kage"], ["kaffe", "kage"]);
    expect(props.map((p) => [p.id, p.word, p.isInSentence])).toEqual([
      [0, "kaffe", true],
      [1, "te", false],
      [2, "kage", true],
    ]);
    expect(getWordsFromWordProps(props)).toEqual(["kaffe", "te", "kage"]);
    expect(getWordById(1, props).word).toBe("te");
    expect(getWordById(99, props)).toEqual({});
  });

  it("sets statuses, creates placeholders, and filters them out", () => {
    const props = initializeWordProps(["en", "kat"], ["en", "kat"]);
    setAllInWordsStatus(props, "correct");
    expect(props.every((p) => p.status === "correct")).toBe(true);

    props[0].hasPlaceholders = true;
    const withPlaceholder = [props[0], constructPlaceholderWordProp(-1, "✎"), props[1]];
    const cleaned = filterPlaceholders(withPlaceholder, 2);
    expect(cleaned.map((w) => w.word)).toEqual(["en", "kat"]);
    expect(cleaned[0].hasPlaceholders).toBe(false);
  });

  it("caps clue messages at two plus the overflow notice", () => {
    expect(capClueMessages(["one", "two"], "more")).toEqual(["one", "two"]);
    expect(capClueMessages(["one", "two", "three"], "more")).toEqual(["one", "two", "more"]);
    expect(capClueMessages(["one", "Please look at the other errors.", "three"], "more")).toEqual([
      "one",
      "Please look at the other errors.",
    ]);
  });
});
