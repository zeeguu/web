import strings from "../../i18n/definitions";
import * as s from "./Exercise.sc";
import { toast } from "react-toastify";
import useScreenWidth from "../../hooks/useScreenWidth";
import useSoftKeyboardOpen from "../../hooks/useSoftKeyboardOpen";
import DisableAudioSession from "./DisableAudioSession";
import { EXERCISE_TYPES } from "../ExerciseTypeConstants";
import SessionStorage from "../../assorted/SessionStorage";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import FlagIcon from "@mui/icons-material/Flag";
import IosShareIcon from "@mui/icons-material/IosShare";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import Tag from "../../pages/_pages_shared/Tag.sc";
import ExplainWordButton from "./ExplainWordButton";

// The ways out of an exercise before answering it.
export function EscapeLinks({ onShowSolution, exerciseType, disableAudio, setIsExerciseOver }) {
  return (
    <>
      <s.StyledGreyButton className="styledGreyButton" onClick={onShowSolution}>
        {strings.showSolution}
      </s.StyledGreyButton>
      {EXERCISE_TYPES.isAudioExercise(exerciseType) && SessionStorage.isAudioExercisesEnabled() && (
        <DisableAudioSession handleDisabledAudio={disableAudio} setIsCorrect={setIsExerciseOver} />
      )}
    </>
  );
}

export default function SolutionFeedbackLinks({
  exerciseBookmarks,
  exerciseBookmark,
  handleShowSolution,
  isExerciseOver,
  shareableUrl,
  exerciseType,
  disableAudio,
  setIsExerciseOver,
  onWordRemovedFromExercises,
  onReportClick,
  isReported,
  // BottomInput shows Show solution and No audio now itself, under the input.
  linksUnderInput = false,
  // This answer completed the word: no Explain / I know it for a word that is
  // done, only Next.
  wordLearned = false,
}) {
  const { isMobile } = useScreenWidth();
  const isSoftKeyboardOpen = useSoftKeyboardOpen();

  // Knowing a word is good news, so it is one tap that says so. The other
  // reasons to drop a word (a wrong translation, not worth learning) are
  // something wrong with it, and live behind the flag.
  function markAsKnown() {
    if (onWordRemovedFromExercises && exerciseBookmark) {
      onWordRemovedFromExercises("i_know_this", exerciseBookmark.user_word_id);
      toast.success(`Nice! "${exerciseBookmark.from}" is now a word you know`);
    }
  }

  function shareExercise() {
    navigator.clipboard
      .writeText(shareableUrl)
      .then(() => toast.success("Exercise link copied to clipboard!"))
      .catch(() => toast.error("Failed to copy link to clipboard"));
  }

  const canShare = isExerciseOver && Boolean(shareableUrl);

  // Report and Share are rare, so they are two small gray icons in the
  // card's top-left corner, out of the way of the exercise and of Next; the
  // top-right is the practice style gear's.
  const cornerIcons = (onReportClick || canShare) && (
    <s.CornerIcons $left>
      {onReportClick && (
        <s.CornerIconButton
          $large
          type="button"
          aria-label={isReported ? "Reported" : "Report a problem with this exercise"}
          title={isReported ? "Reported" : "Report a problem with this exercise"}
          disabled={isReported}
          onClick={onReportClick}
        >
          {isReported ? <FlagIcon /> : <FlagOutlinedIcon />}
        </s.CornerIconButton>
      )}
      {canShare && (
        <s.CornerIconButton
          type="button"
          aria-label="Share exercise"
          title="Share exercise"
          onClick={shareExercise}
        >
          <IosShareIcon fontSize="small" />
        </s.CornerIconButton>
      )}
    </s.CornerIcons>
  );

  // While typing, the links below sit under the keyboard and only push the
  // sentence off screen; they come back as soon as the keyboard closes. The
  // corner icons stay, as the gear across from them does: they take no room.
  if (isSoftKeyboardOpen && !isExerciseOver) return cornerIcons || null;

  const afterExerciseRow = (
    <s.WordActions>
      {exerciseType !== EXERCISE_TYPES.match && <ExplainWordButton bookmark={exerciseBookmark} />}
      {/* Not for Match, where several words are practiced at once */}
      {exerciseType !== EXERCISE_TYPES.match && (
        <Tag className="small" onClick={markAsKnown}>
          <CheckCircleOutlineIcon fontSize="inherit" />
          {strings.iKnowIt}
        </Tag>
      )}
    </s.WordActions>
  );

  return (
    <>
      {cornerIcons}

      {/* Before the answer: the escape hatches, unless the exercise shows them itself. */}
      {!isExerciseOver && !linksUnderInput && (
        <s.ExerciseLinksRow
          className="margin-top-auto"
          style={{ marginTop: "1rem", marginBottom: isMobile ? "1.5rem" : "1rem" }}
        >
          <EscapeLinks
            onShowSolution={handleShowSolution}
            exerciseType={exerciseType}
            disableAudio={disableAudio}
            setIsExerciseOver={setIsExerciseOver}
          />
        </s.ExerciseLinksRow>
      )}

      {isExerciseOver && !wordLearned && afterExerciseRow}
    </>
  );
}
