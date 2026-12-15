import React, { useContext, useRef, useState } from "react";
import { UserContext } from "../contexts/UserContext";
import SettingsDialog from "./SettingsDialog";
import { savePreferences } from "../utils/preferences/savePreferences";
import { PillRow, SelectablePill, SettingLabel, SettingHint, SettingGroup } from "./SuggestionSelector.sc";

// The pace of the audio lessons, opened from the Listen page (LessonSettings) as
// the Schedule and the Lesson type are: an overlay, not a page to go to, and
// the only place to set them. Each step a pill with the API's short label ("5–10", "Twice"; the unit in the heading, so the five
// fit on a phone's line), and under them what the setting does. A tap saves
// at once.
//
// settings: GET audio_lesson_settings; setSettings: to show a change at once
// (the Pace row shows it too).

// The label of the step in effect, as GET audio_lesson_settings names it
// ("5–10 seconds", "each answer said twice")
const chosenLabel = (setting) => setting?.choices?.find((choice) => choice.value === setting.value)?.label;

// The pace in a few words, for the Pace row: "5–10 s to answer, said twice".
// Short enough for a phone: seconds as "s", and above A0 only how often the
// answer is said. At A0 the repetition is how often new words come back, too
// long to fit, so only the time to answer. null before the settings load.
export function paceValue(settings) {
  const answerTime = chosenLabel(settings?.answer_time);
  if (!answerTime) return null;
  const parts = [`${answerTime.replace(" seconds", " s")} to answer`];
  const said = !settings.a0 && /said .+$/.exec(chosenLabel(settings.repetition) || "");
  if (said) parts.push(said[0]);
  return parts.join(", ");
}

// api: lesson_tuning.LESSON_MINUTES_CHOICES; A0 only
const LESSON_MINUTES = ["5", "10", "15", "20", "25"];

function PaceChoice({ id, label, hint, options, value, onChange }) {
  return (
    <SettingGroup>
      <SettingLabel id={id}>{label}</SettingLabel>
      <PillRow role="radiogroup" aria-labelledby={id} style={{ flexWrap: "wrap" }}>
        {options.map((option) => (
          <SelectablePill
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            $selected={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.short}
          </SelectablePill>
        ))}
      </PillRow>
      {hint && <SettingHint>{hint}</SettingHint>}
    </SettingGroup>
  );
}

// onSettingsChanged: when the dialog closes after a step was saved, once (the
// Listen page then says when the change applies)
export default function PaceDialog({ api, settings, setSettings, onDismiss, onSettingsChanged }) {
  const { userPreferences, setUserPreferences } = useContext(UserContext);
  const [error, setError] = useState(false);
  const stepSaved = useRef(false);
  const close = () => {
    onDismiss();
    if (stepSaved.current) onSettingsChanged?.();
  };

  // false when nothing was sent (the preferences are not loaded yet): then
  // the learner is told, rather than shown a step that was not saved
  function save(key, value, onFailed) {
    setError(false);
    const sent = savePreferences({
      api,
      preferences: userPreferences,
      setUserPreferences,
      changes: { [key]: value },
      onSaved: () => (stepSaved.current = true),
      onFailed: () => {
        onFailed?.();
        setError(true);
      },
    });
    if (!sent) setError(true);
    return sent;
  }

  // A step of a setting from the endpoint: shown at once, then saved. A failed
  // save puts the step back, unless another tap changed it meanwhile.
  function choose(setting, key, value) {
    const before = settings[setting].value;
    const withValue = (current, v) => ({ ...current, [setting]: { ...current[setting], value: v } });
    const putBack = () =>
      setSettings((current) => (current[setting].value === value ? withValue(current, before) : current));
    setSettings((current) => withValue(current, value));
    if (!save(key, value, putBack)) putBack();
  }

  const answerTimes = settings?.answer_time?.choices;
  const repetitions = settings?.repetition?.choices;
  const minutes = settings?.a0 && userPreferences?.audio_lesson_minutes;

  return (
    <SettingsDialog title="Pace" onDismiss={close} close>
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        {answerTimes && (
          <PaceChoice
            id="pace-answer-time"
            label="Time to answer, in seconds"
            hint="How long the lesson waits for you to say the answer before it says it."
            options={answerTimes}
            value={settings.answer_time.value}
            onChange={(value) => choose("answer_time", "audio_lesson_answer_time", value)}
          />
        )}
        {repetitions && (
          <PaceChoice
            id="pace-repetition"
            label="Repetition"
            hint={settings.a0 ? "How often a new word comes back in the lesson." : "How often each answer is said after you."}
            options={repetitions}
            value={settings.repetition.value}
            onChange={(value) => choose("repetition", "audio_lesson_repetition", value)}
          />
        )}
        {minutes && (
          <PaceChoice
            id="pace-length"
            label="Lesson length, in minutes"
            options={LESSON_MINUTES.map((m) => ({ value: m, short: m, label: `About ${m} minutes` }))}
            value={minutes}
            onChange={(value) => save("audio_lesson_minutes", value)}
          />
        )}
      </div>
      {error && (
        <p role="alert" style={{ margin: "12px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Could not save. Please try again.
        </p>
      )}
    </SettingsDialog>
  );
}
