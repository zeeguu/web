import { describe, it, expect } from "vitest";
import {
  RETRY_OFFSET,
  MAX_RETRIES_PER_WORD,
  enqueueRetryExercise,
  removeQueuedRetriesForBookmark,
  buildMissedWordDrillSession,
  rebuildRetryExercise,
} from "../../src/exercises/retryQueue";
import { buildExerciseSession } from "../../src/exercises/assignBookmarksToExercises";
import { EXTENDED_SEQUENCE_NO_AUDIO } from "../../src/exercises/exerciseSequenceTypes";
import { DEFAULT_GRID } from "../../src/exercises/practiceGrid";
import { EXERCISE_TYPES } from "../../src/exercises/ExerciseTypeConstants";
import Match from "../../src/exercises/exerciseTypes/match/Match";
import ListenChooseMeaning from "../../src/exercises/exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import ReadChooseMeaning from "../../src/exercises/exerciseTypes/listenChooseMeaning/ReadChooseMeaning";
import FlashcardMeaning from "../../src/exercises/exerciseTypes/recallTest/FlashcardMeaning";
import RecallMeaning from "../../src/exercises/exerciseTypes/recallTest/RecallMeaning";

const word = (id, level = 1) => ({
  id,
  user_word_id: id * 10,
  from: `w${id}`,
  to: `t${id}`,
  context: `ctx ${id}`,
  level,
});

const DummyExercise = () => null;
const singleExercise = (b, extra = {}) => ({
  type: DummyExercise,
  exerciseType: EXERCISE_TYPES.multipleChoice,
  bookmarks: [b],
  testedCount: 1,
  ...extra,
});

describe("enqueueRetryExercise", () => {
  it("inserts a retry RETRY_OFFSET slots ahead (two exercises in between)", () => {
    const words = [1, 2, 3, 4, 5].map((id) => word(id));
    const progression = words.map((b) => singleExercise(b));

    const updated = enqueueRetryExercise(progression, 0, words[0]);

    expect(updated).toHaveLength(6);
    expect(updated.map((ex) => ex.bookmarks[0].id)).toEqual([1, 2, 3, 1, 4, 5]);
    expect(updated[RETRY_OFFSET]).toMatchObject({
      isRetry: true,
      retryCount: 1,
      testedCount: 1,
    });
  });

  it("appends at the end when fewer than RETRY_OFFSET exercises remain", () => {
    const words = [1, 2].map((id) => word(id));
    const progression = words.map((b) => singleExercise(b));

    const updated = enqueueRetryExercise(progression, 1, words[1]);

    expect(updated.map((ex) => ex.bookmarks[0].id)).toEqual([1, 2, 2]);
    expect(updated[2]).toMatchObject({ isRetry: true, retryCount: 1 });
  });

  it("deduplicates repeated misses on the same exercise (e.g. wrong pick + Show solution)", () => {
    const words = [1, 2, 3, 4].map((id) => word(id));
    const progression = words.map((b) => singleExercise(b));

    const once = enqueueRetryExercise(progression, 0, words[0]);
    const twice = enqueueRetryExercise(once, 0, words[0]);

    expect(twice).toBe(once);
    expect(twice.filter((ex) => ex.isRetry && ex.bookmarks[0].id === 1)).toHaveLength(1);
  });

  it("stops re-queuing once a word reaches MAX_RETRIES_PER_WORD", () => {
    const words = [1, 2, 3, 4].map((id) => word(id));
    const progression = words.map((b) => singleExercise(b));

    const afterFirstMiss = enqueueRetryExercise(progression, 0, words[0]);
    expect(afterFirstMiss[RETRY_OFFSET].retryCount).toBe(MAX_RETRIES_PER_WORD);

    // Missing the retry card itself does not insert another retry.
    const afterRetryMiss = enqueueRetryExercise(afterFirstMiss, RETRY_OFFSET, words[0]);
    expect(afterRetryMiss).toBe(afterFirstMiss);
  });

  it("turns a word missed inside Match into a single-word retry (non-A0)", () => {
    const [a, b, c, d] = [1, 2, 3, 4].map((id) => word(id, 2));
    const progression = [
      { type: Match, exerciseType: EXERCISE_TYPES.match, bookmarks: [a, b, c], testedCount: 3 },
      singleExercise(d),
    ];

    const updated = enqueueRetryExercise(progression, 0, b, {
      buildSingleWord: (bs) =>
        buildExerciseSession(bs, { baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, random: () => 0.99 }),
    });

    expect(updated).toHaveLength(3);
    const retry = updated[2];
    expect(retry.isRetry).toBe(true);
    expect(retry.type).not.toBe(Match);
    expect(retry.bookmarks[0].id).toBe(b.id);
    expect(retry.testedCount).toBe(1);
  });

  it("turns a word missed inside Match into Listen/ReadChooseMeaning for A0 learners", () => {
    const [a, b, c] = [1, 2, 3].map((id) => word(id, 2));
    const progression = [
      { type: Match, exerciseType: EXERCISE_TYPES.match, bookmarks: [a, b, c], testedCount: 3 },
    ];

    const updatedAudio = enqueueRetryExercise(progression, 0, b, { isA0: true, audioEnabled: true });
    expect(updatedAudio[1].type).toBe(ListenChooseMeaning);
    expect(updatedAudio[1].bookmarks[0].id).toBe(b.id);
    expect(updatedAudio[1].isRetry).toBe(true);

    const updatedNoAudio = enqueueRetryExercise(progression, 0, b, { isA0: true, audioEnabled: false });
    expect(updatedNoAudio[1].type).toBe(ReadChooseMeaning);
    expect(updatedNoAudio[1].bookmarks[0].id).toBe(b.id);
  });
});

