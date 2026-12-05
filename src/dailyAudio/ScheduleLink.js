import React, { useState } from "react";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import SettingsDialog from "./SettingsDialog";
import { QuietButton } from "./QuietLink.sc";
import { PillRow, SelectablePill, SettingHint, SettingGroup } from "./SuggestionSelector.sc";

// When new lessons come: a quiet line under the lesson type card, next to the
// pace ("New lesson: every day ›"), opening a small dialog to change it. What
// the lessons are about is the card's; whether one is made each day is this.
// Off only stops that: a lesson can still be made on the Listen page whenever
// the learner wants, with the same lesson type.
//
// on: whether daily lessons are on. onChange(enabled, done): save it; done()
// once saved. A later step may offer morning or afternoon here.

// Off first, then how often: a later step may add the time of day under
// "Every day" (morning, afternoon). Which days belong with the daily goal.
export const SCHEDULES = [
  { value: false, label: "Off", description: "Make one on the Listen page whenever you want." },
  { value: true, label: "Every day", description: "A new lesson is ready for you every day." },
];

export const scheduleSummary = (on) => `New lesson: ${on ? "every day" : "off"}`;

export function ScheduleDialog({ on, onChange, onDismiss }) {
  const [saving, setSaving] = useState(false);
  const choose = (value) => {
    if (value === on || saving) return onDismiss();
    setSaving(true);
    onChange(value, onDismiss);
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
              aria-checked={on === option.value}
              $selected={on === option.value}
              onClick={() => choose(option.value)}
            >
              {option.label}
            </SelectablePill>
          ))}
        </PillRow>
        <SettingHint>{SCHEDULES.find((option) => option.value === on)?.description}</SettingHint>
      </SettingGroup>
    </SettingsDialog>
  );
}

export default function ScheduleLink({ on, onChange, style }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <QuietButton type="button" style={style} onClick={() => setOpen(true)}>
        <AccessTimeIcon style={{ fontSize: "1rem" }} aria-hidden="true" />
        {scheduleSummary(on)}
        <ChevronRightRoundedIcon style={{ fontSize: "1.1rem", marginLeft: "-4px" }} aria-hidden="true" />
      </QuietButton>
      {open && <ScheduleDialog on={on} onChange={onChange} onDismiss={() => setOpen(false)} />}
    </>
  );
}
