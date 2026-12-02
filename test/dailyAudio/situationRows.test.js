import { describe, it, expect } from "vitest";

import { findRow, lessonCountText, situationLabel, situationRows } from "../../src/dailyAudio/situationRows";

const had = (raw, lessons = 1, canonical = raw, lesson_type = "situation") => ({
  raw_suggestion: raw,
  canonical_suggestion: canonical,
  lesson_type,
  lessons,
});

describe("situationLabel", () => {
  it("is the learner's wording with the first letter capitalized", () => {
    expect(situationLabel("two volley team mates, a setter an an outside hitter")).toBe(
      "Two volley team mates, a setter an an outside hitter",
    );
  });

  it("keeps the rest as typed, and tidies the spaces", () => {
    expect(situationLabel("  at the  DMV ")).toBe("At the DMV");
  });
});

describe("lessonCountText", () => {
  it("counts from two lessons up", () => {
    expect(lessonCountText(5)).toBe("5 lessons");
    expect(lessonCountText(2)).toBe("2 lessons");
  });

  it("says nothing for one or none", () => {
    expect(lessonCountText(1)).toBeNull();
    expect(lessonCountText(0)).toBeNull();
  });
});

describe("situationRows", () => {
  it("lists the suggested ones, then the ones had, most recent first", () => {
    const rows = situationRows(["at the pharmacy"], [had("at the doctor's", 3), had("a job interview")]);
    expect(rows.map((r) => r.label)).toEqual(["At the pharmacy", "At the doctor's", "A job interview"]);
  });

  it("saves the learner's own wording, not the label", () => {
    expect(situationRows([], [had("ordering at a café", 2, "ordering at café")])[0]).toMatchObject({
      label: "Ordering at a café",
      value: "ordering at a café",
    });
  });

  it("merges the ones whose labels match, adding up their lessons", () => {
    const rows = situationRows([], [had("Ordering coffee", 7), had("ordering coffee ", 2, "coffee")]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ label: "Ordering coffee", value: "Ordering coffee", lessons: 9 });
    expect(rows[0].values).toEqual(["Ordering coffee", "ordering coffee "]);
  });

  it("merges the ones the API canonicalized the same", () => {
    const rows = situationRows([], [had("Ordering a coffee", 6, "ordering coffee"), had("ordering coffee", 7)]);
    expect(rows.map((r) => [r.label, r.lessons])).toEqual([["Ordering a coffee", 13]]);
  });

  it("merges a suggestion with a situation had, and saves the wording they had lessons in", () => {
    const rows = situationRows(["at the bakery"], [had("At the bakery", 2)]);
    expect(rows.map((r) => [r.value, r.lessons])).toEqual([["At the bakery", 2]]);
  });

  it("leaves out topics, and everything from an API without lesson_type", () => {
    expect(situationRows([], [had("football", 2, "football", "topic")])).toEqual([]);
    expect(situationRows([], [{ raw_suggestion: "football", lessons: 2 }])).toEqual([]);
  });

  it("goes by the canonical wording where the learner's is missing, and skips one with neither", () => {
    const rows = situationRows([], [had(null, 1, "at the bank"), had(null, 1, null)]);
    expect(rows.map((r) => r.value)).toEqual(["at the bank"]);
  });
});

describe("findRow", () => {
  it("finds the row of any wording merged into it, whatever the case", () => {
    const rows = situationRows([], [had("Ordering a coffee", 6, "ordering coffee"), had("ordering coffee", 7)]);
    expect(findRow(rows, "ORDERING COFFEE")).toBe(rows[0]);
    expect(findRow(rows, "at the bank")).toBeNull();
    expect(findRow(rows, "")).toBeNull();
  });
});
