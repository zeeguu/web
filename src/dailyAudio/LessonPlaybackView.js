import React, { useState } from "react";
import CustomAudioPlayer from "../components/CustomAudioPlayer";
import FeedbackModal from "../components/FeedbackModal";
import { FEEDBACK_OPTIONS, FEEDBACK_CODES_NAME } from "../components/FeedbackConstants";
import Word from "../words/Word";
import Confetti from "react-confetti";
import { AUDIO_STATUS } from "./AudioLessonConstants";
import {
  LessonWrapper,
  LessonTitle,
  LessonMetadata,
  CompletionCheck,
  BottomRow,
  ReportButton,
} from "./LessonView.sc";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import { wordsAsTile } from "./audioUtils";
import { knownLanguageName } from "../utils/misc/languageCodeToName";
import LessonActionRow from "./LessonActionRow";
import { useLessonDialogue } from "./LessonDialogue";
import LessonFeedbackBox, { takesFeedback } from "./LessonFeedbackBox";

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
  footer,
  bottomLeft,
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
  // page above the feedback questions.
  const [celebrating, setCelebrating] = useState(false);
  // A word the learner no longer has comes back as {origin, translation}
  // (older API versions sent only that), and <Word> reads from/to.
  const words = (lessonData.words || []).map((word) => ({
    from: word.origin,
    to: word.translation,
    ...word,
  }));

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
    <LessonWrapper>
      {header || defaultHeader}

      {error && <div style={{ color: "red", marginBottom: "20px" }}>{error}</div>}

      <div>
        <CustomAudioPlayer
          src={lessonData.audio_url}
          initialProgress={
            lessonData.pause_position_seconds || lessonData.position_seconds || lessonData.progress_seconds || 0
          }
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
                setCelebrating(true);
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
          <LessonActionRow api={api} lesson={lessonData} dialogue={dialogue} onDelete={deleteLesson} />
        </CustomAudioPlayer>
        {dialogue.content}

        {celebrating && (
          <Confetti
            width={window.innerWidth}
            height={window.innerHeight}
            recycle={false}
            style={{ position: "fixed", top: 0, left: 0, zIndex: 1000, pointerEvents: "none" }}
            onConfettiComplete={() => setCelebrating(false)}
          />
        )}

        {lessonData.is_completed && takesFeedback(lessonData) && lessonData.lesson_id && (
          <LessonFeedbackBox lessonData={lessonData} setLessonData={setLessonData} api={api} />
        )}

        {words && words.length > 0 && (
          <div style={{ marginTop: "30px", marginBottom: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px", color: "var(--text-primary)" }}>
              Words in this lesson
            </h3>
            {words.map((word, index) => (
              <Word key={index} bookmark={word} disableEdit={true} compact={true} showRanking={false} />
            ))}
          </div>
        )}

        {footer}

        {/* Last row: the page's own link on the left (e.g. audio lesson
            settings), and on the right a way to report a problem with this
            lesson (FeedbackModal). Rarely needed, so out of the way. */}
        <BottomRow>
          <span>{bottomLeft}</span>
          <ReportButton type="button" onClick={() => setOpenFeedback(true)}>
            <FlagOutlinedIcon style={{ fontSize: "1rem" }} />
            Report
          </ReportButton>
        </BottomRow>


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
