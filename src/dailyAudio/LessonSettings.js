import React, { useContext, useEffect, useState } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { UserContext } from "../contexts/UserContext";
import { chipLabel } from "./lessonTypeChip";
import { aboutLabel, vocabularyDetail } from "./nextLessonLabels";
import PaceDialog, { paceValue } from "./PaceDialog";
import {
  SettingsCard,
  SettingRow,
  SettingName,
  SettingValue,
  ValueText,
  NextLessonHeading,
  Chevron,
} from "./LessonSettings.sc";

// Under today's lesson, the next lesson: what it is about (Type) and how it is
// said (Pace), one row each, each opening its own dialog, under the heading
// "Next lesson". The heading says the rows are about the next lesson, not the
// one above, whose title they need not match. No day ("· tomorrow"): it said
// little and asked for a schedule to back it. The first row's name stays
// "Type" whatever the type, its value saying which and what about ("Topic ·
// Importance of sleep"), so a new type (news) fits too.
// Whether daily lessons come is not here: a standing setting, it is in
// Settings > Listening > Daily lessons. A Schedule row ("Every day") over
// "Coming up tomorrow" read as two answers to one question.
//
// type, subject, a0: the saved lesson type and what it is about; for Vocabulary, how the lessons are made, from the user preferences
// ("3 words, priority to struggling ones"). onChangeType opens the Lesson
// type dialog.
// api: for the pace, which this card loads and saves itself (PaceDialog).
// done: today's lesson is finished; then the card stands out, the next lesson
// being now the thing to think about.
export default function LessonSettings({ type, subject, a0, onChangeType, api, done = false, style }) {
  const { userPreferences } = useContext(UserContext);
  const [pace, setPace] = useState(null);
  const [paceFailed, setPaceFailed] = useState(false);
  const [paceOpen, setPaceOpen] = useState(false);
  useEffect(() => {
    api?.getAudioLessonSettings?.(setPace, () => setPaceFailed(true));
  }, [api]);

  const typeName = chipLabel(type);
  const about = aboutLabel(type, subject, a0, vocabularyDetail(type, userPreferences));

  return (
    <SettingsCard $done={done} style={style} aria-labelledby="next-lesson-heading">
      <NextLessonHeading id="next-lesson-heading">Next lesson</NextLessonHeading>
      <Row name="Type" onClick={onChangeType}>
        <ValueText>{about === typeName ? typeName : `${typeName} · ${about}`}</ValueText>
      </Row>
      {!paceFailed && (
        <Row name="Pace" onClick={() => setPaceOpen(true)}>
          <ValueText>{paceValue(pace) || "…"}</ValueText>
        </Row>
      )}
      {paceOpen && <PaceDialog api={api} settings={pace} setSettings={setPace} onDismiss={() => setPaceOpen(false)} />}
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
