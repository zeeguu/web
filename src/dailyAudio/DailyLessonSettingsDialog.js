import React, { useContext, useEffect, useState } from "react";
import { Dialog } from "../components/DialogWrapper";
import SuggestionSelector, { pillToBackend, backendToPill } from "./SuggestionSelector";
import { PillRow, SelectablePill, SettingLabel, SettingHint, SettingGroup } from "./SuggestionSelector.sc";
import Button from "../pages/_pages_shared/Button.sc";
import { zeeguuOrange } from "../components/colors";
import { UserContext } from "../contexts/UserContext";
import { isA0Learner } from "../utils/misc/userCefrLevel";
import ToggleOption from "../components/Toggles/ToggleOption";

// At A0 the learner drills their own role in the dialogue. Who they speak as is
// theirs to say, never guessed from their name. There is no "either": in
// languages where the words depend on the speaker's gender (French, Bulgarian…)
// it made the learner's gender change from one lesson to the next. Stored as the
// audio_lesson_character user preference; old app versions may still have
// stored "either", which counts as not chosen. Set here: it is about what the
// lessons say, not how fast (the Pace page has the length).
const CHARACTERS = [
  { value: "man", label: "A man" },
  { value: "woman", label: "A woman" },
];
const isCharacter = (value) => CHARACTERS.some((c) => c.value === value);

// How a Vocabulary lesson is made, as the audio_lesson_words and
// audio_lesson_word_priority user preferences (api: UserPreference). The API
// always sends both, with their defaults when the learner never chose.
const WORD_COUNTS = ["2", "3", "4", "5"];
// A rough length for each word, for the hint under the word count: a one-word
// lesson on 2 Dec 2026 was 4:52. The learner's time to answer and repetition
// make it longer or shorter, which the hint says rather than computes.
const MINUTES_PER_WORD = 5;
const lengthHint = (words) => `About ${Number(words) * MINUTES_PER_WORD} minutes at your pace.`;
const WORD_PRIORITIES = [
  {
    value: "struggling",
    label: "Struggling",
    description: "Words you got wrong lately come first.",
  },
  // Stored as "due"; shown as "Scheduled", which says it without the jargon
  { value: "due", label: "Scheduled", description: "Words your practice has lined up come first." },
];

// Whether a new lesson is made every day: a switch, the control people know
// for on/off. Off only stops that: a lesson can still be made on the Listen
// page whenever the learner wants, which the switch says when it is off.

function Choice({ id, label, options, value, onChange, hint }) {
  return (
    <SettingGroup>
      <SettingLabel id={id}>{label}</SettingLabel>
      <PillRow role="radiogroup" aria-labelledby={id}>
        {options.map((option) => (
          <SelectablePill
            key={option.value}
            type="button"
            $selected={value === option.value}
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </SelectablePill>
        ))}
      </PillRow>
      {hint && <SettingHint>{hint}</SettingHint>}
    </SettingGroup>
  );
}

/**
 * Setup / "Change daily topic" dialog. Hosts the lesson-type selector and
 * persists the per-language daily-lesson preference. The dialog never
 * generates audio itself — it hands the chosen (type, suggestion) back to the
 * parent via onSubmit, which owns the generation state machine and progress UI.
 *
 * onSubmit(backendType, verbatimSuggestion, generateNow, enabled):
 *   generateNow=true  → first-ever setup: generate today's lesson now
 *   generateNow=false → reconfigure: save; the change applies from the next
 *                       scheduled lesson (we never regenerate the same day)
 *   enabled           → daily lessons on (true) or off (false) as changed here,
 *                       undefined when unchanged: configuring turns them on,
 *                       so the parent sets this once the configuration is saved
 * onDailyChanged(): only on/off changed, and is saved: the parent shows it
 * suggestedSituations: what the API suggests after the latest situation lesson
 *   (its next_situations), offered first in the situation picker above A0
 */
