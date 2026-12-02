import React, { useContext } from "react";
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
  TitleWord,
  TitleTranslation,
} from "./TodayEpisodeCard.sc";
import PaceLink from "./PaceLink";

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

  // Under the player: the daily lessons' saved subject (nextLesson), not this
  // lesson's topic, with a way to change it (the dialog), and under it a quiet
  // link to the pace (PaceLink). Before
  // this lesson is finished the first row is the setting, "Daily lessons" over
  // the subject. Once it is finished, the next lesson is what matters: the
  // card gets its orange border and the row says when it comes (the API's
  // next_lesson_date). With daily lessons off nothing comes by itself, so then
  // it stays quiet.
  const dailyOn = lessonData.subscription_status !== "off";
  // The words the next Vocabulary lesson would teach (api: next_lesson_words)
  const nextWords = (lessonData.next_lesson_words || []).map((word) => word.origin);
  const done = dailyOn && !!lessonData.is_completed;
  const footer = (
    <FooterWrapper>
      {nextLesson && (
        <LessonSettingsCard $done={done}>
          <NextLessonRow
            type={nextLesson.type}
            subject={nextLesson.subject}
            a0={nextLesson.a0}
            done={done}
            quiet={!done}
            inCard
            nextDate={lessonData.next_lesson_date}
            words={nextWords}
            detail={[
              dailyOn ? null : "Off",
              // With the words as the subject, the kind of lesson goes here
              nextWords.length && nextLesson.type === "three_words_lesson" ? "Vocabulary" : null,
              vocabularyDetail(nextLesson.type, userPreferences),
            ]
              .filter(Boolean)
              .join(" · ") || null}
            onClick={onChangeTopic}
          />
        </LessonSettingsCard>
      )}
      <PaceLink api={playbackProps.api} style={{ marginTop: "18px" }} />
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
