import { useState } from "react";
import { fn } from "storybook/test";
import { UserContext } from "../contexts/UserContext";
import PaceDialog from "./PaceDialog";
import { ScheduleDialog } from "./ScheduleDialog";

// The Listen page's small settings dialogs on SettingsDialog (the Lesson type
// one has stories of its own: DailyLessonSettingsDialog)

// As the API labels the steps above A0 (GET audio_lesson_settings)
const settings = {
  a0: false,
  answer_time: {
    value: "0",
    choices: ["3–6", "4–8", "5–10", "6–12", "7–14"].map((s, i) => ({
      value: String(i - 2),
      label: `${s} seconds`,
      short: s,
    })),
  },
  repetition: {
    value: "0",
    choices: ["once", "twice", "three times"].map((t, i) => ({
      value: String(i - 1),
      label: `each answer said ${t}`,
      short: t[0].toUpperCase() + t.slice(1),
    })),
  },
};

const api = { saveUserPreferences: (prefs, ok) => ok("OK") };

function Pace() {
  const [current, setCurrent] = useState(settings);
  const [preferences, setPreferences] = useState({ daily_goal_minutes: "10" });
  return (
    <UserContext.Provider value={{ userPreferences: preferences, setUserPreferences: setPreferences }}>
      <PaceDialog api={api} settings={current} setSettings={setCurrent} onDismiss={fn()} />
    </UserContext.Provider>
  );
}

function Schedule({ initiallyOn }) {
  const [on, setOn] = useState(initiallyOn);
  return (
    <ScheduleDialog
      on={on}
      onChange={(value, done) => {
        setOn(value);
        done();
      }}
      onDismiss={fn()}
    />
  );
}

export default {
  title: "Audio Lessons/SettingsDialog",
  parameters: { layout: "fullscreen" },
};

export const PaceAboveA0 = { render: () => <Pace /> };

export const ScheduleOn = { render: () => <Schedule initiallyOn /> };

export const ScheduleOff = { render: () => <Schedule initiallyOn={false} /> };
