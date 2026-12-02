import React, { useContext, useEffect, useState } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { UserContext } from "../contexts/UserContext";
import LessonPlaybackView from "./LessonPlaybackView";
import { LessonTitle, CompletionCheck } from "./LessonView.sc";
import NextLessonRow from "./NextLessonRow";
import { completionChecks } from "./audioUtils";
import {
  NewPill,
  DateLineWrapper,
  FooterWrapper,
  LessonTitleWrapper,
  LessonSettingsCard,
  AudioSettingsRow,
  TitleWord,
  TitleTranslation,
} from "./TodayEpisodeCard.sc";
import { ChangeLink, NextLessonText, NextLessonLabel, NextLessonSubject, NextLessonDetail } from "./NextLessonRow.sc";

// A Vocabulary lesson's title, from its words: each on its own line with its
// translation in parentheses. The API's title says the same on one line
// ("alligevel (anyway), i hvert fald (at least)") for the places that show it
// alone: Past Lessons, a share card, the lock screen. Any other lesson: its title.
function TitleText({ lessonData, checks }) {
  const words = !lessonData.canonical_suggestion && lessonData.words?.length ? lessonData.words : null;
  if (!words) {
    return (
      <>
        {lessonData.title}
        {checks}
      </>
    );
  }
  // A word the learner no longer has comes as {origin, translation}
  return words.map((word, index) => (
    <TitleWord key={index}>
      {word.from || word.origin}
      {(word.to || word.translation) && (
        <>
          {" "}
          <TitleTranslation>({word.to || word.translation})</TitleTranslation>
        </>
      )}
      {index === words.length - 1 && checks}
    </TitleWord>
  ));
}

// The label of the step in effect, as GET audio_lesson_settings names it
// ("5–10 seconds", "each answer said twice")
const chosenLabel = (setting) => setting?.choices?.find((choice) => choice.value === setting.value)?.label;

// The pace row: how the lessons are said, as the settings page sets it
function PaceRow({ api }) {
  // null until loaded, and with an API that does not answer: then the row
  // only names the page it opens
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    api?.getAudioLessonSettings?.(setSettings, () => {});
  }, [api]);
  const answerTime = chosenLabel(settings?.answer_time);
  const repetition = chosenLabel(settings?.repetition);
  return (
    <AudioSettingsRow to="/account_settings/audio_lessons" aria-label="Pace. Change">
      <NextLessonText>
        <NextLessonLabel>Pace</NextLessonLabel>
        <NextLessonSubject>{answerTime ? `${answerTime} to answer` : "Audio lesson settings"}</NextLessonSubject>
        {repetition && <NextLessonDetail>{repetition}</NextLessonDetail>}
      </NextLessonText>
      <ChangeLink>
        <ChevronRightRoundedIcon style={{ fontSize: "1.2rem" }} />
      </ChangeLink>
    </AudioSettingsRow>
  );
}

// How Vocabulary lessons are made, as the learner set it in the Daily lessons dialog
function vocabularyDetail(type, preferences) {
  if (type !== "three_words_lesson" || !preferences?.audio_lesson_words) return null;
  const first = preferences.audio_lesson_word_priority === "due" ? "scheduled first" : "struggling first";
  return `${preferences.audio_lesson_words} words · ${first}`;
}

// Design-B "episode card" header: the title (with one ✓ per listen), and no
// topic chip: the title already says what the lesson is about, and a chip made
// two subjects on one screen (this lesson's and the Next lesson row's), which
// was confusing. No date: the current lesson is the one to finish, whether it
// came today or yesterday.
function EpisodeHeader({ lessonData, currentPlaybackTime }) {
  // "NEW" only while today's lesson is untouched — it answers "have I started
  // this?" and disappears the moment they begin playing. Two signals: the live
  // playback time hides it instantly on first play this session; the stored
  // position (same field the player resumes from) makes it stay gone after a
  // reload. Hidden when paused (the ⏸ label already tells that story).
  const storedSeconds =
    lessonData.pause_position_seconds || lessonData.position_seconds || lessonData.progress_seconds || 0;
  const playedSeconds = Math.max(storedSeconds, currentPlaybackTime || 0);
  const showNew = !lessonData.paused && !lessonData.is_completed && playedSeconds === 0;
  return (
    <>
      {showNew && (
        <DateLineWrapper>
          <NewPill>New</NewPill>
        </DateLineWrapper>
      )}

      <LessonTitleWrapper>
        <LessonTitle>
          <TitleText
            lessonData={lessonData}
            checks={
              lessonData.is_completed && (
                <>
                  {" "}
                  <CompletionCheck>{completionChecks(Math.max(1, lessonData.listened_count || 1))}</CompletionCheck>
                </>
              )
            }
          />
        </LessonTitle>
      </LessonTitleWrapper>
    </>
  );
}

/**
 * The Today view's main state: today's pre-generated lesson, ready to play.
 * Reuses LessonPlaybackView for all the player/words/feedback plumbing and
 * injects the Design-B header + footer.
 */
export default function TodayEpisodeCard({ onChangeTopic, nextLesson, ...playbackProps }) {
  const { lessonData } = playbackProps;

  const { userPreferences } = useContext(UserContext);

  // Under the player, one card for how lessons are made: the daily lessons'
  // saved subject (nextLesson), not this lesson's topic, with a way to change
  // it (the dialog), and under it the general audio lesson settings. Before
  // this lesson is finished the first row is the setting, "Daily lessons" over
  // the subject. Once it is finished, the next lesson is what matters: the
  // card gets its orange border and the row says when it comes (the API's
  // next_lesson_date). With daily lessons off nothing comes by itself, so then
  // it stays quiet.
  const dailyOn = lessonData.subscription_status !== "off";
  const done = dailyOn && !!lessonData.is_completed;
  const footer = (
    <FooterWrapper>
      <LessonSettingsCard $done={done && !!nextLesson}>
        {nextLesson && (
          <NextLessonRow
            type={nextLesson.type}
            subject={nextLesson.subject}
            a0={nextLesson.a0}
            done={done}
            quiet={!done}
            inCard
            nextDate={lessonData.next_lesson_date}
            detail={[dailyOn ? null : "Off", vocabularyDetail(nextLesson.type, userPreferences)]
              .filter(Boolean)
              .join(" · ") || null}
            onClick={onChangeTopic}
          />
        )}
        <PaceRow api={playbackProps.api} />
      </LessonSettingsCard>
    </FooterWrapper>
  );

  return (
    <LessonPlaybackView
      {...playbackProps}
      header={
        <EpisodeHeader
          lessonData={lessonData}
          currentPlaybackTime={playbackProps.currentPlaybackTime}
        />
      }
      footer={footer}
    />
  );
}
