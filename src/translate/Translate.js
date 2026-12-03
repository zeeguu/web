import React, { useContext, useState, useEffect, useLayoutEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { Menu, MenuItem } from "@mui/material";
import { useHistory, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import { ExercisesCounterContext } from "../exercises/ExercisesCounterContext";
import { setTitle } from "../assorted/setTitle";
import useSpeech from "../hooks/useSpeech";
import useSoftKeyboardOpen from "../hooks/useSoftKeyboardOpen";
import useUndoKeyboardScroll from "../hooks/useUndoKeyboardScroll";
import LoadingAnimation from "../components/LoadingAnimation";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import ContentPasteRoundedIcon from "@mui/icons-material/ContentPasteRounded";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { languageName } from "../utils/misc/languageCodeToName";
import { needsVirtualKeyboard } from "../utils/misc/languageScripts";
import VirtualKeyboard from "../components/VirtualKeyboard/VirtualKeyboard";
import SpecialCharacterBar, { hasSpecialCharacters } from "../components/VirtualKeyboard/SpecialCharacterBar";
import { readClipboard } from "../utils/clipboard/readClipboard";
import { shrinkPhoto } from "../utils/image/shrinkPhoto";
import { isSubmitEnter } from "../utils/input/keys";
import { readableApiError } from "../utils/misc/readableApiError";
import { MAX_SHARED_TEXT_CHARS } from "../texts/sharedText";
import strings from "../i18n/definitions";
import { isTooLongToTranslate, looksLikeWords } from "./longText";
import { learnerMovedOn } from "./photoText";
import { highlightTargetWord, getTranslationKey, filterTranslations } from "./translateHelpers";
import * as s from "./Translate.sc";

const DIRECTION_STORAGE_KEY = "zeeguu_translate_direction";

export default function Translate() {
  const api = useContext(APIContext);
  const { userDetails } = useContext(UserContext);
  const { updateExercisesCounter } = useContext(ExercisesCounterContext);
  const location = useLocation();
  const history = useHistory();
  // iOS scrolls the page up when the keyboard opens, even though the input
  // near the top is already in view; put it back.
  useUndoKeyboardScroll(useSoftKeyboardOpen());

  const learnedLang = userDetails?.learned_language;
  const nativeLang = userDetails?.native_language;

  // Direction: "toNative" means learned→native, "toLearned" means native→learned
  const [direction, setDirection] = useState(() => {
    const saved = localStorage.getItem(DIRECTION_STORAGE_KEY);
    return saved === "toNative" || saved === "toLearned" ? saved : "toLearned";
  });

  const [searchWord, setSearchWord] = useState("");
  const [translations, setTranslations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");
  // Not a failure, so not shown as one: "no text on this photo"
  const [notice, setNotice] = useState("");

  // Examples state: { translationKey: { loading: bool, examples: [], error: string } }
  const [examplesState, setExamplesState] = useState({});
  // Learning card previews: { translationKey: { loading: bool, card: {...}, error: string } }
  const [cardPreviews, setCardPreviews] = useState({});
  // Added translations: Set of translation keys
  const [addedTranslations, setAddedTranslations] = useState(new Set());
  // Which translation is currently being added (loading state)
  const [addingKey, setAddingKey] = useState(null);
  // Reported translations: Set of translation keys
  const [reportedTranslations, setReportedTranslations] = useState(new Set());

  const { speak, isSpeaking } = useSpeech();
  const searchWordRef = useRef("");
  const inputRef = useRef(null);
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [photoMenuAnchor, setPhotoMenuAnchor] = useState(null);
  // What the field and direction are now, for a photo's text that arrives
  // after the learner may have moved on (see readPhoto)
  const latestInputRef = useRef({});
  latestInputRef.current = { searchWord, direction };

  const sourceLang = direction === "toNative" ? learnedLang : nativeLang;
  const targetLang = direction === "toNative" ? nativeLang : learnedLang;

  const showVirtualKeyboard = needsVirtualKeyboard(sourceLang);
  const showSpecialCharBar = !showVirtualKeyboard && hasSpecialCharacters(sourceLang);
  const [isKeyboardCollapsed, setIsKeyboardCollapsed] = useState(false);

  useEffect(() => {
    setTitle("Translate");
  }, []);

  // Blur input when virtual keyboard is expanded to suppress OS keyboard on mobile
  useEffect(() => {
    if (showVirtualKeyboard && !isKeyboardCollapsed && inputRef.current) {
      inputRef.current.blur();
    }
  }, [isKeyboardCollapsed, showVirtualKeyboard]);

  // Handle searchWord passed from history navigation
  useEffect(() => {
    if (location.state?.searchWord) {
      const word = location.state.searchWord;
      setSearchWord(word);
      performSearch(word, true); // Skip logging - already in history
      // Clear the state so refreshing doesn't re-trigger
      window.history.replaceState({}, document.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  function swapDirection() {
    const newDirection = direction === "toNative" ? "toLearned" : "toNative";
    setDirection(newDirection);
    localStorage.setItem(DIRECTION_STORAGE_KEY, newDirection);
    // Clear results when swapping
    setTranslations([]);
    setHasSearched(false);
    setExamplesState({});
    setCardPreviews({});
    setAddedTranslations(new Set());
    setAddingKey(null);
  }

  function performSearch(word, skipHistory = false) {
    if (!word) return;

    searchWordRef.current = word;

    setIsLoading(true);
    setError("");
    setNotice("");
    setHasSearched(true);
    setTranslations([]);
    setExamplesState({});
    setCardPreviews({});
    setAddedTranslations(new Set());
    setAddingKey(null);

    // Call only the selected direction
    api
      .getMultipleTranslations(sourceLang, targetLang, word, "", 10, null, null, null, false, null)
      .then((r) => r.json())
      .then((data) => {
        setIsLoading(false);

        const results = filterTranslations(data, word);
        setTranslations(results);

        // Log to history (only for new searches, not from history navigation)
        if (!skipHistory && results.length > 0) {
          api.logTranslationSearch(word);
        }

        // Auto-fetch examples for each translation (skip for long phrases)
        const wordCount = word.split(/\s+/).length;
        if (wordCount <= 3 && results.length > 0) {
          results.forEach((t) => {
            const displayKey = getTranslationKey(t.translation);
            if (direction === "toNative") {
              // User searched in learned language, got native translation
              fetchExamplesForTranslation(displayKey, word, t.translation, learnedLang, nativeLang);
            } else {
              // User searched in native language, got learned translation
              fetchExamplesForTranslation(displayKey, t.translation, word, learnedLang, nativeLang);
            }
          });
        }
      })
      .catch((err) => {
        setIsLoading(false);
        setError("Failed to get translations. Please try again.");
        console.error(err);
      });
  }

  // A sentence or a message is read word by word in the text reader, which
  // also guesses its language (and says so when it is not the learned one)
  function readAsText(text) {
    setIsLoading(true);
    setError("");
    setNotice("");
    api.addShortText(
      text.slice(0, MAX_SHARED_TEXT_CHARS), // the API keeps at most this much
      {},
      // Back from the reader returns here, not to History
      ({ id }) => history.push(`/texts/read?id=${id}`, { backTo: "/translate" }),
      (errorMessage) => {
        setIsLoading(false);
        setError(readableApiError(errorMessage, strings.couldNotReadText));
      },
    );
  }

  // Too long to look up: the button offers to read it interactively instead,
  // and the learner decides. Whatever the direction: the reader guesses the
  // text's language itself (a long Danish paste while set to ro→da reads as
  // Danish), and says when it is not the learned one.
  const readsInteractively = (text) => isTooLongToTranslate(text);

  function handleSearch(e) {
    e.preventDefault();
    const word = searchWord.trim();
    // Not while one is running: Enter reaches here even with the button disabled
    if (!word || isLoading) return;
    if (readsInteractively(word)) readAsText(word);
    else performSearch(word);
  }

  function clearResults() {
    setTranslations([]);
    setHasSearched(false);
    setError("");
    setNotice("");
  }

  function clearInput() {
    setSearchWord("");
    clearResults();
    inputRef.current?.focus();
  }

  // Enter translates, as in a one-line field; Shift+Enter starts a new line.
  // handleSearch directly: form.requestSubmit() is missing before iOS 16.
  function submitOnEnter(e) {
    if (isSubmitEnter(e)) handleSearch(e);
  }

  // One line to start with, growing with the text (typed, pasted, or from
  // the virtual keyboard)
  useLayoutEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight + 3}px`; // + the borders
  }, [searchWord]);

  // One tap: a word or a phrase on the clipboard is looked up at once;
  // anything else (a longer text, or something that isn't words) waits in the
  // field, for the learner to decide. When the clipboard can't be read, the
  // field is ready for a paste by hand.
  async function pasteFromClipboard() {
    if (isLoading) return;
    const text = (await readClipboard()).trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    // The previous word's results (or its "no translations") are not about this text
    clearResults();
    setSearchWord(text);
    if (looksLikeWords(text)) performSearch(text);
  }

  function choosePhoto(e) {
    if (Capacitor.getPlatform() === "android") setPhotoMenuAnchor(e.currentTarget);
    else photoInputRef.current?.click();
  }

  function closePhotoMenu() {
    setPhotoMenuAnchor(null);
  }

  function pickFrom(inputRef) {
    closePhotoMenu();
    inputRef.current?.click();
  }

  // A photo of a sign, a flyer, a letter: its text goes into the field like a
  // paste, so the learner sees what was read (and can correct it) before
  // translating or reading it. The photo itself is not kept.
  async function readPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same photo again is a new choice
    if (!file || isLoading) return;
    clearResults();
    setError("");
    setIsLoading(true);
    const atStart = { ...latestInputRef.current };
    const failed = (errorMessage) => {
      setIsLoading(false);
      setError(readableApiError(errorMessage, strings.couldNotReadPhoto));
    };
    try {
      const photo = await shrinkPhoto(file);
      api.textFromImage(
        photo,
        ({ text }) => {
          setIsLoading(false);
          if (learnerMovedOn(atStart, latestInputRef.current)) return;
          if (!text) {
            setNotice(strings.noTextOnPhoto);
            return;
          }
          setSearchWord(text);
          if (looksLikeWords(text)) performSearch(text);
        },
        failed,
      );
    } catch (error) {
      failed(error?.message);
    }
  }

  // displayKey: the key used for caching (based on what's displayed in UI)
  // word: the word in learned language (for generating examples)
  // translation: the translation in native language
  function fetchExamplesForTranslation(displayKey, word, translation, fromLang, toLang) {
    setExamplesState((prev) => ({
      ...prev,
      [displayKey]: { loading: true, examples: [], error: "" },
    }));

    api.getGeneratedExamples(
      word,
      fromLang,
      toLang,
      (examples) => {
        // Extract just the sentence text from examples (may be objects or strings)
        const exampleSentences = (examples || []).map((ex) => (typeof ex === "string" ? ex : ex.sentence || ex));
        setExamplesState((prev) => ({
          ...prev,
          [displayKey]: { loading: false, examples: exampleSentences, error: "" },
        }));

        // Now fetch the learning card preview with the examples
        fetchCardPreview(displayKey, word, translation, fromLang, toLang, exampleSentences);
      },
      () => {
        setExamplesState((prev) => ({
          ...prev,
          [displayKey]: { loading: false, examples: [], error: "Could not load examples" },
        }));
      },
      translation, // Pass translation for meaning-specific examples
      // No level: the API writes and picks examples at the learner's own.
    );
  }

  function fetchCardPreview(displayKey, word, translation, fromLang, toLang, examples) {
    setCardPreviews((prev) => ({
      ...prev,
      [displayKey]: { loading: true, card: null, error: "" },
    }));

    api.previewLearningCard(
      word,
      translation,
      fromLang,
      toLang,
      examples,
      (card) => {
        setCardPreviews((prev) => ({
          ...prev,
          [displayKey]: { loading: false, card: card, error: "" },
        }));
      },
      () => {
        setCardPreviews((prev) => ({
          ...prev,
          [displayKey]: { loading: false, card: null, error: "" },
        }));
      },
    );
  }

  function handleAdd(translation) {
    const key = getTranslationKey(translation);
    const state = examplesState[key];

    if (state?.loading) {
      toast.error("Please wait for examples to load");
      return;
    }

    const examples = state?.examples || [];
    const searchedWord = searchWordRef.current;

    // Always add word in learned language with translation in native language
    const wordToLearn = direction === "toNative" ? searchedWord : translation;
    const nativeTranslation = direction === "toNative" ? translation : searchedWord;

    setAddingKey(key);

    api.addWordToLearning(
      wordToLearn,
      nativeTranslation,
      learnedLang,
      nativeLang,
      examples,
      (result) => {
        setAddingKey(null);
        setAddedTranslations((prev) => new Set([...prev, key]));
        updateExercisesCounter();

        const card = result.learning_card;
        const bookmarkId = result.bookmark_id;

        const handleUndo = () => {
          api.deleteBookmark(bookmarkId, () => {
            setAddedTranslations((prev) => {
              const newSet = new Set(prev);
              newSet.delete(key);
              return newSet;
            });
            updateExercisesCounter();
            toast.info("Removed from exercises");
          });
        };

        toast.success(
          <span>
            Added "{card.word}" to exercises{" "}
            <span onClick={handleUndo} style={{ textDecoration: "underline", cursor: "pointer" }}>
              Undo
            </span>
          </span>,
        );
      },
      (error) => {
        setAddingKey(null);
        const message = error?.detail || error?.error || "Failed to add word";
        toast.error(message);
      },
    );
  }

  function handleReport(translation) {
    const key = getTranslationKey(translation);
    const searchedWord = searchWordRef.current;

    const wordToReport = direction === "toNative" ? searchedWord : translation;
    const translationToReport = direction === "toNative" ? translation : searchedWord;

    api.reportMeaning(
      wordToReport,
      translationToReport,
      learnedLang,
      nativeLang,
      "bad_examples",
      null,
      () => {
        setReportedTranslations((prev) => new Set([...prev, key]));
        toast.success("Thanks for the feedback!");
      },
      () => {
        toast.error("Failed to submit report");
      },
    );
  }

  return (
    <>
      <s.DirectionSelector>
        <s.LanguageLabel>{languageName(sourceLang)}</s.LanguageLabel>
        <s.SwapButton type="button" onClick={swapDirection} title="Swap languages">
          <SwapHorizIcon />
        </s.SwapButton>
        <s.LanguageLabel>{languageName(targetLang)}</s.LanguageLabel>
      </s.DirectionSelector>

      <form onSubmit={handleSearch}>
        <s.SearchContainer>
          <s.InputRow>
            <s.FieldWithClear>
              <s.TranslateInput
                id="translate-input"
                rows={1}
                placeholder={`Type in ${languageName(sourceLang)}...`}
                value={searchWord}
                onChange={(e) => setSearchWord(e.target.value)}
                onKeyDown={submitOnEnter}
                // Return translates (a phone keyboard has no Shift+Enter), so
                // the key says so
                enterKeyHint="go"
                autoFocus
                lang={sourceLang}
                spellCheck={true}
                ref={inputRef}
                inputMode={showVirtualKeyboard && !isKeyboardCollapsed ? "none" : undefined}
              />
              {searchWord && (
                <s.ClearButton type="button" onClick={clearInput} aria-label={strings.clear} title={strings.clear}>
                  <CloseRoundedIcon fontSize="small" />
                </s.ClearButton>
              )}
            </s.FieldWithClear>
            <s.FieldSideButton
              type="button"
              onClick={pasteFromClipboard}
              aria-label={strings.paste}
              title={strings.paste}
            >
              <ContentPasteRoundedIcon fontSize="small" />
            </s.FieldSideButton>
            <s.FieldSideButton
              type="button"
              onClick={choosePhoto}
              disabled={isLoading}
              aria-label={strings.textFromPhoto}
              title={strings.textFromPhoto}
            >
              <PhotoCameraOutlinedIcon fontSize="small" />
            </s.FieldSideButton>
            {/* A phone's browser and iOS offer the camera or the library */}
            <input ref={photoInputRef} type="file" accept="image/*" hidden onChange={readPhoto} />
            {/* The Android app opens the camera only with `capture`, and only the
                library without it (Capacitor's BridgeWebChromeClient), so there
                it is one input each, chosen from a menu */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={readPhoto}
            />
            <Menu anchorEl={photoMenuAnchor} open={Boolean(photoMenuAnchor)} onClose={closePhotoMenu}>
              <MenuItem onClick={() => pickFrom(cameraInputRef)}>{strings.takePhoto}</MenuItem>
              <MenuItem onClick={() => pickFrom(photoInputRef)}>{strings.choosePhoto}</MenuItem>
            </Menu>
          </s.InputRow>

          {showVirtualKeyboard && (
            <VirtualKeyboard
              languageCode={sourceLang}
              onInput={(newValue) => setSearchWord(newValue)}
              currentValue={searchWord}
              inputRef={inputRef}
              onCollapsedChange={setIsKeyboardCollapsed}
            />
          )}

          {showSpecialCharBar && (
            <SpecialCharacterBar
              languageCode={sourceLang}
              onKeyPress={(newValue) => setSearchWord(newValue)}
              currentValue={searchWord}
              inputRef={inputRef}
            />
          )}

          <s.TranslateButton type="submit" disabled={isLoading || !searchWord.trim()}>
            {isLoading ? "..." : readsInteractively(searchWord) ? strings.translateInteractively : "Translate"}
          </s.TranslateButton>
        </s.SearchContainer>
      </form>

      {error && <s.ErrorMessage>{error}</s.ErrorMessage>}
      {notice && <s.Notice>{notice}</s.Notice>}

      {isLoading && <LoadingAnimation />}

      {!isLoading && hasSearched && translations.length === 0 && (
        <s.NoResults>No translations found for "{searchWordRef.current}"</s.NoResults>
      )}

      {!isLoading && translations.length > 0 && (
        <s.ResultsContainer>
          <s.ResultsHeader>
            Translations for <b>{searchWordRef.current}</b>
            {direction === "toNative" && (
              <s.SpeakButton
                onClick={() => speak(searchWordRef.current, learnedLang)}
                disabled={isSpeaking}
                title="Listen to pronunciation"
              >
                <VolumeUpIcon fontSize="small" />
              </s.SpeakButton>
            )}
          </s.ResultsHeader>

          {translations.map((t, index) => {
            const key = getTranslationKey(t.translation);
            const isAdded = addedTranslations.has(key);
            const isAdding = addingKey === key;
            const state = examplesState[key] || { loading: false, examples: [], error: "" };
            const cardState = cardPreviews[key] || { loading: false, card: null, error: "" };
            const examplesLoading = state.loading;
            const hasExamples = state.examples.length > 0;
            const card = cardState.card;
            // Skip examples for long phrases (4+ words)
            const isLongPhrase = searchWordRef.current.split(/\s+/).length > 3;
            const isReported = reportedTranslations.has(key);
            const isCardLoading = examplesLoading || cardState.loading;

            return (
              <s.TranslationCard key={index}>
                <s.TranslationHeader>
                  <s.TranslationInfo>
                    <s.TranslationRow>
                      <s.TranslationText>{t.translation}</s.TranslationText>
                      {direction === "toLearned" && (
                        <s.SpeakButton
                          onClick={() => speak(t.translation, learnedLang)}
                          disabled={isSpeaking}
                          title="Listen to pronunciation"
                        >
                          <VolumeUpIcon fontSize="small" />
                        </s.SpeakButton>
                      )}
                    </s.TranslationRow>
                    <s.TranslationSource>{t.service_name}</s.TranslationSource>
                  </s.TranslationInfo>

                  {isAdded ? (
                    <s.AddedBadge>
                      <CheckCircleOutlineIcon fontSize="small" />
                      Added
                    </s.AddedBadge>
                  ) : !isLongPhrase ? (
                    <s.AddButton
                      onClick={() => handleAdd(t.translation)}
                      disabled={examplesLoading || cardState.loading || isAdding}
                    >
                      {isAdding ? "Adding..." : examplesLoading || cardState.loading ? "..." : "Add to exercises"}
                    </s.AddButton>
                  ) : null}
                </s.TranslationHeader>

                {!isLongPhrase && (
                  <s.ExamplesSection>
                    {card?.explanation && (
                      <s.CardInfo>
                        <s.CardExplanation>{card.explanation}</s.CardExplanation>
                      </s.CardInfo>
                    )}

                    {(examplesLoading || cardState.loading) && <s.ExamplesLoading>Loading...</s.ExamplesLoading>}

                    {state.error && <s.NoExamples>{state.error}</s.NoExamples>}

                    {!examplesLoading && !cardState.loading && !state.error && !hasExamples && (
                      <s.NoExamples>No examples available</s.NoExamples>
                    )}

                    {hasExamples &&
                      state.examples.map((example, exIndex) => {
                        const wordToHighlight = direction === "toNative" ? searchWordRef.current : t.translation;
                        return (
                          <s.ExampleRow key={exIndex}>
                            <s.ExampleText>{highlightTargetWord(example, wordToHighlight)}</s.ExampleText>
                          </s.ExampleRow>
                        );
                      })}

                    {!isCardLoading &&
                      (isReported ? (
                        <s.ReportedBadge>
                          <FlagOutlinedIcon fontSize="small" />
                          Reported
                        </s.ReportedBadge>
                      ) : (
                        <s.ReportButton
                          onClick={() => handleReport(t.translation)}
                          title="Report issue with this translation"
                        >
                          <FlagOutlinedIcon fontSize="small" />
                        </s.ReportButton>
                      ))}
                  </s.ExamplesSection>
                )}
              </s.TranslationCard>
            );
          })}
        </s.ResultsContainer>
      )}
    </>
  );
}
