import React, { useContext, useState } from "react";
import { Dialog } from "../components/DialogWrapper";
import Button from "../pages/_pages_shared/Button.sc";
import { zeeguuOrange } from "../components/colors";
import { UserContext } from "../contexts/UserContext";
import { savePreferences } from "../utils/preferences/savePreferences";
import { PillRow, SelectablePill, SettingLabel, SettingHint, SettingGroup } from "./SuggestionSelector.sc";

// The pace of the audio lessons, opened from the Listen page (PaceLink) as
// the Schedule and the Lesson type are: an overlay, not a page to go to. The
// same settings as the Pace page (Settings > Pace), each step a short pill
// ("5–10", "Twice"; the unit in the heading, so the five fit on a phone's
// line), and under them what the setting does. A tap saves at once.
//
// settings: GET audio_lesson_settings; setSettings: to show a change at once
// (the link shows it too).

// api: lesson_tuning.LESSON_MINUTES_CHOICES; A0 only
const LESSON_MINUTES = ["5", "10", "15", "20", "25"];

// The labels as the API words them: lesson_tuning.answer_time_label and
// repetition_label (zeeguu/api, core/audio_lessons/lesson_tuning.py). A label
// these do not match is shown whole.

// "5–10 seconds" → "5–10"
export const shortAnswerTime = (label) => label.replace(/ seconds?$/, "");

// "each answer said twice" → "Twice"; "each new word comes back 5 times" → "5 times"
export function shortRepetition(label) {
  const match = /(?:said|comes back) (.+)$/.exec(label);
  const text = match ? match[1] : label;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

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

export default function PaceDialog({ api, settings, setSettings, onDismiss }) {
  const { userPreferences, setUserPreferences } = useContext(UserContext);
  const [error, setError] = useState(false);

  // false when nothing was sent (the preferences are not loaded yet): then
  // the learner is told, rather than shown a step that was not saved
  function save(key, value, onFailed) {
    setError(false);
    const sent = savePreferences({
      api,
      preferences: userPreferences,
      setUserPreferences,
      changes: { [key]: value },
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

  const answerTimes = settings?.answer_time?.choices.map((c) => ({ ...c, short: shortAnswerTime(c.label) }));
  const repetitions = settings?.repetition?.choices.map((c) => ({ ...c, short: shortRepetition(c.label) }));
  const minutes = settings?.a0 && userPreferences?.audio_lesson_minutes;

  return (
    <Dialog
      onDismiss={onDismiss}
      aria-label="Pace"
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
      <h2 style={{ margin: "0 0 16px", fontSize: "1.25rem", color: zeeguuOrange }}>Pace</h2>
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
      <div style={{ marginTop: "24px" }}>
        <Button className="full-width-btn small grey" onClick={onDismiss}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
