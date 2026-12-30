import ListenChooseMeaning from "./exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import ReadChooseMeaning from "./exerciseTypes/listenChooseMeaning/ReadChooseMeaning";
import Match from "./exerciseTypes/match/Match";
import { EXERCISE_TYPES } from "./ExerciseTypeConstants";
import { FLASHCARD_MEANING, RECALL_MEANING } from "./exerciseFamilies";
import { assignBookmarksToA0Exercises } from "./assignBookmarksToExercises";

// How many slots ahead of currentIndex a missed word reappears (3 means two
// other exercises sit in between, clearing short-term working memory without
// losing momentum; if fewer remain, it lands at the end of the session).
export const RETRY_OFFSET = 3;

// Cap automatic in-session retries per word so one stubborn word never traps
// the learner in a loop; anything still missed can be drilled from the summary.
export const MAX_RETRIES_PER_WORD = 1;

function isSingleWordExerciseFor(exercise, bookmark) {
  if (!exercise || !bookmark) return false;
  if (exercise.exerciseType === EXERCISE_TYPES.match || exercise.type === Match) return false;
  return exercise.bookmarks?.[0]?.id === bookmark.id;
}

function dedupeById(bookmarks) {
  const seen = new Set();
  const unique = [];
  for (const b of bookmarks || []) {
    if (!b || seen.has(b.id)) continue;
    seen.add(b.id);
    unique.push(b);
  }
  return unique;
}

// Guaranteed single-word exercise when an exercise type needs more words than
// are available (e.g. a word missed inside a 3-pair Match, or a 1-2 word drill).
export function buildSingleWordFallback(
  bookmark,
  { isA0 = false, audioEnabled = true, distractorPool = [], grid } = {},
) {
  if (!bookmark) return null;

  if (isA0) {
    const pool = dedupeById([bookmark, ...distractorPool]);
    const type = audioEnabled ? ListenChooseMeaning : ReadChooseMeaning;
    const exerciseType = audioEnabled ? EXERCISE_TYPES.listenChooseMeaning : EXERCISE_TYPES.readChooseMeaning;
    const [a0Exercise] = assignBookmarksToA0Exercises([bookmark], pool, type);
    if (a0Exercise) {
      return { ...a0Exercise, exerciseType, testedCount: 1 };
    }
    return {
      type: FLASHCARD_MEANING.type,
      exerciseType: FLASHCARD_MEANING.exerciseType,
      bookmarks: [bookmark],
      testedCount: 1,
    };
  }

  const card = grid && grid.tap === false ? RECALL_MEANING : FLASHCARD_MEANING;
  return {
    type: card.type,
    exerciseType: card.exerciseType,
    bookmarks: [bookmark],
    testedCount: 1,
  };
}

export function createRetryExercise(
  bookmark,
  currentExercise,
  { buildSingleWord, isA0 = false, audioEnabled = true, distractorPool = [], grid } = {},
) {
  if (!bookmark || !currentExercise) return null;
  const nextRetryCount = (currentExercise.retryCount || 0) + 1;

  if (isSingleWordExerciseFor(currentExercise, bookmark)) {
    return {
      ...currentExercise,
      testedCount: 1,
      isRetry: true,
      retryCount: nextRetryCount,
    };
  }

  // Multi-word exercise (Match): retry only the missed word on its own.
  if (isA0) {
    const combinedPool = [...(currentExercise.bookmarks || []), ...distractorPool];
    const fallback = buildSingleWordFallback(bookmark, {
      isA0: true,
      audioEnabled,
      distractorPool: combinedPool,
      grid,
    });
    return fallback
      ? { ...fallback, isRetry: true, retryCount: nextRetryCount, isDrill: currentExercise.isDrill }
      : null;
  }

  const built = buildSingleWord?.([bookmark]) || [];
  const single = built.find((ex) => isSingleWordExerciseFor(ex, bookmark));
  const chosen = single || buildSingleWordFallback(bookmark, { isA0: false, grid });
  return chosen
    ? { ...chosen, testedCount: 1, isRetry: true, retryCount: nextRetryCount, isDrill: currentExercise.isDrill }
    : null;
}

// Re-queues a missed bookmark a few slots ahead in the current progression.
// Deduplicates against retries already queued ahead and caps retries per word.
export function enqueueRetryExercise(progression, currentIndex, bookmark, options = {}) {
  if (!Array.isArray(progression) || !bookmark) return progression;
  if (currentIndex < 0 || currentIndex >= progression.length) return progression;

  const currentExercise = progression[currentIndex];
  const maxRetries = options.maxRetries ?? MAX_RETRIES_PER_WORD;
  const nextRetryCount = (currentExercise.retryCount || 0) + 1;
  if (nextRetryCount > maxRetries) return progression;

  const alreadyQueuedAhead = progression
    .slice(currentIndex + 1)
    .some((ex) => ex.isRetry && ex.bookmarks?.[0]?.id === bookmark.id);
  if (alreadyQueuedAhead) return progression;

  const retryExercise = createRetryExercise(bookmark, currentExercise, options);
  if (!retryExercise) return progression;

  const offset = options.offset ?? RETRY_OFFSET;
  const insertAt = Math.min(currentIndex + offset, progression.length);
  return [...progression.slice(0, insertAt), retryExercise, ...progression.slice(insertAt)];
}

