import React, { useContext, useEffect, useState } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { UserContext } from "../contexts/UserContext";
import { chipLabel } from "./lessonTypeChip";
import { aboutLabel, comingUpLabel, vocabularyDetail } from "./nextLessonLabels";
import PaceDialog, { paceValue } from "./PaceDialog";
import { ScheduleDialog } from "./ScheduleDialog";
import {
  SettingsCard,
  SettingRow,
  SettingName,
  SettingValue,
  ValueText,
  ComingUp,
  Chevron,
} from "./LessonSettings.sc";

// Under today's lesson: what the lessons are about (Type), how they are said
// (Pace), and when they come (Schedule), one row each, each opening its own
// dialog. No heading: the names and chevrons say these are settings. The
// first row's name stays "Type" whatever the type, its value saying which and
// what about ("Topic · Importance of sleep"), so a new type (news) fits too. They used to be a
// card for the lesson type with two centered lines under it (Pace, Schedule),
// which never sat well: lines of different lengths, icons that did not line up.
//
// type, subject, a0: the saved lesson type and what it is about; for Vocabulary, how the lessons are made, from the user preferences
// ("3 words, priority to struggling ones"). onChangeType opens the Lesson
// type dialog.
// api: for the pace, which this card loads and saves itself (PaceDialog).
// schedule: { on, onChange } once daily lessons are set up, on or off, else
// null and the Schedule row is left out. onChange(enabled, done) as ScheduleDialog.
// done: today's lesson is finished; then the card stands out and the Schedule row
// says when the next one comes (nextDate, the API's next_lesson_date).
export default function LessonSettings({ type, subject, a0, onChangeType, api, schedule, done = false, nextDate, style }) {
  const { userPreferences } = useContext(UserContext);
  const [pace, setPace] = useState(null);
  const [paceFailed, setPaceFailed] = useState(false);
  const [open, setOpen] = useState(null); // "pace" | "schedule" | null
  useEffect(() => {
    api?.getAudioLessonSettings?.(setPace, () => setPaceFailed(true));
  }, [api]);

  const typeName = chipLabel(type);
  const about = aboutLabel(type, subject, a0, vocabularyDetail(type, userPreferences));

  return (
    <SettingsCard $done={done} style={style} aria-label="Lesson settings">
      <Row name="Type" onClick={onChangeType}>
        <ValueText>{about === typeName ? typeName : `${typeName} · ${about}`}</ValueText>
      </Row>
      {!paceFailed && (
        <Row name="Pace" onClick={() => setOpen("pace")}>
          <ValueText>{paceValue(pace) || "…"}</ValueText>
        </Row>
      )}
      {schedule && (
        <Row name="Schedule" onClick={() => setOpen("schedule")}>
          <ValueText>{schedule.on ? "Every day" : "Off"}</ValueText>
          {done && schedule.on && <ComingUp>{comingUpLabel(nextDate)}</ComingUp>}
        </Row>
      )}
      {open === "pace" && <PaceDialog api={api} settings={pace} setSettings={setPace} onDismiss={() => setOpen(null)} />}
      {open === "schedule" && (
        <ScheduleDialog on={schedule.on} onChange={schedule.onChange} onDismiss={() => setOpen(null)} />
      )}
    </SettingsCard>
  );
}

function Row({ name, onClick, children }) {
  return (
    <SettingRow type="button" onClick={onClick}>
      <SettingName>{name}</SettingName>
      <SettingValue>{children}</SettingValue>
      <Chevron aria-hidden="true">
        <ChevronRightRoundedIcon style={{ fontSize: "1.2rem" }} />
      </Chevron>
    </SettingRow>
  );
}
