import { describe, it, expect } from "vitest";
import {
  highlightTargetWord,
  getTranslationKey,
  isValidTranslation,
  filterTranslations,
} from "../../src/translate/translateHelpers";

describe("translateHelpers", () => {
  describe("getTranslationKey", () => {
    it("lowercases the translation", () => {
      expect(getTranslationKey("Hund")).toBe("hund");
      expect(getTranslationKey("GOD MORGEN")).toBe("god morgen");
    });
  });

  describe("isValidTranslation", () => {
    it("rejects empty or falsy translations", () => {
      expect(isValidTranslation("", "house")).toBe(false);
      expect(isValidTranslation(null, "house")).toBe(false);
      expect(isValidTranslation(undefined, "house")).toBe(false);
    });

    it("rejects translations that echo the input case-insensitively", () => {
      expect(isValidTranslation("house", "house")).toBe(false);
      expect(isValidTranslation("House", "house")).toBe(false);
    });

    it("rejects single-letter translations", () => {
      expect(isValidTranslation("a", "house")).toBe(false);
      expect(isValidTranslation("x", "word")).toBe(false);
    });

    it("accepts normal distinct translations", () => {
      expect(isValidTranslation("hus", "house")).toBe(true);
      expect(isValidTranslation("at gå ud", "to go out")).toBe(true);
    });
  });

  describe("filterTranslations", () => {
    it("returns an empty array when data or translations are missing", () => {
      expect(filterTranslations(null, "house")).toEqual([]);
      expect(filterTranslations({}, "house")).toEqual([]);
    });

    it("filters out overly long, duplicate, echoed, and single-letter translations", () => {
      const data = {
        translations: [
          { translation: "hus" },
          { translation: "Hus" }, // duplicate case-insensitive
          { translation: "house" }, // echoes input
          { translation: "h" }, // single letter
          { translation: "x".repeat(101) }, // > 100 chars
          { translation: "bolig" },
        ],
      };

      expect(filterTranslations(data, "house")).toEqual([
        { translation: "hus" },
        { translation: "bolig" },
      ]);
    });
  });

  describe("highlightTargetWord", () => {
    it("returns the original sentence if sentence or targetWord is missing", () => {
      expect(highlightTargetWord("", "hus")).toBe("");
      expect(highlightTargetWord("Et stort hus.", "")).toBe("Et stort hus.");
      expect(highlightTargetWord(null, "hus")).toBe(null);
    });

    it("wraps matching words and inflections in highlighted spans", () => {
      const parts = highlightTargetWord("Jeg køber huset i morgen.", "hus");
      const highlighted = parts.filter((p) => typeof p === "object" && p !== null);
      expect(highlighted).toHaveLength(1);
      expect(highlighted[0].props.children).toBe("huset");
    });

    it("highlights multiple words in multi-word expressions", () => {
      const parts = highlightTargetWord("Vi skal give op nu.", "give op");
      const highlighted = parts.filter((p) => typeof p === "object" && p !== null);
      expect(highlighted.map((el) => el.props.children)).toEqual(["give", "op"]);
    });
  });
});
