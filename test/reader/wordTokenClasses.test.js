import { describe, it, expect } from "vitest";
import {
  getMWEClasses,
  getMWEColorClass,
  getSpecialTokenClasses,
  getSplitMweMarker,
  getWordClass,
} from "../../src/reader/wordTokenClasses";

function makeWord(overrides = {}) {
  const { token = {}, ...rest } = overrides;
  return {
    id: 1,
    word: "kat",
    token: { has_space: true, ...token },
    next: null,
    prev: null,
    findMWEPartners: () => [],
    ...rest,
  };
}

describe("getSpecialTokenClasses", () => {
  it("marks Stanza numbers and punctuation", () => {
    expect(getSpecialTokenClasses(makeWord({ token: { is_like_num: true } }))).toEqual(["number"]);
    expect(getSpecialTokenClasses(makeWord({ token: { is_punct: true } }))).toEqual(["no-hover"]);
    expect(getSpecialTokenClasses(makeWord({ token: { is_like_symbol: true } }))).toEqual(["no-hover"]);
  });

  it("handles legacy NLTK punctuation and dash margins", () => {
    const word = makeWord({
      word: "—",
      token: { has_space: undefined, is_punct: true, is_left_punct: true },
    });
    expect(getSpecialTokenClasses(word)).toEqual(["punct", "no-hover", "left-punct", "no-margin"]);
  });
});

describe("getMWEColorClass", () => {
  it("returns empty string for non-separated tokens", () => {
    expect(getMWEColorClass(makeWord({ token: { mwe_group_id: "g1", mwe_is_separated: false } }), { g1: 2 })).toBe("");
  });

  it("maps separated group ids through color map and falls back to mwe-color-0", () => {
    expect(getMWEColorClass(makeWord({ token: { mwe_group_id: "g1", mwe_is_separated: true } }), { g1: 3 })).toBe(
      "mwe-color-3",
    );
    expect(
      getMWEColorClass(makeWord({ mweExpression: "slå op", token: { mwe_group_id: "g2", mwe_is_separated: true } })),
    ).toBe("mwe-color-0");
  });
});

describe("getSplitMweMarker", () => {
  it("shows marker only on the last visible word of each split part", () => {
    const tail = makeWord({ token: { mwe_group_id: "g1", mwe_is_separated: true } });
    const skipped = makeWord({ skipRender: true, next: tail, token: { mwe_group_id: "g1", mwe_is_separated: true } });
    const head = makeWord({ next: skipped, token: { mwe_group_id: "g1", mwe_is_separated: true } });

    expect(getSplitMweMarker(head, { g1: "1" })).toBeNull();
    expect(getSplitMweMarker(tail, { g1: "1" })).toBe("1");
  });
});

describe("getMWEClasses and getWordClass", () => {
  it("marks translated split heads and solution highlights", () => {
    const word = makeWord({
      id: 7,
      translation: "look up",
      token: { mwe_group_id: "g1", mwe_is_separated: true },
    });
    expect(
      getWordClass(word, {
        mweGroupsWithTranslations: new Set(["g1"]),
        mweGroupColorMap: { g1: 1 },
        highlightSolutionExpression: true,
        solutionWordIds: [7],
      }),
    ).toBe("mwe-color-1 mwe-split-head solution-hover-active");
  });

  it("marks untranslated hover hints and active partner highlight", () => {
    const word = makeWord({
      token: { mwe_group_id: "g1", mwe_is_separated: false },
      findMWEPartners: () => [{ id: 1 }, { id: 2 }],
    });
    expect(getMWEClasses(word, { highlightedMWEGroupId: "g1", loadingMWEGroupId: "g1" }).filter(Boolean)).toEqual([
      "mwe-hover-hint",
      "mwe-loading",
      "mwe-hover-active",
    ]);
  });
});
