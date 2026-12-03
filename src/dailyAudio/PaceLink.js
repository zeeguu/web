import React, { useEffect, useState } from "react";
import { QuietButton } from "./QuietLink.sc";
import PaceDialog from "./PaceDialog";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

// Under the lesson type card on the Listen page: how the lessons are said, and
// a way to change it (PaceDialog, an overlay as the Schedule's is). A quiet
// line rather than a row of the card: the pace is set once and seldom changed,
// while the card says what comes next. The gear says it is a setting, and the
// values say what it is now, so the learner need not open it to know.

// The label of the step in effect, as GET audio_lesson_settings names it
// ("5–10 seconds", "each answer said twice")
const chosenLabel = (setting) => setting?.choices?.find((choice) => choice.value === setting.value)?.label;

// "Pace: 5–10 s to answer, said twice". Short enough for one line on a phone:
// seconds as "s", and above A0 only how often the answer is said. At A0 the
// repetition is how often new words come back, too long to fit, so only the
// time to answer. Without the settings (loading, or an API without them): "Pace".
export function paceSummary(settings) {
  const answerTime = chosenLabel(settings?.answer_time);
  if (!answerTime) return "Pace";
  const parts = [`${answerTime.replace(" seconds", " s")} to answer`];
  const said = !settings.a0 && /said .+$/.exec(chosenLabel(settings.repetition) || "");
  if (said) parts.push(said[0]);
  return `Pace: ${parts.join(", ")}`;
}

export default function PaceLink({ api, style }) {
  // null until loaded, and with an API that does not answer
  const [settings, setSettings] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    api?.getAudioLessonSettings?.(setSettings, () => {});
  }, [api]);
  return (
    <>
      <QuietButton type="button" style={style} onClick={() => setOpen(true)}>
        <SettingsOutlinedIcon style={{ fontSize: "1rem" }} aria-hidden="true" />
        {paceSummary(settings)}
        <ChevronRightRoundedIcon style={{ fontSize: "1.1rem", marginLeft: "-4px" }} aria-hidden="true" />
      </QuietButton>
      {open && <PaceDialog api={api} settings={settings} setSettings={setSettings} onDismiss={() => setOpen(false)} />}
    </>
  );
}
