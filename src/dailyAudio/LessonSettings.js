import React, { useContext, useEffect, useId, useState } from "react";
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
  CardHeading,
  Chevron,
} from "./LessonSettings.sc";

// Under today's lesson, the next lesson: what it is about (Type) and how it is
// said (Pace), one row each, each opening its own dialog, under the heading
// "Daily lesson settings". The heading says the rows are the settings the
// daily lessons are made with, not a description of the one above, whose
// title they need not match. No day ("· tomorrow"): it said
// little and asked for a schedule to back it. With daily lessons off (or
// never set up) no lesson comes next, so then the heading is "Lesson
// settings": what Generate now makes, when the learner asks for one. The first row's name stays
// "Type" whatever the type, its value saying which and what about ("Topic ·
// Importance of sleep"), so a new type (news) fits too.
// Whether daily lessons come is not here: a standing setting, it is in
// Settings > Listening > Daily lessons (also a quiet link at the bottom of
// the Listen page, beside Previous days). A Schedule row ("Every day") over
// "Coming up tomorrow" read as two answers to one question.
//
// type, subject, a0: the saved lesson type and what it is about; for Vocabulary, how the lessons are made, from the user preferences
// ("3 words, priority to struggling ones"). onChangeType opens the Lesson
// type dialog.
// api: for the pace, which this card loads and saves itself (PaceDialog).
// dailyOn: whether daily lessons are on, for the heading.
// onSettingsChanged: after the pace was changed and saved (PaceDialog)
export default function LessonSettings({ type, subject, a0, onChangeType, api, dailyOn = true, onSettingsChanged, style }) {
  const { userPreferences } = useContext(UserContext);
  const [pace, setPace] = useState(null);
  const [paceFailed, setPaceFailed] = useState(false);
  const [paceOpen, setPaceOpen] = useState(false);
  const headingId = useId();
  useEffect(() => {
    api?.getAudioLessonSettings?.(setPace, () => setPaceFailed(true));
  }, [api]);

  const typeName = chipLabel(type);
  const about = aboutLabel(type, subject, a0, vocabularyDetail(type, userPreferences));

  return (
    <SettingsCard style={style} aria-labelledby={headingId}>
      <CardHeading id={headingId}>{dailyOn ? "Daily lesson settings" : "Lesson settings"}</CardHeading>
      <Row name="Type" onClick={onChangeType}>
        <ValueText>{about === typeName ? typeName : `${typeName} · ${about}`}</ValueText>
      </Row>
      {!paceFailed && (
        <Row name="Pace" onClick={() => setPaceOpen(true)}>
          <ValueText>{paceValue(pace) || "…"}</ValueText>
        </Row>
      )}
      {paceOpen && (
        <PaceDialog
          api={api}
          settings={pace}
          setSettings={setPace}
          onDismiss={() => setPaceOpen(false)}
          onSettingsChanged={onSettingsChanged}
        />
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
