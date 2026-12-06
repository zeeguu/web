import React from "react";
import LessonPlaybackView from "./LessonPlaybackView";
import { LessonTitle, CompletionCheck } from "./LessonView.sc";
import { completionChecks } from "./audioUtils";
import {
  NewPill,
  DateLineWrapper,
  FooterWrapper,
  LessonTitleWrapper,
  TitleWord,
  TitleTranslation,
} from "./TodayEpisodeCard.sc";
import LessonSettings from "./LessonSettings";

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

  // Under the player: the lesson settings (LessonSettings). The first row is
  // the saved lesson type and subject (nextLesson), not this lesson's topic.
  // Once this lesson is finished, the next one is what matters: the card gets
  // its orange border and says when it comes (the API's next_lesson_date).
  // With daily lessons off nothing comes by itself, so then it stays quiet.
  // Not set up (a lesson made with "Generate now") counts as off: nothing
  // comes by itself. The Schedule row says "Off" then, and "Every day" sets them
  // up (onScheduleChange, TodayAudio's changeSchedule).
  const dailyOn = !["off", "not_subscribed"].includes(lessonData.subscription_status);
  const done = dailyOn && !!lessonData.is_completed;
  const footer = (
    <FooterWrapper>
      {nextLesson && (
        <LessonSettings
          type={nextLesson.type}
          subject={nextLesson.subject}
          a0={nextLesson.a0}
          onChangeType={onChangeTopic}
          api={playbackProps.api}
          schedule={onScheduleChange ? { on: dailyOn, onChange: onScheduleChange } : null}
          done={done}
          nextDate={lessonData.next_lesson_date}
        />
      )}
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
