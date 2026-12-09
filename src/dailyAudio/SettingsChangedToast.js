import { BannerButton } from "./SharedLessonView.sc";
import { SettingsChangedMessage } from "./SettingsChangedToast.sc";

// The toast after the learner changes the settings of their daily lesson
// (Type, Pace, vocabulary choices) while today's lesson is already made: the
// change applies from tomorrow's lesson. While the day's one regeneration is
// left (the API's can_regenerate), it also offers to make today's again with
// the new settings.
//
// closeToast: passed by react-toastify to toast content
export default function SettingsChangedToast({ canRegenerate, onRegenerate, closeToast }) {
  return (
    <SettingsChangedMessage>
      <span>Changes apply from tomorrow's lesson</span>
      {canRegenerate && (
        <BannerButton
          onClick={(e) => {
            e.stopPropagation();
            closeToast?.();
            onRegenerate();
          }}
        >
          Regenerate today's
        </BannerButton>
      )}
    </SettingsChangedMessage>
  );
}
