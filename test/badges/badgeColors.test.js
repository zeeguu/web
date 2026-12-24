import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

import { badgeColors } from "../../src/badges/badgeColors";

const root = path.resolve(__dirname, "../..");
const css = fs.readFileSync(path.join(root, "src/index.css"), "utf8");
const pictures = fs.readdirSync(path.join(root, "public/static/badges"));

describe("badgeColors", () => {
  it.each(pictures)("%s has colors of its own, defined in index.css", (picture) => {
    const { title, bar } = badgeColors(picture);
    const badge = picture.replace(".svg", "");
    expect(title).toBe(`var(--badge-${badge}-title)`);
    expect(bar).toBe(`var(--badge-${badge}-bar)`);
    // the title in light and in dark, the bar once for both
    expect(css.split(`--badge-${badge}-title:`)).toHaveLength(3);
    expect(css.split(`--badge-${badge}-bar:`)).toHaveLength(2);
  });

  it("is gold for a badge without a color, or without a picture", () => {
    const gold = { title: "var(--lesson-title-color)", bar: "var(--orange-400)" };
    expect(badgeColors("something-new.svg")).toEqual(gold);
    expect(badgeColors(null)).toEqual(gold);
  });
});
