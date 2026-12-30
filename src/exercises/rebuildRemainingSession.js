// After the practice style changes mid-session: the exercises up to and
// including the current one stay as they are, and the words whose turn is
// still to come get exercises again under the new settings. With
// replaceCurrent -- the one on screen is not answered yet and the new settings
// rule it out -- its words get a new exercise too, in its place.
//
// A word is tested in exactly one exercise of a session; it can also appear
// earlier as one of the other options in someone else's exercise. So the
// words still to come are the tested ones of the later exercises.
export function wordsStillToCome(progression, currentIndex) {
  const words = [];
  for (const exercise of progression.slice(currentIndex + 1)) {
    const testedCount = exercise.testedCount ?? exercise.bookmarks.length;
    words.push(...exercise.bookmarks.slice(0, testedCount));
  }
  return words;
}

function retryMetadata(exercise) {
  if (!exercise?.isRetry) return null;
  const meta = { isRetry: true, retryCount: exercise.retryCount || 0 };
  if (exercise.isDrill) meta.isDrill = true;
  return meta;
}

function rebuildSingleRetry(retryExercise, buildSession, buildRetry) {
  const meta = retryMetadata(retryExercise);
  const testedCount = retryExercise.testedCount ?? retryExercise.bookmarks?.length ?? 0;
  const bookmarks = (retryExercise.bookmarks || []).slice(0, testedCount);
  if (bookmarks.length === 0) return [retryExercise];

  if (buildRetry) {
    const rebuilt = buildRetry(bookmarks, retryExercise) || [];
    if (rebuilt.length > 0) {
      return rebuilt.map((ex) => ({ ...ex, ...meta }));
    }
    return [retryExercise];
  }

  const rebuilt = buildSession(bookmarks) || [];
  if (rebuilt.length > 0) {
    return rebuilt.map((ex) => ({ ...ex, ...meta }));
  }
  return [retryExercise];
}

export function rebuildRemainingSession(
  progression,
  currentIndex,
  buildSession,
  { replaceCurrent = false, buildRetry } = {},
) {
  const current = progression[currentIndex];
  const currentMeta = retryMetadata(current);

  if (replaceCurrent) {
    const kept = progression.slice(0, currentIndex);
    const tail = progression.slice(currentIndex);
    const hasRetries = tail.some((ex) => ex.isRetry);
    if (!hasRetries) {
      const rebuilt = [...kept, ...buildSession(wordsStillToCome(progression, currentIndex - 1))];
      // Should none of its words find an exercise, the one on screen stays.
      if (rebuilt.length > currentIndex) return rebuilt;
    } else {
      const rebuiltTail = rebuildTailWithRetries(tail, buildSession, buildRetry);
      if (rebuiltTail.length > 0) {
        if (currentMeta && !rebuiltTail[0].isRetry) {
          rebuiltTail[0] = { ...rebuiltTail[0], ...currentMeta };
        }
        return [...kept, ...rebuiltTail];
      }
    }
  }

  const kept = progression.slice(0, currentIndex + 1);
  const tail = progression.slice(currentIndex + 1);
  if (tail.length === 0) return kept;

  if (!tail.some((ex) => ex.isRetry)) {
    const words = wordsStillToCome(progression, currentIndex);
    if (words.length === 0) return kept;
    return [...kept, ...buildSession(words)];
  }

  return [...kept, ...rebuildTailWithRetries(tail, buildSession, buildRetry)];
}

function rebuildTailWithRetries(tail, buildSession, buildRetry) {
  const normalWords = [];
  const retrySlots = [];
  tail.forEach((ex, offset) => {
    if (ex.isRetry) {
      retrySlots.push({ offset, exercise: ex });
    } else {
      const testedCount = ex.testedCount ?? ex.bookmarks.length;
      normalWords.push(...ex.bookmarks.slice(0, testedCount));
    }
  });

  const result = normalWords.length > 0 ? [...buildSession(normalWords)] : [];
  let extraInserted = 0;
  for (const { offset, exercise } of retrySlots) {
    const rebuiltRetries = rebuildSingleRetry(exercise, buildSession, buildRetry);
    const insertAt = Math.min(offset + extraInserted, result.length);
    result.splice(insertAt, 0, ...rebuiltRetries);
    extraInserted += rebuiltRetries.length - 1;
  }
  return result;
}
