import ListenChooseMeaning from "./exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import ReadChooseMeaning from "./exerciseTypes/listenChooseMeaning/ReadChooseMeaning";
import Match from "./exerciseTypes/match/Match";
import { removePunctuation } from "../utils/text/preprocessing";
import { removeAllMatchingItemFromList } from "../utils/basic/arrays";
import shuffle from "../assorted/fisherYatesShuffle";
import { EXERCISE_TYPES } from "./ExerciseTypeConstants";
import {
  FLASHCARD_MEANING,
  FLASHCARD_WORD,
  RECALL_MEANING,
  RECALL_WORD,
} from "./exerciseFamilies";
import { LEVEL_FALLBACK_ORDER, selectExerciseSequence } from "./practiceGrid";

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
          exerciseType: selectedExerciseType.exerciseType,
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

// A level with no exercise of its own takes those of the nearest level.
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
        exerciseType: exerciseTypesList[exerciseType_i].exerciseType,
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
  Learners at A0 meet their words by ear, in the audio lessons, and can't yet
  read a sentence in the language. So at A0 no exercise asks them to read one
  before answering; the line the word came from is shown after the answer.
  Words climb the levels as everyone's do, and the api learns them at level 3
  (ADR 053), so they never reach the level-4 exercises that ask to produce one.

    level 1   ListenChooseMeaning: hear the word, choose its meaning out of
              three -- after the answer, the first time they see it spelled.
              With audio off, ReadChooseMeaning: practice never needs
              listening.
    level 2   ReadChooseMeaning (the same, with the word written) and Match
    level 3+  the word on its own: type its meaning, or flip a card
              (buildLevel3, the practice grid at A0_GRID)

  Until Dec 2026 every A0 word got ListenChooseMeaning at every level: A0
  learners did one kind of exercise for weeks, and two said practice felt
  limited.

  Wrong options are other words of the session (`pool`) with other meanings.
  Words from one lesson often share a dialogue line, so contexts are not
  required to differ, unlike the sequences above. A word that can't get two
  wrong options -- a session of one or two words -- waits for a bigger one.
*/
// Meanings as the learner sees them on the buttons: "coffee" and "Coffee."
// are one answer, not two.
const shownMeaning = (bookmark) => removePunctuation(bookmark.to || "").trim().toLowerCase();
// The word itself: another saved meaning of the same word ("tak" as "thanks"
// and as "thank you") is not a wrong answer to it.
const heardWord = (bookmark) => removePunctuation(bookmark.from || "").trim().toLowerCase();

function assignBookmarksToA0Exercises(bookmarks, pool = bookmarks, type = ListenChooseMeaning) {
  const exercises = [];
  for (const bookmark of bookmarks) {
    const meaning = shownMeaning(bookmark);
    const word = heardWord(bookmark);
    const distractors = shuffle(pool.filter((other) => shownMeaning(other) !== meaning && heardWord(other) !== word));
    const twoDifferent = [];
    for (const other of distractors) {
      if (twoDifferent.length === 2) break;
      if (!twoDifferent.some((chosen) => shownMeaning(chosen) === shownMeaning(other))) twoDifferent.push(other);
    }
    if (twoDifferent.length === 2) {
      exercises.push({ type, bookmarks: [bookmark, ...twoDifferent], testedCount: 1 });
    }
  }
  return exercises;
}

// Three words that can be matched: three meanings, three words, all different.
function canMatch(three) {
  return (
    new Set(three.map(shownMeaning)).size === three.length && new Set(three.map(heardWord)).size === three.length
  );
}

/*
  Level 2: about half the words go into Matches of three, the rest get
  ReadChooseMeaning. A Match tests all three of its words.
*/
const A0_MATCH_SHARE = 0.5;

function assignLevel2A0Exercises(words, pool, random) {
  const left = shuffle([...words]);
  const exercises = [];
  const rest = [];
  while (left.length > 0) {
    const word = left.shift();
    const partners = [];
    for (const other of left) {
      if (partners.length === 2) break;
      if (canMatch([word, ...partners, other])) partners.push(other);
    }
    if (partners.length === 2 && random() < A0_MATCH_SHARE) {
      for (const partner of partners) left.splice(left.indexOf(partner), 1);
      exercises.push({ type: Match, exerciseType: EXERCISE_TYPES.match, bookmarks: [word, ...partners], testedCount: 3 });
    } else {
      rest.push(word);
    }
  }
  return [...exercises, ...assignBookmarksToA0Exercises(rest, pool, ReadChooseMeaning)];
}

// Level 0 is a word from before the levels scheduler: it starts at level 1.
const levelOf = (bookmark) => bookmark.level || 1;

function buildA0ExerciseSession(bookmarks, buildLevel3, random = Math.random, audio = true) {
  const at = (test) => bookmarks.filter((bookmark) => test(levelOf(bookmark)));
  const level3 = at((level) => level >= 3);
  return [
    ...assignBookmarksToA0Exercises(
      at((level) => level <= 1),
      bookmarks,
      audio ? ListenChooseMeaning : ReadChooseMeaning,
    ),
    ...assignLevel2A0Exercises(at((level) => level === 2), bookmarks, random),
    ...(level3.length > 0 ? buildLevel3(level3) : []),
  ];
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
    return { ...exercise, type: recallTest.type, exerciseType: recallTest.exerciseType };
  });
}

function buildExerciseSession(
  bookmarks,
  { baseSequence, disabledTypes = [], grid, random = Math.random },
) {
  const { sequence, sprinkleOptions } = selectExerciseSequence({ baseSequence, disabledTypes, grid });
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
  buildA0ExerciseSession,
  sprinkleRecallTests,
  buildExerciseSession,
};
