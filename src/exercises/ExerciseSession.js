import { useContext, useEffect, useRef, useState } from "react";
import TopWordProgress, { learnedByThisAnswer } from "./components/TopWordProgress";
import LearnedWordCard from "./components/LearnedWordCard";
import { useHistory, useLocation } from "react-router-dom";
import ExerciseSessionProgressBar from "./ExerciseSessionProgressBar";
import * as s from "./Exercises.sc";
import LoadingAnimation from "../components/LoadingAnimation";
import { setTitle } from "../assorted/setTitle";
import OutOfWordsMessage from "./OutOfWordsMessage";
import SessionStorage from "../assorted/SessionStorage";
import { CORRECT, SOLUTION, WRONG } from "./ExerciseConstants";
import { EXERCISE_TYPES, canLearnWithThisExercise } from "./ExerciseTypeConstants";
import { toast } from "react-toastify";
import LocalStorage from "../assorted/LocalStorage";
import { pushDrillVocab } from "../assorted/drillCache";
import {
  assignBookmarksToExercises,
  buildA0ExerciseSession,
  sprinkleRecallTests,
} from "./assignBookmarksToExercises";
import { rebuildRemainingSession } from "./rebuildRemainingSession";
import {
  buildMissedWordDrillSession,
  enqueueRetryExercise,
  rebuildRetryExercise,
  removeQueuedRetriesForBookmark,
} from "./retryQueue";
import strings from "../i18n/definitions";
import PracticeStyleGear from "./components/PracticeStyleGear";
import NextNavigation from "./exerciseTypes/NextNavigation";
import { SpeechContext } from "../contexts/SpeechContext";
import { EXTENDED_SEQUENCE, EXTENDED_SEQUENCE_NO_AUDIO } from "./exerciseSequenceTypes";
import { fetchDisabledExerciseTypes } from "./disabledExerciseTypes";
import { A0_GRID, fitsGrid, gridFromPreferences, selectExerciseSequence } from "./practiceGrid";
import { isA0Learner } from "../utils/misc/userCefrLevel";
import { ExercisesCounterContext } from "./ExercisesCounterContext";
import useShadowRef from "../hooks/useShadowRef";
import useExerciseSession from "../hooks/useExerciseSession";
import DigitalTimer from "../components/DigitalTimer";

import useScreenWidth from "../hooks/useScreenWidth";
import useSoftKeyboardOpen from "../hooks/useSoftKeyboardOpen";
import useUndoKeyboardScroll from "../hooks/useUndoKeyboardScroll";
import ExerciseLinksContext from "./ExerciseLinksContext";
import { NarrowColumn } from "../components/ColumnWidth.sc";
import useSubSessionTimer from "../hooks/useSubSessionTimer";
import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import isEmptyDictionary from "../utils/misc/isEmptyDictionary";
import WordProgressBar from "./progressBars/WordProgressBar";
import { getExerciseTypeName } from "./exerciseTypes/exerciseTypeNames";
import { useFeedbackContext } from "../contexts/FeedbackContext";
import exerciseUrl from "./utils/exerciseUrl";
import Feature from "../features/Feature";
import ReportExerciseDialog from "./exerciseTypes/ReportExerciseDialog";

const BOOKMARKS_DUE_REVIEW = false;

