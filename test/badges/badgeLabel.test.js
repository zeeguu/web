import { describe, it, expect, afterAll } from "vitest";
import fs from "fs";
import path from "path";

import strings from "../../src/i18n/definitions";
import { badgeLabel } from "../../src/badges/badgeLabel";

const pictures = fs.readdirSync(path.resolve(__dirname, "../../public/static/badges"));
const language = strings.getLanguage();

describe("badgeLabel", () => {
  afterAll(() => strings.setLanguage(language));

  it.each(pictures)("%s has a label of its own", (picture) => {
    const label = badgeLabel(picture, "from the API");
    expect(label).toBeTruthy();
    expect(label).not.toBe("from the API");
  });

  it("is in the language of the interface", () => {
    strings.setLanguage("en");
    expect(badgeLabel("learned-words.svg")).toBe("Words learned");
    strings.setLanguage("da");
    expect(badgeLabel("learned-words.svg")).toBe("Lærte ord");
  });

  it("is the category's name for a badge without a label, or without a picture", () => {
    expect(badgeLabel("something-new.svg", "New kind")).toBe("New kind");
    expect(badgeLabel(null, "New kind")).toBe("New kind");
  });
});
