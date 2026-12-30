import React, { useState } from "react";
import CustomAudioPlayer from "../components/CustomAudioPlayer";
import FeedbackModal from "../components/FeedbackModal";
import { FEEDBACK_OPTIONS, FEEDBACK_CODES_NAME } from "../components/FeedbackConstants";
import Confetti from "react-confetti";
import { AUDIO_STATUS } from "./AudioLessonConstants";
import {
  LessonWrapper,
  LessonTitle,
  LessonMetadata,
  CompletionCheck,
  BottomRow,
} from "./LessonView.sc";
import { wordsAsTile } from "./audioUtils";
import useLessonCelebration from "./useLessonCelebration";
import { knownLanguageName } from "../utils/misc/languageCodeToName";
import LessonActionRow from "./LessonActionRow";
import { useLessonDialogue } from "./LessonDialogue";

export default function LessonPlaybackView({
  lessonData,
  setLessonData,
  error,
  api,
  userDetails,
  setUserDetails,
  listeningSession,
  currentPlaybackTime,
  setCurrentPlaybackTime,
  header,
  cardHeader,
  footer,
  bottom,
}) {
  const dialogue = useLessonDialogue(api, lessonData);
  const [openFeedback, setOpenFeedback] = useState(false);
  function deleteLesson() {
    if (window.confirm("Delete this lesson?")) {
      api.deleteTodaysLesson(
        () => window.location.reload(),
        (err) => alert("Failed to delete: " + err.message),
        lessonData.lesson_id,
      );
    }
  }
  // Confetti when the learner reaches the end, once, not on every visit to a
  // finished lesson. It replaced a "Lesson completed!" box that stayed on the
  // page above the feedback questions. A toast says what it is for.
  const { confettiSource, celebrate, endCelebration } = useLessonCelebration();
  const resumeAt =
    lessonData.pause_position_seconds || lessonData.position_seconds || lessonData.progress_seconds || 0;

  // Callers (e.g. the daily episode card) can replace the default title block
  // with their own header; otherwise we show the plain title + topic line.
  const defaultHeader = (
    <>
      <LessonTitle>
        {lessonData.title}
        {lessonData.is_completed && (
          <>
            {" "}
            <CompletionCheck>✓</CompletionCheck>
          </>
        )}
      </LessonTitle>
      {lessonData.canonical_suggestion && (
        <LessonMetadata>
          {lessonData.lesson_type === "situation" ? "Situation" : "Topic"}: <b>{lessonData.canonical_suggestion}</b>
        </LessonMetadata>
      )}
    </>
  );

  return (
    <LessonWrapper $roomy>
      {header || defaultHeader}

      {error && <div style={{ color: "red", marginBottom: "20px" }}>{error}</div>}

      <div>
        <CustomAudioPlayer
          heading={cardHeader}
          src={lessonData.audio_url}
          initialProgress={resumeAt}
          finished={!!lessonData.is_completed && !resumeAt}
          language={userDetails?.learned_language}
          title={lessonData.title || "Daily Audio Lesson"}
          artist={`${knownLanguageName(userDetails?.learned_language) || "Zeeguu"} Audio Lesson`}
          onPlay={() => {
            if (lessonData.lesson_id) {
              api.updateLessonState(lessonData.lesson_id, "resume");
              listeningSession.start();
              setUserDetails((prev) => ({ ...prev, daily_audio_status: AUDIO_STATUS.IN_PROGRESS }));
            }
          }}
          onPause={() => {
            listeningSession.pause();
          }}
          onProgressUpdate={(progressSeconds) => {
            setCurrentPlaybackTime(progressSeconds);
            if (lessonData.lesson_id) {
              api.updateLessonState(lessonData.lesson_id, "pause", progressSeconds);
            }
          }}
          onEnded={() => {
            listeningSession.end();
            if (lessonData.lesson_id) {
              const timesListened = (lessonData.listened_count || 0) + 1;
              api.updateLessonState(lessonData.lesson_id, "complete", null, () => {
                setLessonData((prev) => ({
                  ...prev,
                  is_completed: true,
                  // One ✓ per listen — bump locally so replays show immediately,
                  // mirroring the backend's per-completion increment.
                  listened_count: (prev.listened_count || 0) + 1,
                  last_completed_at: new Date().toISOString(),
                }));
                setUserDetails((prev) => ({ ...prev, daily_audio_status: AUDIO_STATUS.COMPLETED }));
                celebrate(timesListened);
              });
            }
          }}
          onError={() => {}}
          style={{
            width: "100%",
            marginBottom: "20px",
            maxWidth: "600px",
            // Close to the dialogue's card when it is open
            margin: dialogue.shown ? "0 auto" : "0 auto 20px auto",
          }}
        >
          <LessonActionRow
            api={api}
            lesson={lessonData}
            dialogue={dialogue}
            onDelete={deleteLesson}
            onReport={() => setOpenFeedback(true)}
          />
        </CustomAudioPlayer>
        {dialogue.content}

        {confettiSource && (
          <Confetti
            width={window.innerWidth}
            height={window.innerHeight}
            recycle={false}
            confettiSource={confettiSource}
            // Straight down: by default pieces first shoot up, over the toast
            initialVelocityY={0}
            style={{ position: "fixed", top: 0, left: 0, zIndex: 1000, pointerEvents: "none" }}
            onConfettiComplete={endCelebration}
          />
        )}

        {footer}

        {bottom && <BottomRow>{bottom}</BottomRow>}

        <FeedbackModal
          prefixMsg={
            lessonData
              ? `Daily Audio Lesson - Playback time: ${Math.floor(currentPlaybackTime / 60)}:${(currentPlaybackTime % 60).toFixed(0).padStart(2, "0")} | Lesson ID: ${lessonData.lesson_id} | Words: ${wordsAsTile(lessonData.words)} | Date: ${new Date(lessonData.created_at || Date.now()).toLocaleDateString()}`
              : "Daily Audio Lesson Feedback"
          }
          open={openFeedback}
          setOpen={setOpenFeedback}
          componentCategories={FEEDBACK_OPTIONS.ALL}
          preselectedCategory={FEEDBACK_CODES_NAME.DAILY_AUDIO}
        />
      </div>
    </LessonWrapper>
  );
}