// Removes any future queued retries for a word the learner just took out of
// practice ("I know this word", "Not worth learning", or reported).
export function removeQueuedRetriesForBookmark(progression, currentIndex, { bookmarkId, userWordId } = {}) {
  if (!Array.isArray(progression) || currentIndex < 0 || currentIndex >= progression.length) {
    return progression;
  }
  const matches = (ex) =>
    ex.isRetry &&
    ex.bookmarks?.some(
      (b) => (bookmarkId != null && b.id === bookmarkId) || (userWordId != null && b.user_word_id === userWordId),
    );
  const head = progression.slice(0, currentIndex + 1);
  const tail = progression.slice(currentIndex + 1).filter((ex) => !matches(ex));
  if (tail.length === progression.length - head.length) return progression;
  return [...head, ...tail];
}

// Builds a focused drill session for words missed in the previous session.
// Every exercise is marked isRetry: true so SRS is not double-credited, with
// retryCount: 0 so a word missed again during the drill still gets one quick retry.
export function buildMissedWordDrillSession(
  missedBookmarks,
  { distractorPool = [], buildSession, isA0 = false, audioEnabled = true, grid } = {},
) {
  const targets = dedupeById(missedBookmarks);
  if (targets.length === 0) return [];

  const pool = dedupeById([...targets, ...distractorPool]);
  let exercises = [];

  if (isA0) {
    for (const bookmark of targets) {
      const level = bookmark.level || 1;
      if (level >= 3 && buildSession) {
        const built = buildSession([bookmark]) || [];
        if (built.length > 0) {
          exercises.push(...built);
          continue;
        }
      }
      const useAudio = level <= 1 && audioEnabled;
      const fallback = buildSingleWordFallback(bookmark, {
        isA0: true,
        audioEnabled: useAudio,
        distractorPool: pool,
        grid,
      });
      if (fallback) exercises.push(fallback);
    }
  } else {
    exercises = buildSession ? buildSession(targets) || [] : [];
    const coveredIds = new Set(
      exercises.flatMap((ex) => ex.bookmarks.slice(0, ex.testedCount ?? ex.bookmarks.length).map((b) => b.id)),
    );
    for (const bookmark of targets) {
      if (!coveredIds.has(bookmark.id)) {
        const fallback = buildSingleWordFallback(bookmark, { isA0: false, grid });
        if (fallback) exercises.push(fallback);
      }
    }
  }

  return exercises.map((ex) => ({
    ...ex,
    isRetry: true,
    isDrill: true,
    retryCount: 0,
  }));
}

// Rebuilds a queued retry or drill exercise under updated mid-session settings
// (e.g. Practice Style changed or "No audio now"), preserving all tested words
// (including 3-word Matches inside a drill) and switching A0 audio retries to
// written cards when audio is turned off.
export function rebuildRetryExercise(
  bookmarks,
  retryExercise,
  { buildSession, isA0 = false, audioEnabled = true, distractorPool = [], grid } = {},
) {
  const targets = dedupeById(bookmarks);
  if (targets.length === 0) return [];

  if (retryExercise?.isDrill && (retryExercise.retryCount || 0) === 0) {
    return buildMissedWordDrillSession(targets, {
      distractorPool,
      buildSession,
      isA0,
      audioEnabled,
      grid,
    });
  }

  const meta = {
    isRetry: true,
    retryCount: retryExercise?.retryCount || 1,
    ...(retryExercise?.isDrill ? { isDrill: true } : {}),
  };

  return targets
    .map((bookmark) => {
      if (isA0) {
        const level = bookmark.level || 1;
        if (level >= 3 && buildSession) {
          const [built] = buildSession([bookmark]) || [];
          if (built) return { ...built, testedCount: 1, ...meta };
        }
        const fallback = buildSingleWordFallback(bookmark, {
          isA0: true,
          audioEnabled: level <= 1 && audioEnabled,
          distractorPool,
          grid,
        });
        return fallback ? { ...fallback, ...meta } : null;
      }

      const built = buildSession?.([bookmark]) || [];
      const single = built.find((ex) => isSingleWordExerciseFor(ex, bookmark));
      const chosen = single || buildSingleWordFallback(bookmark, { isA0: false, grid });
      return chosen ? { ...chosen, testedCount: 1, ...meta } : null;
    })
    .filter(Boolean);
}
