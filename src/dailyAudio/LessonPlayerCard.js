import CustomAudioPlayer from "../components/CustomAudioPlayer";
import { LessonTitle, LessonMetadata, CompletionCheck } from "./LessonView.sc";
import { LessonCard, LessonCardHeading, HeaderRow } from "./SharedLessonView.sc";

// The title, metadata and headerAction go on the player's own card, above
// the controls, as on the Listen page (TodayEpisodeCard): the card is the
// lesson. audioProps is forwarded to CustomAudioPlayer; metadata, headerAction,
// and footerAction are JSX slots — header sits beside the title, footer
// renders below the player (use it for wide buttons that would squeeze
// the title if placed in the header).
export default function LessonPlayerCard({
  title,
  isCompleted = false,
  metadata,
  headerAction,
  footerAction,
  audioProps,
}) {
  const heading = (
    <LessonCardHeading>
      <HeaderRow>
        <LessonTitle $compact>
          {title}
          {isCompleted && <> <CompletionCheck>✓</CompletionCheck></>}
        </LessonTitle>
        {headerAction}
      </HeaderRow>
      {metadata && <LessonMetadata>{metadata}</LessonMetadata>}
    </LessonCardHeading>
  );

  return (
    <LessonCard $isCompleted={isCompleted}>
      <CustomAudioPlayer
        {...audioProps}
        heading={heading}
        style={{
          width: "100%",
          maxWidth: "600px",
          margin: "0 auto",
          ...(audioProps?.style || {}),
        }}
      />
      {footerAction && (
        <div style={{ marginTop: "12px", textAlign: "center" }}>
          {footerAction}
        </div>
      )}
    </LessonCard>
  );
}