export default function ExerciseSession({ articleID, backButtonAction, toScheduledExercises, source }) {
  const api = useContext(APIContext);
  const speech = useContext(SpeechContext);
  const { userDetails, userPreferences } = useContext(UserContext);
  // Read when the session is built, not when the page mounted: the exercises
  // are fetched after mount, and the profile may only have arrived since.
  const isA0Ref = useRef(false);
  isA0Ref.current = isA0Learner(userDetails);
  const { setContextualInfo } = useFeedbackContext();
  const history = useHistory();
  const location = useLocation();
  const drillBookmarks = location.state?.drillBookmarks;
  const drillDistractorPool = location.state?.distractorPool || [];
  const isDrillSession = Array.isArray(drillBookmarks) && drillBookmarks.length > 0;
  const effectiveArticleID = articleID || location.state?.articleID;
  const isSoftKeyboardOpen = useSoftKeyboardOpen();
  useUndoKeyboardScroll(isSoftKeyboardOpen);

  const [hasKeptExercising, setHasKeptExercising] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentBookmarksToStudy, setCurrentBookmarksToStudy] = useState();
  // Gate on this rather than just on currentBookmarksToStudy being set, so
  // Show solution / Report never show against the loading screen (or the
  // wait-drill on a slow connection). Every exercise component calls
  // `onExerciseLoaded` (passed to it below) once it has real content.
  // Derived, not reset in an effect: child effects run first, so a reset here
  // would undo the call of an exercise that is ready on mount, like Match.
  const [loadedBookmarks, setLoadedBookmarks] = useState(null);
  const navReady = loadedBookmarks === currentBookmarksToStudy;
  const [currentInteractiveText, setCurrentInteractiveText] = useState(null);
  const handleExerciseLoaded = (it) => {
    setLoadedBookmarks(currentBookmarksToStudy);
    if (it) setCurrentInteractiveText(it);
  };
  // Reset interactiveText reference when bookmarks change so we don't
  // briefly use a stale one for auto-pronounce on a new exercise.
  useEffect(() => {
    setCurrentInteractiveText(null);
  }, [currentBookmarksToStudy]);
  const [correctBookmarks, setCorrectBookmarks] = useState([]);
  const [incorrectBookmarks, setIncorrectBookmarks] = useState([]);
  const [fullExerciseProgression, setFullExerciseProgression] = useState();
  const fullExerciseProgressionRef = useShadowRef(fullExerciseProgression);

  const [currentExerciseType, setCurrentExerciseType] = useState(null);

  // We can use this too states to track if the user is correct.
  // isExerciseOver & !isShownSolution & isCorrect = User Correct
  // isExerciseOver & isShownSolution & isCorrect === null = User Show Solution
  // isExerciseOver & isShownSolution === null & !isCorrect = User Wrong

  const [isCorrect, setIsCorrect] = useState(null);
  const [isExerciseOver, setIsExerciseOver] = useState(false);
  const [isShowSolution, setIsShowSolution] = useState(false);
  // BottomInput has Show solution and No audio now under its input.
  const [linksUnderInput, setLinksUnderInput] = useState(false);
  const [selectedExerciseBookmark, setSelectedExerciseBookmark] = useState(null);

  const [showFeedbackButtons, setShowFeedbackButtons] = useState(false);
  const [reload, setReload] = useState(false);
  const [articleTitle, setArticleTitle] = useState();
  const [articleURL, setArticleURL] = useState();
  const [isOutOfWordsToday, setIsOutOfWordsToday] = useState();
  const [totalPracticedBookmarksInSession, setTotalPracticedBookmarksInSession] = useState(0);
  const [exerciseMessageForAPI, setExerciseMessageForAPI] = useState({});
  // What the learner typed or picked in each wrong attempt, per bookmark id.
  // A ref, not state: showSolution records and uploads in the same tick.
  const wrongAnswersRef = useRef({});
  const [isSessionLoading, setIsSessionLoading] = useState(true); // New loading state
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [isPracticeStyleOpen, setIsPracticeStyleOpen] = useState(false);
  const practiceStyleOpenedRef = useRef(false);
  const [isReported, setIsReported] = useState(false);
  const initGenRef = useRef(0); // incremented on each init; lets async callbacks detect stale mounts
  const currentIndexRef = useShadowRef(currentIndex);
  const hasKeptExercisingRef = useShadowRef(hasKeptExercising);

  // Exercise session hook - starts when exercises are loaded
  const {
    exerciseSessionId,
    getExerciseSessionId,
    sessionDuration,
    isTimerActive,
  } = useExerciseSession(!!fullExerciseProgression);
  const sessionDurationRef = useShadowRef(sessionDuration);
  const [getCurrentSubSessionDuration, resetSubSessionTimer] = useSubSessionTimer(sessionDurationRef.current);
  const { hasExerciseNotification, decrementExerciseCounter, hideExerciseCounter } =
    useContext(ExercisesCounterContext);

  const { isMobile } = useScreenWidth();

  useEffect(() => {
    const gen = ++initGenRef.current;
    initializeExerciseSessionComponent(gen);
    return () => {
      cleanupExerciseSessionComponent();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ********************************************************************************
  // Component Initialization
  // ********************************************************************************

  function handleExerciseFocus() {
    api.logUserActivity(api.EXERCISE_FOCUSED, articleID || "", "", source || "");
  }

  function handleExerciseBlur() {
    api.logUserActivity(api.EXERCISE_UNFOCUSED, articleID || "", "", source || "");
  }

  function initializeExerciseSessionComponent(gen) {
    // Use cached preferences from UserContext instead of making an API call
    if (SessionStorage.getAudioExercisesEnabled() === undefined && userPreferences) {
      SessionStorage.setAudioExercisesEnabled(
        userPreferences["audio_exercises"] === undefined || userPreferences["audio_exercises"] === "true",
      );
    }

    api.logUserActivity(
      articleID ? api.TO_EXERCISES_AFTER_REVIEW : api.SCHEDULED_EXERCISES_OPEN,
      null,
      JSON.stringify({ had_notification: hasExerciseNotification }),
      "",
    );

    // Track focus/blur for exercise sessions
    window.addEventListener("focus", handleExerciseFocus);
    window.addEventListener("blur", handleExerciseBlur);

    // ========================================
    // GET THE BOOKMARKS THAT ARE TO BE STUDIED
    // ========================================
    resetExerciseSessionState();
    getBookmarksAndAssignThemToExercises(gen);
  }

  // The last fetched bookmarks and how the session was built from them, so it
  // can be built again if the profile or preferences arrive after them.
  const audioExercisesPref = userPreferences?.audio_exercises || "";
  const exerciseFamiliesPref = userPreferences?.exercise_families || "";
  const flashcardSelfGradePref = userPreferences?.flashcard_self_grade || "";
  const practiceGridPref = userPreferences?.practice_grid || "";
  // The audio switch in Practice style and "No audio" change only session
  // storage, not the preferences: read it too, so both rebuild what's left.
  const audioThisSession = SessionStorage.isAudioExercisesEnabled();
  const sessionConfigKey = `${isA0Ref.current}|${audioExercisesPref}|${audioThisSession}|${exerciseFamiliesPref}|${flashcardSelfGradePref}|${practiceGridPref}`;
  const sessionConfigKeyRef = useShadowRef(sessionConfigKey);
  const userPreferencesRef = useShadowRef(userPreferences);
  const isExerciseOverRef = useShadowRef(isExerciseOver);
  const exerciseMessageForAPIRef = useShadowRef(exerciseMessageForAPI);
  const [sessionBuildId, setSessionBuildId] = useState(0);
  const fetchedRef = useRef(null);
  const disabledTypesRef = useRef([]);
  useEffect(() => {
    if (SessionStorage.getAudioExercisesEnabled() === undefined && userPreferences) {
      SessionStorage.setAudioExercisesEnabled(
        userPreferences["audio_exercises"] === undefined || userPreferences["audio_exercises"] === "true",
      );
    }
    const fetched = fetchedRef.current;
    if (!fetched || fetched.configKey === sessionConfigKey) return;
    // A change from the gear keeps the exercise on screen even before the
    // first answer; only preferences arriving late rebuild the whole session.
    const hasStarted =
      practiceStyleOpenedRef.current ||
      currentIndexRef.current > 0 ||
      isExerciseOverRef.current ||
      Object.keys(exerciseMessageForAPIRef.current).length > 0;
    if (!hasStarted) {
      initializeExercisesForBookmarks(fetched.bookmarks, fetched.gen, { isDrill: fetched.isDrill });
      return;
    }
    // Changed from the gear mid-session: the exercises so far stay, and the
    // words still to come follow the new settings. The one on screen stays
    // too, unless it is not answered yet and the new settings rule it out
    // (typing switched off under a typing exercise).
    if (!fullExerciseProgression) return;
    fetchedRef.current = { ...fetched, configKey: sessionConfigKey };
    const index = currentIndexRef.current;
    const current = fullExerciseProgression[index];
    const currentAnswered =
      isExerciseOverRef.current ||
      (current?.bookmarks || []).some((bookmark) => bookmark.id in exerciseMessageForAPIRef.current);
    // A0 sessions ignore the practice style; only audio can change for them
    // (no listening at level 1), and "No audio now" has already moved on.
    const replaceCurrent =
      !isA0Ref.current &&
      Boolean(current?.exerciseType) &&
      !currentAnswered &&
      !fitsGrid(current.exerciseType, gridFromPreferences(userPreferencesRef.current));
    const sessionBuilder = fetched.isDrill ? buildDrillSession : buildSession;
    const rebuilt = rebuildRemainingSession(fullExerciseProgression, index, sessionBuilder, {
      replaceCurrent,
      buildRetry: (bookmarks, retryExercise) =>
        rebuildRetryExercise(bookmarks, retryExercise, {
          buildSession: (bs) =>
            isA0Ref.current ? buildForCurrentPreferences(bs, A0_GRID) : buildForCurrentPreferences(bs),
          isA0: isA0Ref.current,
          audioEnabled: SessionStorage.isAudioExercisesEnabled(),
          distractorPool: [...(fetched.bookmarks || []), ...drillDistractorPool],
          grid: gridFromPreferences(userPreferencesRef.current),
        }),
    });
    setFullExerciseProgression(rebuilt);
    if (rebuilt[index] !== current) {
      setCurrentBookmarksToStudy(rebuilt[index].bookmarks);
      setSelectedExerciseBookmark(rebuilt[index].bookmarks[0]);
      setSessionBuildId((id) => id + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionConfigKey]);

  function initializeExercisesForBookmarks(bookmarks, gen, { isDrill = false } = {}) {
    if (gen !== initGenRef.current) return; // stale: a newer init has superseded this one
    fetchedRef.current = { bookmarks, gen, configKey: sessionConfigKeyRef.current, isDrill };
    if (bookmarks.length === 0) {
      setIsOutOfWordsToday(true);
      setIsSessionLoading(false); // No exercises to load
      return;
    }

    const exerciseSession = isDrill ? buildDrillSession(bookmarks) : buildSession(bookmarks);
    if (exerciseSession.length === 0) {
      setIsOutOfWordsToday(true);
      setIsSessionLoading(false);
      return;
    }
    setIsOutOfWordsToday(false);
    setSessionBuildId((id) => id + 1);
    setFullExerciseProgression(exerciseSession);

    setCurrentBookmarksToStudy(exerciseSession[0].bookmarks);
    setSelectedExerciseBookmark(exerciseSession[0].bookmarks[0]);

    // Session is now created by useExerciseSession hook when fullExerciseProgression is set
    setIsSessionLoading(false);
  }

  function buildDrillSession(bookmarks) {
    return buildMissedWordDrillSession(bookmarks, {
      distractorPool: drillDistractorPool,
      buildSession: (bs) =>
        isA0Ref.current ? buildForCurrentPreferences(bs, A0_GRID) : buildForCurrentPreferences(bs),
      isA0: isA0Ref.current,
      audioEnabled: SessionStorage.isAudioExercisesEnabled(),
      grid: gridFromPreferences(userPreferencesRef.current),
    });
  }

  // A0: no sentence to read before answering, whatever the practice style
  // (see buildA0ExerciseSession).
  function buildSession(bookmarks) {
    if (!isA0Ref.current) return buildForCurrentPreferences(bookmarks);
    return buildA0ExerciseSession(
      bookmarks,
      (level3) => buildForCurrentPreferences(level3, A0_GRID),
      Math.random,
      SessionStorage.isAudioExercisesEnabled(),
    );
  }

  function buildForCurrentPreferences(bookmarks, grid = gridFromPreferences(userPreferencesRef.current)) {
    const { sequence, sprinkleOptions } = selectExerciseSequence({
      baseSequence: getExerciseSequenceType(),
      disabledTypes: disabledTypesRef.current,
      grid,
    });
    return sprinkleRecallTests(
      assignBookmarksToExercises(bookmarks, sequence),
      Math.random,
      disabledTypesRef.current,
      sprinkleOptions,
    );
  }

  function resetExerciseSessionState() {
    setIsOutOfWordsToday();
    setFullExerciseProgression();
    setCurrentBookmarksToStudy();
    setCorrectBookmarks([]);
    setIncorrectBookmarks([]);
    setCurrentIndex(0);
  }

  function getBookmarksAndAssignThemToExercises(gen) {
    // Asked for alongside the bookmarks, so it only adds to the wait if it is
    // the slower of the two.
    const disabledTypes = fetchDisabledExerciseTypes(api);
    const buildSessionFor = (bookmarks, options) =>
      disabledTypes.then((types) => {
        disabledTypesRef.current = types;
        initializeExercisesForBookmarks(bookmarks, gen, options);
      });

    if (isDrillSession) {
      hideExerciseCounter();
      if (location.state?.articleTitle) setArticleTitle(location.state.articleTitle);
      if (location.state?.articleURL) setArticleURL(location.state.articleURL);
      setTitle("Zeeguu: Missed Words Drill");
      buildSessionFor(drillBookmarks, { isDrill: true });
    } else if (articleID) {
      // Fetch article info and words in parallel for faster loading
      const articleInfoPromise = new Promise((resolve) => {
        api.getArticleInfo(articleID, resolve);
      });
      const wordsPromise = new Promise((resolve) => {
        api.wordsToStudyForArticle(articleID, true, resolve);
      });

      Promise.all([articleInfoPromise, wordsPromise]).then(([articleInfo, bookmarks]) => {
        hideExerciseCounter(); // for article bookmarks we do not show the counter

        setArticleTitle(articleInfo.title);
        setArticleURL(articleInfo.url);
        setTitle('Exercises for "' + articleInfo.title + '"');
        buildSessionFor(bookmarks);
      });
    } else {
      api.getBookmarksRecommendedForPractice((bookmarks) => buildSessionFor(bookmarks));
      setTitle("Zeeguu: Vocabulary Exercises (𝄂𝄂—𝄂𝄂)", "");
    }
  }

  // ********************************************************************************
  // Component Cleanup
  // ********************************************************************************
  function cleanupExerciseSessionComponent() {
    // Remove focus/blur event listeners
    window.removeEventListener("focus", handleExerciseFocus);
    window.removeEventListener("blur", handleExerciseBlur);

    // Session end is now handled by useExerciseSession hook on unmount

    // Clear contextual info from feedback context when leaving exercise session
    setContextualInfo(null);
  }

  function handleUserAttempt(message, bookmarkToUpdate, wrongAnswer) {
    if (message === "" || !bookmarkToUpdate) return "";
    // The same answer checked twice in a row is one attempt, not two
    const answers = wrongAnswersRef.current[bookmarkToUpdate.id] || [];
    const answer = wrongAnswer?.trim();
    if (answer && answers[answers.length - 1] !== answer) {
      wrongAnswersRef.current[bookmarkToUpdate.id] = [...answers, answer];
    }
    let _newExerciseMessageToAPI = { ...exerciseMessageForAPI };
    if (!(bookmarkToUpdate.id in _newExerciseMessageToAPI)) {
      _newExerciseMessageToAPI[bookmarkToUpdate.id] = message;
    } else _newExerciseMessageToAPI[bookmarkToUpdate.id] += message;
    setExerciseMessageForAPI(_newExerciseMessageToAPI);
    return _newExerciseMessageToAPI[bookmarkToUpdate.id];
  }

  function getExerciseSequenceType() {
    return SessionStorage.isAudioExercisesEnabled() ? EXTENDED_SEQUENCE : EXTENDED_SEQUENCE_NO_AUDIO;
  }

  useEffect(() => {
    if (isOutOfWordsToday) {
      hideExerciseCounter();
    }
  }, [isOutOfWordsToday]);

  const currentExerciseUrl = exerciseUrl(currentExerciseType, currentBookmarksToStudy, selectedExerciseBookmark);

  // Update feedback context with current exercise URL
  useEffect(() => {
    if (currentExerciseUrl) {
      setContextualInfo({ url: currentExerciseUrl });
    }
  }, [currentExerciseType, selectedExerciseBookmark, currentBookmarksToStudy, setContextualInfo]);

  if (isOutOfWordsToday) {
    return <OutOfWordsMessage />;
  }

  // Show loading screen until session is created and bookmarks are loaded
  if (!currentBookmarksToStudy || !fullExerciseProgression || isSessionLoading) {
    return <LoadingAnimation />;
  }

  const currentExercise = fullExerciseProgression[currentIndex];
  const isCurrentRetry = Boolean(currentExercise?.isRetry);
  const isCurrentDrill = Boolean(currentExercise?.isDrill);

  function queueRetryForBookmark(bookmark) {
    if (!bookmark) return;
    setFullExerciseProgression((prev) =>
      enqueueRetryExercise(prev, currentIndexRef.current, bookmark, {
        buildSingleWord: (bs) => buildForCurrentPreferences(bs),
        isA0: isA0Ref.current,
        audioEnabled: SessionStorage.isAudioExercisesEnabled(),
        distractorPool: [...(fetchedRef.current?.bookmarks || []), ...drillDistractorPool],
        grid: gridFromPreferences(userPreferencesRef.current),
      }),
    );
  }

  function moveToNextExercise() {
    // Dismiss keyboard before changing exercises to prevent iOS viewport shift bug
    if (document.activeElement) {
      document.activeElement.blur();
    }
    speech.stopAudio();
    LocalStorage.setLastExerciseCompleteDate(new Date().toDateString());
    setIsExerciseOver(false);
    setIsShowSolution(null);
    setExerciseMessageForAPI({});
    wrongAnswersRef.current = {};
    setIsCorrect(null);
    setShowFeedbackButtons(false);
    setIsReported(false); // Reset report state for new exercise
    const progression = fullExerciseProgressionRef.current || fullExerciseProgression;
    const newIndex = currentIndexRef.current + 1;

    if (newIndex >= progression.length) {
      // Navigate to the summary page with session data
      api.getCountOfBookmarksRecommendedForPractice((bookmarkCount) => {
        history.push("/practice/summary", {
          articleID: effectiveArticleID,
          isOutOfWordsToday: bookmarkCount === 0,
          totalPracticedBookmarksInSession: totalPracticedBookmarksInSession,
          correctBookmarks: correctBookmarks,
          incorrectBookmarks: incorrectBookmarks,
          distractorPool: [...(fetchedRef.current?.bookmarks || []), ...drillDistractorPool],
          isDrillSession,
          exerciseSessionTimer: sessionDuration,
          articleURL,
          articleTitle,
          source: source || location.state?.source,
        });
      });
      return;
    }
    setCurrentBookmarksToStudy(progression[newIndex].bookmarks);
    let nextBookmarkToStudy = progression[newIndex].bookmarks[0];
    setSelectedExerciseBookmark(nextBookmarkToStudy);
    setCurrentIndex(newIndex);
  }

  let correctBookmarksCopy = [...correctBookmarks];

  function correctAnswerNotification(currentBookmark, endExercise = true, outcome = CORRECT) {
    if (!incorrectBookmarks.some((b) => b.id === currentBookmark.id)) {
      setTotalPracticedBookmarksInSession((prev) => prev + 1);
      let correctBookmarksIds = correctBookmarksCopy.map((b) => b.id);

      if (!correctBookmarksIds.includes(currentBookmark.id)) {
        if (!isCurrentRetry && hasExerciseNotification) {
          decrementExerciseCounter();
        }
      }
      correctBookmarksCopy.push(currentBookmark);
      setCorrectBookmarks(correctBookmarksCopy);
    }
    teeBookmarkToDrillCache(currentBookmark);
    if (endExercise) {
      setIsCorrect(true);
    }
    updateAPIWithExerciseComplete(outcome, currentBookmark, endExercise);
  }

  let incorrectBookmarksCopy = [...incorrectBookmarks];

  // endExercise: the wrong answer also ends the exercise (typed cloze, once
  // the correction has played). Otherwise the learner may try again.
  function updateAPIWithIncorrectAnswer(currentBookmark, wrongAnswer, endExercise = false) {
    let incorrectBookmarksIds = incorrectBookmarksCopy.map((b) => b.id);
    if (!incorrectBookmarksIds.includes(currentBookmark.id)) {
      setTotalPracticedBookmarksInSession((prev) => prev + 1);
      if (!isCurrentRetry && currentBookmark["cooling_interval"] > 1) {
        if (hasExerciseNotification) {
          decrementExerciseCounter();
        }
      }
    }
    incorrectBookmarksCopy.push(currentBookmark);
    setIncorrectBookmarks(incorrectBookmarksCopy);
    teeBookmarkToDrillCache(currentBookmark);
    queueRetryForBookmark(currentBookmark);
    if (endExercise) updateAPIWithExerciseComplete(WRONG, currentBookmark, true, wrongAnswer);
    else handleUserAttempt(WRONG, currentBookmark, wrongAnswer);
  }

  function teeBookmarkToDrillCache(b) {
    if (!b || !b.from || !b.to) return;
    pushDrillVocab(
      userDetails?.learned_language,
      [{ o: b.from, t: b.to }],
      "exercise",
    );
  }

  function showSolution() {
    // Currently, only match results in all bookmarks being marked as wrong.
    let bookmarksToMarkAsWrong =
      currentExerciseType === EXERCISE_TYPES.match
        ? currentBookmarksToStudy.filter((b) => !correctBookmarksCopy.includes(b))
        : [selectedExerciseBookmark];
    for (let i = 0; i < bookmarksToMarkAsWrong.length; i++) {
      let currentBookmark = bookmarksToMarkAsWrong[i];
      updateAPIWithIncorrectAnswer(currentBookmark);
      updateAPIWithExerciseComplete(SOLUTION, currentBookmark);
    }
    setIsShowSolution(true);
  }

  function updateAPIWithExerciseComplete(message, bookmark, endExercise = true, wrongAnswer) {
    let updated_message = handleUserAttempt(message, bookmark, wrongAnswer);
    if (endExercise) setIsExerciseOver(true);
    api.uploadExerciseFinalizedData(
      updated_message,
      currentExerciseType,
      getCurrentSubSessionDuration(),
      bookmark ? bookmark.user_word_id : null,
      getExerciseSessionId(),
      undefined,
      bookmark ? wrongAnswersRef.current[bookmark.id] : undefined,
      isCurrentRetry,
    );
  }

  function disableAudio() {
    api.logUserActivity(api.AUDIO_DISABLE, "", selectedExerciseBookmark.id, "");
    moveToNextExercise();
  }

  function shouldDecrementCounterOnRemoval(bookmark) {
    if (!hasExerciseNotification || isDrillSession) return false;
    // On a quick retry, a word with cooling_interval > 1 already decremented
    // the pending-exercises badge when it was initially missed.
    if (isCurrentRetry && bookmark?.cooling_interval > 1) return false;
    return true;
  }

  function onWordRemovedFromExercises(reason, word_id) {
    setIsExerciseOver(true);

    setFullExerciseProgression((prev) =>
      removeQueuedRetriesForBookmark(prev, currentIndexRef.current, { userWordId: word_id }),
    );

    if (shouldDecrementCounterOnRemoval(selectedExerciseBookmark)) {
      decrementExerciseCounter();
    }

    api.uploadExerciseFeedback(reason, currentExerciseType, 0, word_id, exerciseSessionId);

    // Auto-advance to next exercise after a short delay for toast visibility
    setTimeout(() => {
      moveToNextExercise();
    }, 500);
  }

  function handleExampleUpdate(updateData) {
    if (!updateData.updatedBookmark) {
      return;
    }

    const updatedBookmark = updateData.updatedBookmark;

    // Validate that context_tokenized exists and is properly formatted
    if (!updatedBookmark.context_tokenized || !Array.isArray(updatedBookmark.context_tokenized)) {
      return;
    }

    // Update the current exercise with the returned bookmark data
    let updatedProgression = [...fullExerciseProgression];
    const currentBookmarkIndex = updatedProgression[currentIndex].bookmarks.findIndex(
      (b) => b.id === selectedExerciseBookmark.id,
    );

    if (currentBookmarkIndex !== -1) {
      updatedProgression[currentIndex].bookmarks[currentBookmarkIndex] = updatedBookmark;
      setFullExerciseProgression(updatedProgression);
      setCurrentBookmarksToStudy(updatedProgression[currentIndex].bookmarks);
      setSelectedExerciseBookmark(updatedBookmark);
    }
  }

  function toggleShow() {
    setShowFeedbackButtons(!showFeedbackButtons);
  }

  // If user shows solution on Match without any selected bookmark, show blank progression.
  let currentMessageToAPI =
    isEmptyDictionary(exerciseMessageForAPI) || (currentExerciseType === EXERCISE_TYPES.match && isShowSolution)
      ? ""
      : exerciseMessageForAPI[selectedExerciseBookmark.id];
  const CurrentExerciseComponent = fullExerciseProgression[currentIndex].type;

  const exerciseLinks = {
    onShowSolution: showSolution,
    exerciseType: currentExerciseType,
    disableAudio,
    setIsExerciseOver,
    setLinksUnderInput,
  };

  const wordLearned =
    !isCurrentRetry &&
    learnedByThisAnswer({
      exerciseType: currentExerciseType,
      bookmark: selectedExerciseBookmark,
      message: currentMessageToAPI,
      isCorrect,
      isExerciseOver,
    });

  const retryLabel = isCurrentRetry
    ? isCurrentDrill && (currentExercise?.retryCount || 0) === 0
      ? strings.missedWordDrillBadge
      : strings.quickRetryBadge
    : null;

  const wordProgressBar =
    isExerciseOver && !isCurrentRetry ? (
      <WordProgressBar
        bookmark={selectedExerciseBookmark}
        message={currentMessageToAPI}
        isGreyedOutBar={selectedExerciseBookmark === undefined}
        canLearn={canLearnWithThisExercise(selectedExerciseBookmark, currentExerciseType)}
      />
    ) : null;

  return (
    <NarrowColumn>
      <s.ExercisesColumn>
        {userPreferences?.["show_reading_timer"] === "true" && (
          <div id="exerciseTopbar">
            <div id="topbarRow">
              <div style={{ display: "flex", alignItems: "center", marginLeft: "auto" }}>
                <DigitalTimer
                  sessionDuration={sessionDuration}
                  isTimerActive={isTimerActive}
                  showClock={false}
                  style={{
                    width: "3em",
                    color: "grey",
                  }}
                />
              </div>
            </div>
            <ExerciseSessionProgressBar
              index={isCorrect ? currentIndex + 1 : currentIndex}
              total={fullExerciseProgression.length}
              style={{ display: "none" }}
            />
          </div>
        )}
        <s.ExForm
          className={[isSoftKeyboardOpen && "softKeyboardOpen", wordLearned && "wordLearned"]
            .filter(Boolean)
            .join(" ") || undefined}
        >
          {/* A0 sessions ignore the practice style (buildA0ExerciseSession).
              The gear stays while typing: it sits in the corner and takes no room. */}
          {!isA0Ref.current && (
            <PracticeStyleGear
              open={isPracticeStyleOpen}
              onOpen={() => {
                practiceStyleOpenedRef.current = true;
                setIsPracticeStyleOpen(true);
              }}
              onClose={() => setIsPracticeStyleOpen(false)}
            />
          )}
          <TopWordProgress
            exerciseType={currentExerciseType}
            progressBar={wordProgressBar}
            learned={wordLearned}
            retryLabel={retryLabel}
          />
          {wordLearned && <LearnedWordCard bookmark={selectedExerciseBookmark} />}
          <ExerciseLinksContext.Provider value={exerciseLinks}>
          <CurrentExerciseComponent
            key={`${sessionBuildId}-${currentIndex}`}
            bookmarksToStudy={currentBookmarksToStudy}
            selectedExerciseBookmark={selectedExerciseBookmark}
            setSelectedExerciseBookmark={setSelectedExerciseBookmark}
            exerciseMessageToAPI={currentMessageToAPI}
            notifyOfUserAttempt={handleUserAttempt}
            notifyCorrectAnswer={correctAnswerNotification}
            notifyIncorrectAnswer={updateAPIWithIncorrectAnswer}
            setExerciseType={setCurrentExerciseType}
            notifyExerciseCompleted={updateAPIWithExerciseComplete}
            notifyShowSolution={showSolution}
            isCorrect={isCorrect}
            isExerciseOver={isExerciseOver}
            isShowSolution={isShowSolution}
            setIsCorrect={setIsCorrect}
            setIsExerciseOver={setIsExerciseOver}
            moveToNextExercise={moveToNextExercise}
            toggleShow={toggleShow}
            reload={reload}
            setReload={setReload}
            exerciseSessionId={exerciseSessionId}
            activeSessionDuration={sessionDuration}
            resetSubSessionTimer={resetSubSessionTimer}
            onExampleUpdated={handleExampleUpdate}
            onExerciseLoaded={handleExerciseLoaded}
          />
          </ExerciseLinksContext.Provider>
          {/* Gate the bottom nav (Show solution / Report / Next) on:
              (a) the bookmark being usably loaded — context_tokenized is
                  the signal the child exercise has the data it needs;
              (b) navReady — covers the one-tick gap between
                  setCurrentBookmarksToStudy firing and the child's
                  useEffect actually rendering real content. Without
                  this we get a brief flash of Show solution / Report
                  against the spinner during the transition. */}
          {navReady && currentBookmarksToStudy?.[0]?.context_tokenized && (
          <NextNavigation
            exerciseType={currentExerciseType}
            bookmarkMessagesToAPI={exerciseMessageForAPI}
            exerciseBookmarks={currentBookmarksToStudy}
            exerciseBookmark={currentBookmarksToStudy[0]}
            moveToNextExercise={moveToNextExercise}
            onWordRemovedFromExercises={onWordRemovedFromExercises}
            handleShowSolution={showSolution}
            toggleShow={toggleShow}
            isCorrect={isCorrect}
            isExerciseOver={isExerciseOver}
            disableAudio={disableAudio}
            setIsExerciseOver={setIsExerciseOver}
            onExampleUpdated={handleExampleUpdate}
            onReportClick={() => setReportDialogOpen(true)}
            isReported={isReported}
            interactiveText={currentInteractiveText}
            linksUnderInput={linksUnderInput}
            isRetry={isCurrentRetry}
          />
          )}
        </s.ExForm>
        {articleID && (
          <p>
            You are practicing words from: <a href={articleURL}>{articleTitle}</a>
          </p>
        )}
      </s.ExercisesColumn>

      <ReportExerciseDialog
        open={reportDialogOpen}
        onClose={(reported) => {
          setReportDialogOpen(false);
          if (reported) {
            setIsReported(true);
            const reportedBookmarkId = selectedExerciseBookmark?.id || currentBookmarksToStudy?.[0]?.id;
            setFullExerciseProgression((prev) =>
              removeQueuedRetriesForBookmark(prev, currentIndexRef.current, { bookmarkId: reportedBookmarkId }),
            );
            // Reporting removes the word from scheduling, so the
            // pending-exercise counter has to come down too — matches
            // the cleanup that runs on "I know this word" via
            // onWordRemovedFromExercises.
            if (shouldDecrementCounterOnRemoval(selectedExerciseBookmark)) decrementExerciseCounter();
          }
        }}
        onSkip={moveToNextExercise}
        // Dropping one word makes no sense in Match, where several are practiced at once
        onNotWorthLearning={
          selectedExerciseBookmark && currentExerciseType !== EXERCISE_TYPES.match
            ? () => {
                onWordRemovedFromExercises("not_worth_learning", selectedExerciseBookmark.user_word_id);
                toast.success(`"${selectedExerciseBookmark.from}" won't come up in practice again`);
              }
            : undefined
        }
        bookmarkId={selectedExerciseBookmark?.id || currentBookmarksToStudy?.[0]?.id}
        exerciseSource={getExerciseTypeName(currentExerciseType)}
        isExerciseOver={isExerciseOver}
        exerciseUrl={Feature.copy_exercise_link() ? currentExerciseUrl : undefined}
        contextUsed={
          selectedExerciseBookmark?.context_tokenized
            ? selectedExerciseBookmark.context_tokenized.map(t => typeof t === "string" ? t : (t.text ?? "")).join("")
            : selectedExerciseBookmark?.context || currentBookmarksToStudy?.[0]?.context || ""
        }
      />
    </NarrowColumn>
  );
}
