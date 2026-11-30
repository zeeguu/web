import ListenChooseMeaning from "./exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import { removePunctuation } from "../utils/text/preprocessing";
import { removeAllMatchingItemFromList } from "../utils/basic/arrays";
import shuffle from "../assorted/fisherYatesShuffle";
import {
  FLASHCARD_MEANING,
  FLASHCARD_WORD,
  RECALL_MEANING,
  RECALL_WORD,
  selectExerciseSequence,
} from "./exerciseFamilies";

function popNElementsFromList(l, n) {
  let a = [];
  for (let i = 0; i < n; i++) {
    a.push(l.shift());
  }
  return a;
}

// Optimized: Check distinctness without creating intermediate arrays
function hasDistinctContexts(bookmarks, count, startIndex = 0) {
  const seen = new Set();
  const end = Math.min(startIndex + count, bookmarks.length);
  for (let i = startIndex; i < end; i++) {
    const context = bookmarks[i].context;
    if (seen.has(context)) return false;
    seen.add(context);
  }
  return true;
}

function hasDistinctTranslations(bookmarks, count, startIndex = 0) {
  const seen = new Set();
  const end = Math.min(startIndex + count, bookmarks.length);
  for (let i = startIndex; i < end; i++) {
    const translation = bookmarks[i].to;
    if (seen.has(translation)) return false;
    seen.add(translation);
  }
  return true;
}

function groupByLevel(items) {
  return items.reduce((acc, item) => {
    const level = item.level || 1;
    if (!acc[level]) {
      acc[level] = [];
    }
    acc[level].push(item);
    return acc;
  }, {});
}

function assignBookmarks(currentBookmarks, currentExercises) {
  /*
    Attempts to assign all currentExercises given the currentBookmarks.
    if there is no exercise for these bookmarks, assign a default one.

    Does all the checks that are required to ensure quality exercises
    are generated for the Extended Sequence
  */
  // Shuffle once at the start for variation
  let possibleExercises = shuffle([...currentExercises]);
  let exerciseList = [];

  while (possibleExercises.length > 0) {
    let suitableExerciseFound = false;

    for (let i = 0; i < possibleExercises.length; i++) {
      let selectedExerciseType = possibleExercises[i];
      let requiredBookmarks = selectedExerciseType.requiredBookmarks;
      let availableBookmarks = currentBookmarks.length;

      if (
        requiredBookmarks <= availableBookmarks &&
        hasDistinctContexts(currentBookmarks, requiredBookmarks) &&
        hasDistinctTranslations(currentBookmarks, requiredBookmarks)
      ) {
        let testedBookmarks = popNElementsFromList(currentBookmarks, selectedExerciseType.testedBookmarks);
        // This is done to avoid sequences that are too small
        // We only remove the bookmarks we are testing, and then
        // we take the others as extra
        let bookmarksForExercise = testedBookmarks.concat(
          currentBookmarks.slice(0, requiredBookmarks - testedBookmarks.length),
        );
        let exercise = {
          type: selectedExerciseType.type,
          bookmarks: bookmarksForExercise,
          // The first testedCount bookmarks are the ones tested; the rest
          // only fill the exercise and get their own turn later.
          testedCount: testedBookmarks.length,
        };
        exerciseList.push(exercise);
        suitableExerciseFound = true;
        break; // Found a suitable exercise, exit the for loop
      }

      // Remove this exercise type from consideration
      possibleExercises = removeAllMatchingItemFromList(selectedExerciseType, possibleExercises);
      i--; // Adjust index since we removed an item
    }

    if (!suitableExerciseFound) {
      // Fallback to default sequence if no suitable exercises are found
      console.error("Couldn't find a sequence, resorting to default sequence.");
      // The fallback takes what it can; the words it leaves wait for another
      // session. Emptied here, or assignBookmarksToLevels would hand the same
      // words back forever.
      const fallback = assignBookmarksToDefaultSequence(currentBookmarks, currentExercises);
      currentBookmarks.splice(0);
      return fallback;
    }

    return exerciseList;
  }

  return exerciseList;
}

// When a learner disables some exercise families, a level may have no
// exercises assigned directly to it. Fall back to the nearest enabled level
// while preserving receptive (1-2) vs productive (3-4) direction where possible.
const LEVEL_FALLBACK_ORDER = {
  1: [1, 2, 3, 4],
  2: [2, 1, 3, 4],
  3: [3, 4, 2, 1],
  4: [4, 3, 2, 1],
};

function exercisesForLevel(exercisesByLevel, level) {
  for (const candidateLevel of LEVEL_FALLBACK_ORDER[level] || [level]) {
    const candidates = exercisesByLevel[candidateLevel];
    if (candidates && candidates.length > 0) return candidates;
  }
  return [];
}

function assignBookmarksToLevels(bookmarks, exerciseTypesList) {
  let exerciseSequence = [];

  let bookmarksByLevel = groupByLevel(bookmarks);
  let exercisesByLevel = groupByLevel(exerciseTypesList);

  for (let level = 1; level <= 4; level++) {
    let currentBookmarks = bookmarksByLevel[level] || [];
    let currentExercises = exercisesForLevel(exercisesByLevel, level);

    while (currentBookmarks.length > 0 && currentExercises.length > 0) {
      let assignedExercises = assignBookmarks(currentBookmarks, currentExercises);
      exerciseSequence = exerciseSequence.concat(assignedExercises);
    }
  }

  return exerciseSequence;
}

