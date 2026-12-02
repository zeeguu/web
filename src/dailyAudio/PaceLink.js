import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

// Under the daily lessons on the Listen page: how the lessons are said, as the
// Pace page sets them, and the way there. A quiet link rather than a row of the
// card above it: the pace is set once and seldom changed, while the card says
// what comes next. The gear says it is a setting, and the values say what it is
// now, so the learner need not open it to know.

const PaceAnchor = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--text-secondary);
  text-decoration: none;
`;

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
  useEffect(() => {
    api?.getAudioLessonSettings?.(setSettings, () => {});
  }, [api]);
  return (
    <PaceAnchor to="/account_settings/audio_lessons" style={style}>
      <SettingsOutlinedIcon style={{ fontSize: "1rem" }} aria-hidden="true" />
      {paceSummary(settings)}
      <ChevronRightRoundedIcon style={{ fontSize: "1.1rem", marginLeft: "-4px" }} aria-hidden="true" />
    </PaceAnchor>
  );
}
