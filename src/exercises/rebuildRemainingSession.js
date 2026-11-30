// After the practice style changes mid-session: the exercises up to and
// including the current one stay as they are, and the words whose turn is
// still to come get exercises again under the new settings.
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

export function rebuildRemainingSession(progression, currentIndex, buildSession) {
  const kept = progression.slice(0, currentIndex + 1);
  const words = wordsStillToCome(progression, currentIndex);
  if (words.length === 0) return kept;
  return [...kept, ...buildSession(words)];
}