describe("removeQueuedRetriesForBookmark", () => {
  it("drops future retries for a removed or reported word without touching current or other retries", () => {
    const [a, b, c] = [1, 2, 3].map((id) => word(id));
    let progression = [singleExercise(a), singleExercise(b), singleExercise(c)];
    progression = enqueueRetryExercise(progression, 0, a);
    progression = enqueueRetryExercise(progression, 1, b);

    const cleaned = removeQueuedRetriesForBookmark(progression, 1, { bookmarkId: a.id });

    expect(cleaned.some((ex, idx) => idx > 1 && ex.isRetry && ex.bookmarks[0].id === a.id)).toBe(false);
    expect(cleaned.some((ex, idx) => idx > 1 && ex.isRetry && ex.bookmarks[0].id === b.id)).toBe(true);
  });

  it("matches by userWordId when bookmarkId is not passed", () => {
    const [a, b] = [1, 2].map((id) => word(id));
    const progression = enqueueRetryExercise([singleExercise(a), singleExercise(b)], 0, a);

    const cleaned = removeQueuedRetriesForBookmark(progression, 0, { userWordId: a.user_word_id });
    expect(cleaned).toHaveLength(2);
  });
});

describe("buildMissedWordDrillSession", () => {
  it("marks every drill exercise isRetry=true, isDrill=true, retryCount=0", () => {
    const missed = [word(1, 2), word(2, 3)];
    const drill = buildMissedWordDrillSession(missed, {
      buildSession: (bs) =>
        buildExerciseSession(bs, { baseSequence: EXTENDED_SEQUENCE_NO_AUDIO, random: () => 0.99 }),
    });

    expect(drill).toHaveLength(2);
    for (const ex of drill) {
      expect(ex.isRetry).toBe(true);
      expect(ex.isDrill).toBe(true);
      expect(ex.retryCount).toBe(0);
    }
    // Missing inside the drill still allows one quick retry.
    const afterDrillMiss = enqueueRetryExercise(drill, 0, drill[0].bookmarks[0]);
    expect(afterDrillMiss).toHaveLength(3);
    expect(afterDrillMiss[2]).toMatchObject({ isRetry: true, isDrill: true, retryCount: 1 });
  });

  it("handles a single missed word for an A0 learner using the session distractor pool", () => {
    const missed = [word(1, 1)];
    const pool = [word(1, 1), word(2, 1), word(3, 1)];

    const drill = buildMissedWordDrillSession(missed, {
      distractorPool: pool,
      isA0: true,
      audioEnabled: true,
    });

    expect(drill).toHaveLength(1);
    expect(drill[0].type).toBe(ListenChooseMeaning);
    expect(drill[0].bookmarks[0].id).toBe(1);
    expect(drill[0].bookmarks).toHaveLength(3);
    expect(drill[0].isRetry).toBe(true);
  });

  it("falls back to FlashcardMeaning for A0 when fewer than 3 distinct meanings exist in the pool", () => {
    const missed = [word(1, 1)];

    const drill = buildMissedWordDrillSession(missed, {
      distractorPool: missed,
      isA0: true,
      audioEnabled: true,
    });

    expect(drill).toHaveLength(1);
    expect(drill[0].type).toBe(FlashcardMeaning);
    expect(drill[0].bookmarks[0].id).toBe(1);
    expect(drill[0].isRetry).toBe(true);
  });

  it("falls back to a single-word card for non-A0 if buildSession leaves a missed word uncovered", () => {
    const missed = [word(1, 1)];

    const drillTap = buildMissedWordDrillSession(missed, {
      buildSession: () => [],
      grid: DEFAULT_GRID,
    });
    expect(drillTap[0].type).toBe(FlashcardMeaning);

    const drillTypeOnly = buildMissedWordDrillSession(missed, {
      buildSession: () => [],
      grid: { ...DEFAULT_GRID, tap: false },
    });
    expect(drillTypeOnly[0].type).toBe(RecallMeaning);
  });
});

