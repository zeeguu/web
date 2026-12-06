import { describe, it, expect } from "vitest";
import { suggestionsFor, STARTER_SITUATIONS, STARTER_TOPICS } from "../../src/dailyAudio/starterSubjects";

describe("suggestionsFor", () => {
  it("situations: the API's suggestions when it has any", () => {
    expect(suggestionsFor("situation", ["at the pharmacy"])).toEqual(["at the pharmacy"]);
  });

  it("situations: the starters before the API has any", () => {
    expect(suggestionsFor("situation", [])).toEqual(STARTER_SITUATIONS);
    expect(suggestionsFor("situation", undefined)).toEqual(STARTER_SITUATIONS);
  });

  it("topics: always the starters, the API suggests none", () => {
    expect(suggestionsFor("topic", ["at the pharmacy"])).toEqual(STARTER_TOPICS);
  });
});