// NOTE: This has "default sequence" in the name because it is really supposed to be only used for the default sequence; it would really
// not do a good job at assigning bookmarks to the Extended sequence, e.g. ,
// because it does not have specific checks (e.g. different contexts)
// TODO: Investigate whether this can be implemented by generalizing the assignBookmarks
// and just taking another function that is testing whether a set of bookmarks match an exercise
function assignBookmarksToDefaultSequence(bookmarks, exerciseTypesList) {
  let exerciseSequence = [];
  let exerciseType_i = 0;
  let bookmark_i = 0;
  // A full round of types that all need more words than are left ends it.
  let typesTriedSinceLastFit = 0;

  while (bookmark_i < bookmarks.length && typesTriedSinceLastFit < exerciseTypesList.length) {
    let currExRequiredBookmarks = exerciseTypesList[exerciseType_i].requiredBookmarks;

    if (
      bookmark_i + currExRequiredBookmarks <= bookmarks.length &&
      hasDistinctTranslations(bookmarks, currExRequiredBookmarks, bookmark_i)
    ) {
      let exercise = {
        type: exerciseTypesList[exerciseType_i].type,
        bookmarks: bookmarks.slice(bookmark_i, bookmark_i + currExRequiredBookmarks),
        testedCount: currExRequiredBookmarks,
      };
      exerciseSequence.push(exercise);
      bookmark_i += currExRequiredBookmarks;
      typesTriedSinceLastFit = 0;
    } else {
      typesTriedSinceLastFit++;
    }
    exerciseType_i++;
    if (exerciseType_i === exerciseTypesList.length) exerciseType_i = 0;
  }
  return exerciseSequence;
}

function assignBookmarksToExercises(bookmarks, exerciseTypesList) {
  return assignBookmarksToLevels(bookmarks, exerciseTypesList);
}

/*
  For learners at A0, who know their words only by ear: every word gets
  ListenChooseMeaning (hear it, pick its meaning out of three), whatever its
  level. The two wrong meanings are those of other words in the session, with
  different meanings. A word that cannot get two -- a session of one or two
  words -- waits for a session with more. Words from one lesson often share a
  dialogue line, so contexts are not required to differ, unlike the sequences
  above: the context is only shown after the answer.
*/
// Meanings as the learner sees them on the buttons: "coffee" and "Coffee."
// are one answer, not two.
const shownMeaning = (bookmark) => removePunctuation(bookmark.to || "").trim().toLowerCase();
// The word as heard: another saved meaning of the same word ("tak" as "thanks"
// and as "thank you") is not a wrong answer to it.
const heardWord = (bookmark) => removePunctuation(bookmark.from || "").trim().toLowerCase();

function assignBookmarksToA0Exercises(bookmarks) {
  const exercises = [];
  for (const bookmark of bookmarks) {
    const meaning = shownMeaning(bookmark);
    const word = heardWord(bookmark);
    const distractors = shuffle(
      bookmarks.filter((other) => shownMeaning(other) !== meaning && heardWord(other) !== word),
    );
    const twoDifferent = [];
    for (const other of distractors) {
      if (twoDifferent.length === 2) break;
      if (!twoDifferent.some((chosen) => shownMeaning(chosen) === shownMeaning(other))) twoDifferent.push(other);
    }
    if (twoDifferent.length === 2) {
      exercises.push({ type: ListenChooseMeaning, bookmarks: [bookmark, ...twoDifferent], testedCount: 1 });
    }
  }
  return exercises;
}

/*
  Now and then, a word is tested with no help: one side of it alone, type the
  other, no context and no hint (RecallTest). It follows the levels' order:
  at levels 2 and 3 the word is shown and they give its meaning
  (RecallMeaning), at level 4 the meaning is shown and they give the word
  (RecallWord). Level 1 is left alone: the word has not been practised yet.
  Only in place of an exercise on that word alone, so no other word loses its
  turn.
*/
const RECALL_TEST_CHANCE = 1 / 6;
const RECALL_OR_FLASHCARD_TYPES = new Set([
  RECALL_MEANING.type,
  RECALL_WORD.type,
  FLASHCARD_MEANING.type,
  FLASHCARD_WORD.type,
]);

function sprinkleRecallTests(
  exercises,
  random = Math.random,
  disabledTypes = [],
  {
    meaningCard = RECALL_MEANING,
    wordCard = RECALL_WORD,
    enableMeaning = true,
    enableWord = true,
  } = {},
) {
  const byLevel = {
    2: enableMeaning ? meaningCard : null,
    3: enableMeaning ? meaningCard : null,
    4: enableWord ? wordCard : null,
  };
  return exercises.map((exercise) => {
    if (exercise.bookmarks.length !== 1) return exercise;
    if (RECALL_OR_FLASHCARD_TYPES.has(exercise.type)) return exercise;
    const recallTest = byLevel[exercise.bookmarks[0].level];
    if (!recallTest || disabledTypes.includes(recallTest.exerciseType)) return exercise;
    if (random() >= RECALL_TEST_CHANCE) return exercise;
    return { ...exercise, type: recallTest.type };
  });
}

function buildExerciseSession(
  bookmarks,
  {
    baseSequence,
    disabledTypes = [],
    enabledFamilies = null,
    selfGradeFlashcards = false,
    random = Math.random,
  },
) {
  const { sequence, sprinkleOptions } = selectExerciseSequence({
    baseSequence,
    disabledTypes,
    enabledFamilies,
    selfGradeFlashcards,
  });
  return sprinkleRecallTests(
    assignBookmarksToExercises(bookmarks, sequence),
    random,
    disabledTypes,
    sprinkleOptions,
  );
}

export {
  assignBookmarksToExercises,
  assignBookmarksToA0Exercises,
  sprinkleRecallTests,
  buildExerciseSession,
};