describe("rebuildRetryExercise", () => {
  it("converts an A0 ListenChooseMeaning retry to ReadChooseMeaning when audio is turned off", () => {
    const pool = [word(1, 1), word(2, 1), word(3, 1)];
    const audioRetry = {
      type: ListenChooseMeaning,
      exerciseType: EXERCISE_TYPES.listenChooseMeaning,
      bookmarks: pool,
      testedCount: 1,
      isRetry: true,
      retryCount: 1,
    };

    const rebuilt = rebuildRetryExercise([pool[0]], audioRetry, {
      isA0: true,
      audioEnabled: false,
      distractorPool: pool,
    });

    expect(rebuilt).toHaveLength(1);
    expect(rebuilt[0].type).toBe(ReadChooseMeaning);
    expect(rebuilt[0].bookmarks[0].id).toBe(1);
    expect(rebuilt[0].isRetry).toBe(true);
    expect(rebuilt[0].retryCount).toBe(1);
  });

  it("preserves all 3 words of a Match inside a drill when Practice Style switches off Match", () => {
    const three = [word(1, 2), word(2, 2), word(3, 2)];
    const matchDrill = {
      type: Match,
      exerciseType: EXERCISE_TYPES.match,
      bookmarks: three,
      testedCount: 3,
      isRetry: true,
      isDrill: true,
      retryCount: 0,
    };

    const rebuilt = rebuildRetryExercise(three, matchDrill, {
      buildSession: (bs) =>
        buildExerciseSession(bs, {
          baseSequence: EXTENDED_SEQUENCE_NO_AUDIO,
          grid: { ...DEFAULT_GRID, sentences: false, tap: false },
        }),
      grid: { ...DEFAULT_GRID, sentences: false, tap: false },
    });

    expect(rebuilt).toHaveLength(3);
    expect(rebuilt.map((ex) => ex.bookmarks[0].id).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(rebuilt.every((ex) => ex.isRetry && ex.isDrill && ex.retryCount === 0)).toBe(true);
  });
});
