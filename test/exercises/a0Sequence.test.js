import { describe, it, expect } from "vitest";
import { assignBookmarksToA0Exercises, buildA0ExerciseSession } from "../../src/exercises/assignBookmarksToExercises";
import ListenChooseMeaning from "../../src/exercises/exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import ReadChooseMeaning from "../../src/exercises/exerciseTypes/listenChooseMeaning/ReadChooseMeaning";
import Match from "../../src/exercises/exerciseTypes/match/Match";

// A0 learners meet their words by ear: at level 1 every word gets "listen and
// choose what it means", never an exercise where they read or type the word.
// Each word its own spoken form: the same spoken word is never a wrong option.
const word = (id, to, context = "En kaffe, tak.") => ({ id, from: `w${id}`, to, context, level: 1 });

describe("A0 exercises", () => {
  it("give every word a listening exercise, even when they share a dialogue line", () => {
    const words = [word(1, "coffee"), word(2, "thanks"), word(3, "a"), word(4, "hello", "Hej!")];
    const session = assignBookmarksToA0Exercises(words);
    expect(session.map((e) => e.bookmarks[0].id)).toEqual([1, 2, 3, 4]);
    for (const exercise of session) {
      expect(exercise.type).toBe(ListenChooseMeaning);
      expect(new Set(exercise.bookmarks.map((b) => b.to)).size).toBe(3);
    }
  });

  it("wait when there are not two other meanings to choose among", () => {
    expect(assignBookmarksToA0Exercises([word(1, "coffee"), word(2, "thanks")])).toEqual([]);
    // Two words, one meaning: still only two different meanings in the session.
    expect(assignBookmarksToA0Exercises([word(1, "coffee"), word(2, "coffee"), word(3, "thanks")])).toEqual([]);
  });
});

describe("A0 exercise meanings", () => {
  it("treat meanings that differ only in punctuation or case as one", () => {
    const words = [word(1, "coffee"), word(2, "Coffee."), word(3, "thanks"), word(4, "hello")];
    for (const exercise of assignBookmarksToA0Exercises(words)) {
      const shown = exercise.bookmarks.map((b) => b.to.replace(/[.]/g, "").toLowerCase());
      expect(new Set(shown).size).toBe(3);
    }
  });
});

describe("A0 exercise wrong options", () => {
  it("are never another meaning of the same word", () => {
    const words = [
      { id: 1, from: "tak", to: "thanks", context: "Tak." },
      { id: 2, from: "tak", to: "thank you", context: "Tak skal du have." },
      { id: 3, from: "kaffe", to: "coffee", context: "En kaffe." },
      { id: 4, from: "hej", to: "hello", context: "Hej!" },
    ];
    for (const exercise of assignBookmarksToA0Exercises(words)) {
      const [asked, ...wrong] = exercise.bookmarks;
      for (const option of wrong) expect(option.from).not.toBe(asked.from);
    }
  });
});

// Words at a level, each with its own word and meaning.
const atLevel = (level, ids) =>
  ids.map((id) => ({ id, from: `w${id}`, to: `m${id}`, context: "En kaffe, tak.", level }));
const testedIds = (session) => session.flatMap((e) => e.bookmarks.slice(0, e.testedCount).map((b) => b.id)).sort();
const never = () => {
  throw new Error("level 3 builder called");
};

describe("A0 sessions across levels", () => {
  it("give level-1 words (and level 0) the listening exercise, with wrong options from the whole session", () => {
    const listening = [{ ...atLevel(1, [1])[0] }, { ...atLevel(1, [2])[0], level: 0 }];
    const session = buildA0ExerciseSession([...listening, ...atLevel(3, [3, 4])], () => []);
    expect(session.map((e) => e.type)).toEqual([ListenChooseMeaning, ListenChooseMeaning]);
    expect(testedIds(session)).toEqual([1, 2]);
  });

  it("give level-2 words Match or the reading exercise, and every word one turn", () => {
    const words = atLevel(2, [1, 2, 3, 4, 5, 6, 7]);
    for (const random of [() => 0, () => 0.99]) {
      const session = buildA0ExerciseSession(words, never, random);
      expect(testedIds(session)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      for (const exercise of session) expect([Match, ReadChooseMeaning]).toContain(exercise.type);
    }
    expect(buildA0ExerciseSession(words, never, () => 0).some((e) => e.type === Match)).toBe(true);
    expect(buildA0ExerciseSession(words, never, () => 0.99).every((e) => e.type === ReadChooseMeaning)).toBe(true);
  });

  it("never put two meanings that look the same, or one word twice, in a Match", () => {
    const words = [...atLevel(2, [1, 2]), { ...atLevel(2, [3])[0], to: "M1." }, { ...atLevel(2, [4])[0], from: "w1" }];
    for (const exercise of buildA0ExerciseSession(words, never, () => 0)) {
      if (exercise.type !== Match) continue;
      const meanings = exercise.bookmarks.map((b) => b.to.replace(/[.]/g, "").toLowerCase());
      expect(new Set(meanings).size).toBe(3);
      expect(new Set(exercise.bookmarks.map((b) => b.from)).size).toBe(3);
    }
  });

  it("hand words at level 3 and above to the level-3 builder, and only those", () => {
    const handed = [];
    buildA0ExerciseSession([...atLevel(1, [1, 2, 3]), ...atLevel(3, [4]), ...atLevel(4, [5])], (words) => {
      handed.push(...words.map((w) => w.id));
      return [];
    });
    expect(handed).toEqual([4, 5]);
  });
});

describe("A0 sessions without audio", () => {
  it("give level-1 words the reading exercise: practice never needs listening", () => {
    const session = buildA0ExerciseSession(atLevel(1, [1, 2, 3]), never, Math.random, false);
    expect(session).toHaveLength(3);
    for (const exercise of session) expect(exercise.type).toBe(ReadChooseMeaning);
  });
});