export default function DailyLessonSettingsDialog({
  api,
  initialType,
  initialSuggestion,
  alreadySubscribed,
  onSubmit,
  onDailyChanged,
  onDismiss,
  suggestedSituations = [],
}) {
  // At A0 every lesson is a situation the learner learns to get through (see
  // future-work/a0-audio-lessons.md in the docs repo): no Vocabulary, no Topic.
  const { userDetails, setUserPreferences } = useContext(UserContext);
  const a0 = isA0Learner(userDetails);
  const types = a0 ? ["situation"] : undefined;

  // The primary button is always meaningful: with no pending change it's a
  // "Close" that just dismisses; once the user edits something it morphs into
  // the active orange "Save settings". No dead greyed-out slab.
  const [pillType, setPillType] = useState(a0 ? "situation" : initialType ? backendToPill(initialType) : "topic");
  // Per-type subject so switching pills — or to Vocabulary and back — never
  // clobbers what was typed for Topic vs Situation.
  const [subjectByType, setSubjectByType] = useState(() => ({
    topic: initialType === "topic" ? initialSuggestion || "" : "",
    situation: initialType === "situation" ? initialSuggestion || "" : "",
  }));
  const [autoDisabled, setAutoDisabled] = useState(false);

  // null until the saved choice is loaded; the choice is not shown before then.
  // "" once loaded when the learner has not chosen yet.
  const [savedCharacter, setSavedCharacter] = useState(null);
  const [character, setCharacter] = useState(null);
  const [saveError, setSaveError] = useState(false);

  // How Vocabulary lessons are made: null until loaded, and then shown.
  const [savedVocabulary, setSavedVocabulary] = useState(null);
  const [vocabulary, setVocabulary] = useState(null);

  // Whether a lesson comes every day: "on" / "off", null until loaded and
  // when daily lessons are not set up yet (setting them up turns them on).
  const language = userDetails?.learned_language;
  const [savedDaily, setSavedDaily] = useState(null);
  const [daily, setDaily] = useState(null);

  useEffect(() => {
    if (!alreadySubscribed || !api.getDailySubscription) return;
    let cancelled = false;
    api.getDailySubscription(
      language,
      (sub) => {
        if (cancelled || !sub?.lesson_type) return;
        const value = sub.enabled ? "on" : "off";
        setSavedDaily(value);
        setDaily(value);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [api, language, alreadySubscribed]);

  useEffect(() => {
    api
      .getUserPreferences()
      .then((preferences) => {
        if (a0) {
          const value = isCharacter(preferences.audio_lesson_character) ? preferences.audio_lesson_character : "";
          setSavedCharacter(value);
          setCharacter(value);
        } else if (preferences.audio_lesson_words && preferences.audio_lesson_word_priority) {
          const value = {
            audio_lesson_words: preferences.audio_lesson_words,
            audio_lesson_word_priority: preferences.audio_lesson_word_priority,
          };
          setSavedVocabulary(value);
          setVocabulary(value);
        }
      })
      .catch(() => {});
  }, [api, a0]);

  // Vocabulary needs enough study words; disable the pill when there aren't.
  useEffect(() => {
    if (a0) return;
    api.checkDailyLessonFeasibility(
      (data) => {
        setAutoDisabled(!data.feasible);
        if (!data.feasible) setPillType((t) => (t === "auto" ? "topic" : t));
      },
      () => setAutoDisabled(false),
    );
  }, [api, a0]);

  const needsSubject = pillType === "topic" || pillType === "situation";
  const currentSubject = needsSubject ? subjectByType[pillType] : "";
  const setCurrentSubject = (val) => setSubjectByType((prev) => ({ ...prev, [pillType]: val }));
  const canSubmit = !needsSubject || currentSubject.trim().length > 0;

  const submit = (regenerate, enabled) => {
    if (!canSubmit) return;
    // Store the subject exactly as typed; Vocabulary carries no subject.
    const args = [pillToBackend(pillType), needsSubject ? currentSubject : "", regenerate];
    onSubmit(...(enabled === undefined ? args : [...args, enabled]));
  };

  // Did the user actually pick something different from their current setup?
  // Save stays disabled until they do.
  const initialSubject = initialType === "topic" || initialType === "situation" ? (initialSuggestion || "").trim() : "";
  const changed =
    pillToBackend(pillType) !== (initialType || null) || (needsSubject ? currentSubject.trim() : "") !== initialSubject;
  const characterChanged = a0 && character !== savedCharacter;
  // Saved only with Vocabulary chosen: the other types do not use them.
  const vocabularyChanged =
    pillType === "auto" &&
    vocabulary !== null &&
    (vocabulary.audio_lesson_words !== savedVocabulary.audio_lesson_words ||
      vocabulary.audio_lesson_word_priority !== savedVocabulary.audio_lesson_word_priority);
  const dailyChanged = daily !== null && daily !== savedDaily;
  const hasChanges = (canSubmit && changed) || characterChanged || vocabularyChanged || dailyChanged;
  // At A0 nothing saves until the learner says who they speak as.
  const characterMissing = a0 && savedCharacter !== null && !character;
  const canSave = hasChanges && !characterMissing;

  // First-ever setup generates today's lesson now; reconfiguring an existing
  // subscription only saves — the change applies from the next scheduled lesson
  // (we never regenerate the same day).
  const handleSaveClick = () => {
    if (!canSave) return;
    const enabled = dailyChanged ? daily === "on" : undefined;
    const saveSituation = () => {
      // Configuring turns daily lessons on: with them known, their state goes
      // along with every change, so a learner who has them off keeps them off.
      if (canSubmit && changed) return submit(!alreadySubscribed, daily === null ? undefined : daily === "on");
      if (!dailyChanged) return onDismiss();
      api.setDailySubscriptionEnabled(
        language,
        enabled,
        () => {
          onDailyChanged?.();
          onDismiss();
        },
        () => setSaveError(true),
      );
    };
    const preferences = {
      ...(characterChanged ? { audio_lesson_character: character } : {}),
      ...(vocabularyChanged ? vocabulary : {}),
    };
    setSaveError(false);
    if (Object.keys(preferences).length === 0) return saveSituation();
    // The preferences first: a lesson generated right after must already use them.
    api.saveUserPreferences(
      preferences,
      () => {
        // Others read these from the context: the Listen page's settings card.
        setUserPreferences?.((current) => (current ? { ...current, ...preferences } : current));
        saveSituation();
      },
      () => setSaveError(true),
    );
  };

  // Unchanged → "Close"; changed → orange "Save settings". Reserving the
  // brand orange for the action that actually persists makes "there's something
  // to save" legible at a glance. Both are the shared pill Button: "Close" is
  // its grey outline variant, which reads as a button and not as another field
  // (a flat grey box looked just like the text input above it).
  // With changes but no character chosen yet, "Save settings" shows but stays
  // disabled, so what was picked is not lost to a "Close"; the hint by the
  // character pills says why.
  const primaryButton = canSave ? (
    <Button className="full-width-btn small" onClick={handleSaveClick}>
      Save settings
    </Button>
  ) : hasChanges ? (
    <Button className="full-width-btn small" disabled style={{ opacity: 0.5, cursor: "default" }}>
      Save settings
    </Button>
  ) : (
    <Button className="full-width-btn small grey" onClick={onDismiss}>
      Close
    </Button>
  );

  return (
    <Dialog
      onDismiss={onDismiss}
      aria-label="Daily lesson settings"
      style={{
        background: "var(--card-bg)",
        color: "var(--text-primary)",
        borderRadius: "16px",
        width: "min(86vw, 330px)",
        padding: "1.5rem",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        boxShadow: "0 16px 48px rgba(0, 0, 0, 0.6)",
      }}
    >
      {/* The daily lessons: what they are about, and whether they come. The
          same name as the "Daily lessons" row that opens it. How they are said
          is the Pace page, the row under it. */}
      <h2 style={{ margin: "0 0 16px", fontSize: "1.25rem", color: zeeguuOrange }}>
        Daily lessons
      </h2>

      <SuggestionSelector
        suggestionType={pillType}
        setSuggestionType={setPillType}
        suggestion={currentSubject}
        setSuggestion={setCurrentSubject}
        autoDisabled={autoDisabled}
        types={types}
        placeholder={a0 ? "A situation to get through, e.g. at the post office" : undefined}
        situationPicker={{ api, language, a0, suggested: suggestedSituations }}
      />

      {pillType === "auto" && vocabulary && (
        <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "18px" }}>
          <Choice
            id="vocabulary-words-label"
            label="Words per lesson"
            options={WORD_COUNTS.map((count) => ({ value: count, label: count }))}
            value={vocabulary.audio_lesson_words}
            onChange={(value) => setVocabulary((current) => ({ ...current, audio_lesson_words: value }))}
            hint={lengthHint(vocabulary.audio_lesson_words)}
          />
          <Choice
            id="vocabulary-priority-label"
            label="Word priority"
            options={WORD_PRIORITIES}
            value={vocabulary.audio_lesson_word_priority}
            onChange={(value) => setVocabulary((current) => ({ ...current, audio_lesson_word_priority: value }))}
            hint={WORD_PRIORITIES.find((p) => p.value === vocabulary.audio_lesson_word_priority)?.description}
          />
        </div>
      )}

      {a0 && savedCharacter !== null && (
        <SettingGroup style={{ marginTop: "20px" }}>
          <SettingLabel id="character-label">In the dialogues you speak as</SettingLabel>
          {!character && <SettingHint>Choose one: in many languages the words you say depend on it.</SettingHint>}
          <PillRow role="radiogroup" aria-labelledby="character-label">
            {CHARACTERS.map(({ value, label }) => (
              <SelectablePill
                key={value}
                type="button"
                $selected={character === value}
                role="radio"
                aria-checked={character === value}
                onClick={() => setCharacter(value)}
              >
                {label}
              </SelectablePill>
            ))}
          </PillRow>
        </SettingGroup>
      )}

      {daily && (
        <div style={{ marginTop: "16px", paddingTop: "8px", borderTop: "1px solid var(--border-light)" }}>
          <ToggleOption
            checked={daily === "on"}
            onToggle={(on) => setDaily(on ? "on" : "off")}
            label={
              <span style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "0.9rem" }}>
                New lesson every day
                {daily === "off" && <SettingHint>Off: make one on the Listen page when you want.</SettingHint>}
              </span>
            }
          />
        </div>
      )}

      <div style={{ marginTop: "24px", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
        {primaryButton}
        {saveError && (
          <p
            role="alert"
            style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)", textAlign: "center" }}
          >
            Could not save. Please try again.
          </p>
        )}
      </div>
    </Dialog>
  );
}
