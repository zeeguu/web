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
import ScheduleLink from "./ScheduleLink";
import { QuietLinks } from "./QuietLink.sc";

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
  const priority = preferences.audio_lesson_word_priority === "due" ? "scheduled" : "struggling";
  return `${preferences.audio_lesson_words} words, priority to ${priority} ones`;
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
export default function TodayEpisodeCard({ onChangeTopic, nextLesson, onScheduleChange, ...playbackProps }) {
  const { lessonData } = playbackProps;

  const { userPreferences } = useContext(UserContext);

  // Under the player: the saved lesson type and subject (nextLesson), not this
  // lesson's topic, with a way to change them (the Lesson type dialog), and
  // under it two quiet links: when lessons come (ScheduleLink) and how they
  // are said (PaceLink). Before this lesson is finished the row is the
  // setting, "Lesson type" over the subject. Once it is finished, the next
  // lesson is what matters: the card gets its orange border and the row says
  // when it comes (the API's next_lesson_date). With daily lessons off nothing
  // comes by itself, so then it stays quiet.
  const dailyOn = lessonData.subscription_status !== "off";
  const done = dailyOn && !!lessonData.is_completed;
  // Set up, on or off: then there is a schedule to show
  const subscribed = ["active", "off"].includes(lessonData.subscription_status) && !!onScheduleChange;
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
            detail={vocabularyDetail(nextLesson.type, userPreferences)}
            onClick={onChangeTopic}
          />
        </LessonSettingsCard>
      )}
      <QuietLinks style={{ marginTop: "18px" }}>
        {subscribed && <ScheduleLink on={dailyOn} onChange={onScheduleChange} />}
        <PaceLink api={playbackProps.api} />
      </QuietLinks>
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
