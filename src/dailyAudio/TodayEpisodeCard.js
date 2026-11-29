import React from "react";
import LessonPlaybackView from "./LessonPlaybackView";
import { LessonTitle, LessonMetadata, CompletionCheck } from "./LessonView.sc";
import { LessonTypeChip, chipLabel } from "./lessonTypeChip";
import NextLessonRow from "./NextLessonRow";
import { completionChecks } from "./audioUtils";
import {
  NewPill,
  DateLineWrapper,
  FooterWrapper,
  FooterMessage,
  LessonTitleWrapper,
  AudioSettingsLink,
} from "./TodayEpisodeCard.sc";

// Design-B "episode card" header: the title (with one ✓ per listen), then a
// single category chip — "Type: subject" — like the past-lessons list. The
// chip only describes THIS lesson; it is not a settings button (that is the
// "Next lesson" row under the player). No date: the current lesson is the one
// to finish, whether it came today or yesterday.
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
  const subject =
    chipLabel(lessonData.lesson_type) + (lessonData.canonical_suggestion ? `: ${lessonData.canonical_suggestion}` : "");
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

      <LessonMetadata>
        <LessonTypeChip $type={lessonData.lesson_type}>{subject}</LessonTypeChip>
      </LessonMetadata>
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

  // "Listen halfway to keep daily lessons coming automatically." — shown only
  // when the learner has STARTED this lesson but hasn't reached the 50%
  // engagement threshold. That threshold only gates the AUTOMATIC daily delivery
  // (the nightly cron pauses when the last lesson wasn't engaged with); the
  // learner can always manually generate a new one, so the copy is about the
  // auto-cadence, NOT a hard unlock. Uses the furthest position reached
  // (max_position_seconds — the same monotonic measure the backend gates on),
  // plus the live playhead, so a rewind doesn't make the hint reappear after
  // they've already passed halfway.
  const duration = lessonData.duration_seconds || 0;
  const furthest = Math.max(
    lessonData.max_position_seconds || 0,
    lessonData.pause_position_seconds || 0,
    playbackProps.currentPlaybackTime || 0,
  );
  // Not when `paused` — that state shows its own "Daily lessons paused" line
  // (and the ⏸ header), so adding this would be a third overlapping message.
  const showEngagementHint =
    !lessonData.paused && !lessonData.is_completed && duration > 0 && furthest > 0 && furthest < 0.5 * duration;

  // Status: "paused" is the API's engagement gate (a waiting lesson the
  // learner hasn't engaged with, so new ones are held). Then the "Next lesson"
  // row, which names the saved preference (nextLesson), not this lesson's
  // topic, and opens the settings. Once this lesson is finished it says when
  // the next one comes, from the API's next_lesson_date.
  const footer = (
    <FooterWrapper>
      {/* Not once it is finished: that is exactly what it asked for. */}
      {lessonData.paused && !lessonData.is_completed && (
        <FooterMessage>Finish this lesson to have a new one tomorrow!</FooterMessage>
      )}
      {showEngagementHint && (
        <FooterMessage $small>Listen halfway to keep daily lessons coming automatically.</FooterMessage>
      )}
      {nextLesson && (
        <NextLessonRow
          type={nextLesson.type}
          subject={nextLesson.subject}
          a0={nextLesson.a0}
          done={!!lessonData.is_completed}
          nextDate={lessonData.next_lesson_date}
          onClick={onChangeTopic}
        />
      )}
      <div>
        <AudioSettingsLink to="/account_settings/audio_lessons">Audio lesson settings ›</AudioSettingsLink>
      </div>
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
