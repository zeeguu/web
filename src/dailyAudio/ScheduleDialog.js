import React, { useState } from "react";
import SettingsDialog from "./SettingsDialog";
import { PillRow, SelectablePill, SettingHint, SettingGroup } from "./SuggestionSelector.sc";

// When new lessons come: opened from the Schedule row of the lesson settings
// (LessonSettings). What the lessons are about is the lesson type's; whether
// one is made each day is this.
// Off only stops that: a lesson can still be made on the Listen page whenever
// the learner wants, with the same lesson type.
//
// on: whether daily lessons are on. onChange(enabled, done): save it; done()
// once saved, done(false) when it could not be. A pick saves and the dialog
// stays open, Close closes it. A later step may offer morning or afternoon here.

// Off first, then how often: a later step may add the time of day under
// "Every day" (morning, afternoon). Which days belong with the daily goal.
export const SCHEDULES = [
  { value: false, label: "Off", description: "Make one on the Listen page whenever you want." },
  { value: true, label: "Every day", description: "A new lesson is ready for you every day." },
];

export function ScheduleDialog({ on, onChange, onDismiss }) {
  // What is chosen, shown at once: the dialog stays open, so the note under
  // the pills says what the choice means. Put back if it could not be saved.
  const [value, setValue] = useState(on);
  const [saving, setSaving] = useState(false);
  const choose = (next) => {
    if (next === value || saving) return;
    const before = value;
    setValue(next);
    setSaving(true);
    onChange(next, (saved = true) => {
      setSaving(false);
      if (saved === false) setValue(before);
    });
  };
  return (
    <SettingsDialog title="Schedule" onDismiss={onDismiss} close>
      <SettingGroup>
        <PillRow role="radiogroup" aria-label="New lesson">
          {SCHEDULES.map((option) => (
            <SelectablePill
              key={option.label}
              type="button"
              role="radio"
              aria-checked={value === option.value}
              $selected={value === option.value}
              onClick={() => choose(option.value)}
            >
              {option.label}
            </SelectablePill>
          ))}
        </PillRow>
        <SettingHint>{SCHEDULES.find((option) => option.value === value)?.description}</SettingHint>
      </SettingGroup>
    </SettingsDialog>
  );
}
