import React, { useState } from "react";
import SettingsDialog from "./SettingsDialog";
import { CHARACTERS } from "./characters";
import { PillRow, SelectablePill, SettingHint } from "./SuggestionSelector.sc";

// Asked before an A0 lesson is made for a learner who never said who they
// speak as: one who set up daily lessons before the Lesson type dialog asked
// it, or who had the old "either". A tap saves it, then onChosen makes the
// lesson; from then on it is changed in Settings > Voices. Close makes none.
//
// onChosen(character): called once the preference is saved.
export default function RoleDialog({ api, onChosen, onDismiss }) {
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(false);

  function choose(character) {
    if (saving) return;
    setSaving(character);
    setError(false);
    // The preference first: the lesson made right after must use it
    api.saveUserPreferences(
      { audio_lesson_character: character },
      () => onChosen(character),
      () => {
        setSaving(null);
        setError(true);
      },
    );
  }

  return (
    <SettingsDialog title="In the dialogues you speak as" onDismiss={onDismiss} close>
      <SettingHint style={{ display: "block", margin: "0 0 12px" }}>In many languages the words you say depend on it.</SettingHint>
      <PillRow role="radiogroup" aria-label="In the dialogues you speak as">
        {CHARACTERS.map(({ value, label }) => (
          <SelectablePill
            key={value}
            type="button"
            role="radio"
            aria-checked={saving === value}
            $selected={saving === value}
            onClick={() => choose(value)}
          >
            {label}
          </SelectablePill>
        ))}
      </PillRow>
      {error && (
        <p role="alert" style={{ margin: "12px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Could not save. Please try again.
        </p>
      )}
    </SettingsDialog>
  );
}
