import React from "react";
import LessonPlaybackView from "./LessonPlaybackView";
import { LessonTitle, CompletionCheck } from "./LessonView.sc";
import NextLessonRow from "./NextLessonRow";
import { completionChecks } from "./audioUtils";
import {
  NewPill,
  DateLineWrapper,
  FooterWrapper,
  LessonTitleWrapper,
  AudioSettingsLink,
} from "./TodayEpisodeCard.sc";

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
          {lessonData.title}
          {lessonData.is_completed && (
            <>
              {" "}
              <CompletionCheck>{completionChecks(Math.max(1, lessonData.listened_count || 1))}</CompletionCheck>
            </>
          )}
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

  // The Next lesson row names the saved preference (nextLesson), not this
  // lesson's topic, and opens the dialog. `paused` is the API's engagement gate:
  // this lesson waits, and no new one is made until they listen to it. That
  // used to be a sentence of its own above the row; the row now says it in its
  // label ("After this one"). Once this lesson is finished the
  // row says when the next one comes, from the API's next_lesson_date.
  // With daily lessons off nothing comes by itself, so the row neither says
  // "After this one" nor "Coming up…": it just names the next lesson.
  const dailyOn = lessonData.subscription_status !== "off";
  // Before this lesson is finished the next one is a side note: one quiet line.
  // Once it is finished, the next lesson is what matters: the card, saying
  // when it comes.
  const done = dailyOn && !!lessonData.is_completed;
  const waiting = dailyOn && !!lessonData.paused && !lessonData.is_completed;
  const footer = (
    <FooterWrapper>
      {nextLesson &&
        (done ? (
          <NextLessonRow
            type={nextLesson.type}
            subject={nextLesson.subject}
            a0={nextLesson.a0}
            done
            nextDate={lessonData.next_lesson_date}
            onClick={onChangeTopic}
          />
        ) : (
          <NextLessonRow
            type={nextLesson.type}
            subject={nextLesson.subject}
            a0={nextLesson.a0}
            inline
            lead={waiting ? "After this one:" : "Next lesson:"}
            onClick={onChangeTopic}
          />
        ))}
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
      bottom={<AudioSettingsLink to="/account_settings/audio_lessons">Audio lesson settings ›</AudioSettingsLink>}
    />
  );
}
