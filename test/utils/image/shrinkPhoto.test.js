import { describe, expect, it } from "vitest";
import { shrunkSize, MAX_PHOTO_SIDE } from "../../../src/utils/image/shrinkPhoto";

describe("shrunkSize", () => {
  it("brings an iPhone photo's long side down to the maximum", () => {
    expect(shrunkSize(4032, 3024)).toEqual({ width: MAX_PHOTO_SIDE, height: 1200 });
  });

  it("does the same for a portrait photo", () => {
    expect(shrunkSize(3024, 4032)).toEqual({ width: 1200, height: MAX_PHOTO_SIDE });
  });

  it("never enlarges a small photo", () => {
    expect(shrunkSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
