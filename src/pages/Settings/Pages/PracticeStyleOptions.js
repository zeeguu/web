import { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { UserContext } from "../../../contexts/UserContext";
import { APIContext } from "../../../contexts/APIContext";
import SessionStorage from "../../../assorted/SessionStorage";
import ToggleOption from "../../../components/Toggles/ToggleOption";
import FullWidthErrorMsg from "../../../components/FullWidthErrorMsg.sc";
import useBookmarkAutoPronounce from "../../../hooks/useBookmarkAutoPronounce";
import { parseExerciseFamilies } from "../../../exercises/exerciseFamilies";
import {
  PRODUCE,
  SENTENCES,
  TAP,
  TYPE,
  UNDERSTAND,
  WORDS,
  describePracticeGrid,
  gridFromFamilies,
  parsePracticeGrid,
  serializePracticeGrid,
  toggleGridChoice,
} from "../../../exercises/practiceGrid";
import Tag from "../../_pages_shared/Tag.sc";
import * as s from "./ReadingSettings.sc";
import { SectionContainer, SectionHeading } from "./FeedPreferences.sc";

const PREF_AUDIO_EXERCISES = "audio_exercises";
const PREF_VARY_EXERCISE_CONTEXTS = "vary_exercise_contexts";
const PREF_EXERCISE_FAMILIES = "exercise_families";
const PREF_FLASHCARD_SELF_GRADE = "flashcard_self_grade";
const PREF_PRACTICE_GRID = "practice_grid";
const PRACTICE_CONFIG_KEY = "practice_config";

// One row per choice of the practice grid: what it is about, then its two
// chips side by side at equal width, the same on every screen.
const GridRow = styled.div`
  margin-bottom: 1.25rem;
`;

const GridRowLabel = styled.div`
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 0.4rem;
`;

const GridChips = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  max-width: 24rem;

  & > button {
    margin: 0;
    flex-direction: column;
    align-items: center;
    gap: 0;
    padding: 0.45rem 0.75rem;
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.3;
  }
`;

// The languages of a direction, under its name on the chip.
const ChipDetail = styled.span`
  font-size: 0.72rem;
  font-weight: 500;
  opacity: 0.75;
`;

// The sections as the cards of the other settings pages (Notifications).
const SettingsCards = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const GridSummary = styled.p`
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.4;
  color: var(--text-secondary);
`;

function shortLangCode(code, fallback) {
  const base = (code || "").split("-")[0].trim().toUpperCase();
  return base || fallback;
}

function parseStrictBool(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

// The learner's practice grid: as the api sends it, or (from an api that does
// not send it yet) what their exercise families amount to. Null until the api
// has sent either, so a web deploy ahead of the api never shows placebo chips.
function parsePracticeConfig(preferences) {
  const grid = parsePracticeGrid(preferences?.[PREF_PRACTICE_GRID]);
  if (grid) return grid;
  if (!parseExerciseFamilies(preferences?.[PREF_EXERCISE_FAMILIES])) return null;
  return gridFromFamilies(preferences[PREF_EXERCISE_FAMILIES], preferences[PREF_FLASHCARD_SELF_GRADE]);
}

function cachedPracticeConfig(preferences) {
  return {
    [PREF_PRACTICE_GRID]: preferences?.[PREF_PRACTICE_GRID],
    [PREF_EXERCISE_FAMILIES]: preferences?.[PREF_EXERCISE_FAMILIES],
    [PREF_FLASHCARD_SELF_GRADE]: preferences?.[PREF_FLASHCARD_SELF_GRADE],
  };
}

function isServerAudioEnabled(preferences) {
  return preferences?.[PREF_AUDIO_EXERCISES] !== "false";
}

function isSessionAudioExplicitlyDisabled() {
  return SessionStorage.getAudioExercisesEnabled() === "false";
}

function restoreSessionAudioIfMatching(expectedSerialized, previousRaw) {
  if (SessionStorage.getAudioExercisesEnabled() !== expectedSerialized) return;
  if (previousRaw === undefined || previousRaw === null) {
    sessionStorage.removeItem(SessionStorage.Keys.AudioExercisesEnabled);
  } else {
    SessionStorage.setAudioExercisesEnabled(previousRaw === "true");
  }
}

// The practice-style choices, shown on the Settings page and in the sheet
// the gear opens during an exercise session.
export default function PracticeStyleOptions() {
  const api = useContext(APIContext);
  const { session, userDetails, userPreferences, setUserPreferences } = useContext(UserContext);

  const [serverAudioOn, setServerAudioOn] = useState(() => isServerAudioEnabled(userPreferences));
  const [sessionAudioDisabled, setSessionAudioDisabled] = useState(() => isSessionAudioExplicitlyDisabled());
  // Tri-state: null until the API reports valid values, so a web deploy ahead
  // of the API never renders placebo switches.
  const [varyExerciseContexts, setVaryExerciseContexts] = useState(() =>
    parseStrictBool(userPreferences?.[PREF_VARY_EXERCISE_CONTEXTS]),
  );
  const [practiceConfig, setPracticeConfig] = useState(() => parsePracticeConfig(userPreferences));
  const [saveError, setSaveError] = useState(false);
  const [lastChoiceRefused, setLastChoiceRefused] = useState(false);
  const [autoPronounceBookmark, , toggleAutoPronounceState] = useBookmarkAutoPronounce();

  const mountedRef = useRef(true);
  const touchedKeysRef = useRef(new Set());
  const saveSeqRef = useRef({
    [PREF_AUDIO_EXERCISES]: 0,
    [PREF_VARY_EXERCISE_CONTEXTS]: 0,
    [PRACTICE_CONFIG_KEY]: 0,
  });
  const confirmedSeqRef = useRef({
    [PREF_AUDIO_EXERCISES]: 0,
    [PREF_VARY_EXERCISE_CONTEXTS]: 0,
    [PRACTICE_CONFIG_KEY]: 0,
  });
  // Last server-confirmed snapshot per key, so rapid toggles while offline
  // revert to what the server actually holds rather than an unconfirmed click.
  const confirmedRef = useRef({
    [PREF_VARY_EXERCISE_CONTEXTS]: {
      value: parseStrictBool(userPreferences?.[PREF_VARY_EXERCISE_CONTEXTS]),
      cached: userPreferences?.[PREF_VARY_EXERCISE_CONTEXTS],
    },
    [PRACTICE_CONFIG_KEY]: {
      value: parsePracticeConfig(userPreferences),
      cached: cachedPracticeConfig(userPreferences),
    },
    [PREF_AUDIO_EXERCISES]: {
      serverOn: isServerAudioEnabled(userPreferences),
      sessionDisabled: isSessionAudioExplicitlyDisabled(),
      sessionRaw: SessionStorage.getAudioExercisesEnabled(),
      cached: userPreferences?.[PREF_AUDIO_EXERCISES],
    },
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .getUserPreferences()
      .then((preferences) => {
        if (cancelled || !preferences) return;
        const updates = {};
        if (!touchedKeysRef.current.has(PREF_AUDIO_EXERCISES)) {
          const audioOn = isServerAudioEnabled(preferences);
          setServerAudioOn(audioOn);
          confirmedRef.current[PREF_AUDIO_EXERCISES] = {
            serverOn: audioOn,
            sessionDisabled: isSessionAudioExplicitlyDisabled(),
            sessionRaw: SessionStorage.getAudioExercisesEnabled(),
            cached: preferences[PREF_AUDIO_EXERCISES],
          };
          if (preferences[PREF_AUDIO_EXERCISES] !== undefined) {
            updates[PREF_AUDIO_EXERCISES] = preferences[PREF_AUDIO_EXERCISES];
          }
        }
        if (!touchedKeysRef.current.has(PREF_VARY_EXERCISE_CONTEXTS)) {
          const vary = parseStrictBool(preferences[PREF_VARY_EXERCISE_CONTEXTS]);
          setVaryExerciseContexts(vary);
          confirmedRef.current[PREF_VARY_EXERCISE_CONTEXTS] = {
            value: vary,
            cached: preferences[PREF_VARY_EXERCISE_CONTEXTS],
          };
          if (preferences[PREF_VARY_EXERCISE_CONTEXTS] !== undefined) {
            updates[PREF_VARY_EXERCISE_CONTEXTS] = preferences[PREF_VARY_EXERCISE_CONTEXTS];
          }
        }
        if (!touchedKeysRef.current.has(PRACTICE_CONFIG_KEY)) {
          const config = parsePracticeConfig(preferences);
          setPracticeConfig(config);
          confirmedRef.current[PRACTICE_CONFIG_KEY] = {
            value: config,
            cached: cachedPracticeConfig(preferences),
          };
          for (const [key, value] of Object.entries(cachedPracticeConfig(preferences))) {
            if (value !== undefined) updates[key] = value;
          }
        }
        if (setUserPreferences && Object.keys(updates).length > 0) {
          setUserPreferences((prev) => (prev && Object.keys(prev).length > 0 ? { ...prev, ...updates } : prev));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [session, api, setUserPreferences]);

  function updateCachedPreferences(entries, expectedCurrent) {
    if (!setUserPreferences) return;
    setUserPreferences((prev) => {
      if (!prev || Object.keys(prev).length === 0) return prev;
      if (expectedCurrent) {
        for (const [key, expectedVal] of Object.entries(expectedCurrent)) {
          if (prev[key] !== expectedVal) return prev;
        }
      }
      const next = { ...prev };
      for (const [key, value] of Object.entries(entries)) {
        if (value === undefined) delete next[key];
        else next[key] = value;
      }
      return next;
    });
  }

  function handleToggleVaryContexts(nextValue) {
    const serialized = nextValue ? "true" : "false";
    const seq = ++saveSeqRef.current[PREF_VARY_EXERCISE_CONTEXTS];

    touchedKeysRef.current.add(PREF_VARY_EXERCISE_CONTEXTS);
    setSaveError(false);
    setVaryExerciseContexts(nextValue);
    updateCachedPreferences({ [PREF_VARY_EXERCISE_CONTEXTS]: serialized });

    api.saveUserPreferences(
      { [PREF_VARY_EXERCISE_CONTEXTS]: serialized },
      () => {
        if (seq > confirmedSeqRef.current[PREF_VARY_EXERCISE_CONTEXTS]) {
          confirmedSeqRef.current[PREF_VARY_EXERCISE_CONTEXTS] = seq;
          confirmedRef.current[PREF_VARY_EXERCISE_CONTEXTS] = { value: nextValue, cached: serialized };
        }
      },
      () => {
        if (saveSeqRef.current[PREF_VARY_EXERCISE_CONTEXTS] !== seq) return;
        const confirmed = confirmedRef.current[PREF_VARY_EXERCISE_CONTEXTS];
        updateCachedPreferences(
          { [PREF_VARY_EXERCISE_CONTEXTS]: confirmed.cached },
          { [PREF_VARY_EXERCISE_CONTEXTS]: serialized },
        );
        if (!mountedRef.current) return;
        setVaryExerciseContexts(confirmed.value);
        setSaveError(true);
      },
    );
  }

  function handleTogglePracticeChoice(choice) {
    if (!practiceConfig) return;
    // At least one of each two stays on, so sessions are never empty.
    const nextConfig = toggleGridChoice(practiceConfig, choice);
    if (!nextConfig) {
      setLastChoiceRefused(true);
      return;
    }
    setLastChoiceRefused(false);

    // The api translates the grid into exercise_families for app builds that
    // only know those.
    const payload = { [PREF_PRACTICE_GRID]: serializePracticeGrid(nextConfig) };
    const seq = ++saveSeqRef.current[PRACTICE_CONFIG_KEY];

    touchedKeysRef.current.add(PRACTICE_CONFIG_KEY);
    setSaveError(false);
    setPracticeConfig(nextConfig);
    updateCachedPreferences(payload);

    api.saveUserPreferences(
      payload,
      () => {
        if (seq > confirmedSeqRef.current[PRACTICE_CONFIG_KEY]) {
          confirmedSeqRef.current[PRACTICE_CONFIG_KEY] = seq;
          confirmedRef.current[PRACTICE_CONFIG_KEY] = { value: nextConfig, cached: payload };
        }
      },
      () => {
        if (saveSeqRef.current[PRACTICE_CONFIG_KEY] !== seq) return;
        const confirmed = confirmedRef.current[PRACTICE_CONFIG_KEY];
        updateCachedPreferences({ [PREF_PRACTICE_GRID]: confirmed.cached[PREF_PRACTICE_GRID] }, payload);
        if (!mountedRef.current) return;
        setPracticeConfig(confirmed.value);
        setSaveError(true);
      },
    );
  }

  function handleToggleAudioExercises(nextValue) {
    const serialized = nextValue ? "true" : "false";
    const seq = ++saveSeqRef.current[PREF_AUDIO_EXERCISES];

    touchedKeysRef.current.add(PREF_AUDIO_EXERCISES);
    setSaveError(false);
    setServerAudioOn(nextValue);
    setSessionAudioDisabled(!nextValue);
    SessionStorage.setAudioExercisesEnabled(nextValue);
    updateCachedPreferences({ [PREF_AUDIO_EXERCISES]: serialized });

    api.saveUserPreferences(
      { [PREF_AUDIO_EXERCISES]: serialized },
      () => {
        if (seq > confirmedSeqRef.current[PREF_AUDIO_EXERCISES]) {
          confirmedSeqRef.current[PREF_AUDIO_EXERCISES] = seq;
          confirmedRef.current[PREF_AUDIO_EXERCISES] = {
            serverOn: nextValue,
            sessionDisabled: !nextValue,
            sessionRaw: serialized,
            cached: serialized,
          };
        }
      },
      () => {
        if (saveSeqRef.current[PREF_AUDIO_EXERCISES] !== seq) return;
        const confirmed = confirmedRef.current[PREF_AUDIO_EXERCISES];
        restoreSessionAudioIfMatching(serialized, confirmed.sessionRaw);
        updateCachedPreferences(
          { [PREF_AUDIO_EXERCISES]: confirmed.cached },
          { [PREF_AUDIO_EXERCISES]: serialized },
        );
        if (!mountedRef.current) return;
        setServerAudioOn(confirmed.serverOn);
        setSessionAudioDisabled(confirmed.sessionDisabled);
        setSaveError(true);
      },
    );
  }

  const audioChecked = serverAudioOn && !sessionAudioDisabled;
  const audioTemporarilyDisabled = serverAudioOn && sessionAudioDisabled;
  const learnedCode = shortLangCode(userDetails?.learned_language, "L2");
  const nativeCode = shortLangCode(userDetails?.native_language, "L1");

  function renderToggle({ key, label, description, checked, onToggle }) {
    return (
      <s.OptionRow key={key}>
        <ToggleOption
          checked={checked}
          onToggle={onToggle}
          className={checked ? "selected" : ""}
          label={
            <s.OptionText>
              <s.OptionLabel>{label}</s.OptionLabel>
              <s.OptionDescription>{description}</s.OptionDescription>
            </s.OptionText>
          }
        />
      </s.OptionRow>
    );
  }

  function renderChoiceRow(label, choices) {
    const chips = choices.map(([choice, chipLabel, detail]) => {
      const on = practiceConfig[choice];
      return (
        <Tag
          key={choice}
          type="button"
          className={on ? "soft selected" : ""}
          aria-pressed={on}
          onClick={() => handleTogglePracticeChoice(choice)}
        >
          {chipLabel}
          {detail && <ChipDetail>{detail}</ChipDetail>}
        </Tag>
      );
    });
    return (
      <GridRow role="group" aria-label={label}>
        <GridRowLabel>{label}</GridRowLabel>
        <GridChips>{chips}</GridChips>
      </GridRow>
    );
  }

  return (
    <s.PageBody>
      <SettingsCards>
        {practiceConfig !== null && (
          <SectionContainer>
            <SectionHeading>How to practice</SectionHeading>
            {renderChoiceRow("Words", [
              [SENTENCES, "In sentences"],
              [WORDS, "On their own"],
            ])}
            {renderChoiceRow("Direction", [
              [UNDERSTAND, "Understand", `${learnedCode} → ${nativeCode}`],
              [PRODUCE, "Produce", `${nativeCode} → ${learnedCode}`],
            ])}
            {renderChoiceRow("Answer by", [
              [TAP, "Tapping"],
              [TYPE, "Typing"],
            ])}
            <GridSummary aria-live="polite">
              You'll get: {describePracticeGrid(practiceConfig, learnedCode, nativeCode)}
            </GridSummary>
            {lastChoiceRefused && <s.SizeDescription>Keep at least one choice on in each row.</s.SizeDescription>}
          </SectionContainer>
        )}

        <SectionContainer>
          <SectionHeading>During practice</SectionHeading>
          {renderToggle({
            key: "audio-exercises",
            label: audioTemporarilyDisabled
              ? "Include audio exercises (Temporarily disabled)"
              : "Include audio exercises",
            description: "Include listening and dictation exercises in your practice sessions.",
            checked: audioChecked,
            onToggle: handleToggleAudioExercises,
          })}
          {varyExerciseContexts !== null &&
            renderToggle({
              key: "vary-contexts",
              label: "Vary example sentences",
              description:
                "Show a different example sentence each time you practice a word, so you learn the word itself rather than memorizing one sentence.",
              checked: varyExerciseContexts,
              onToggle: handleToggleVaryContexts,
            })}
          {renderToggle({
            key: "auto-pronounce",
            label: "Auto-pronounce words",
            description: "Play the pronunciation automatically after you complete an exercise.",
            checked: Boolean(autoPronounceBookmark),
            onToggle: toggleAutoPronounceState,
          })}
        </SectionContainer>
      </SettingsCards>

      {saveError && <FullWidthErrorMsg>Couldn't save your preference. Please try again.</FullWidthErrorMsg>}
    </s.PageBody>
  );
}
