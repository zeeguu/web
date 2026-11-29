import * as s from "./ArticlePreview.sc";
import { kioskExpandLabel } from "../kiosk/showMoreLabels";

// Kiosk mode: a non-interactive summary card. Plain (non-translatable)
// title + image + summary, and the ONLY interaction is "Show more" to
// expand a clamped summary. No opening, saving, hiding, or meta links.
export default function KioskArticleCard({
  article,
  hasImage,
  onImageError,
  dontShowSummary,
  isSummaryExpanded,
  onToggleSummary,
  clampedSummaryRef,
  summaryOverflows,
}) {
  return (
    <s.ArticlePreview>
      <s.TitleContainer>
        <s.Title>{article.title}</s.Title>
      </s.TitleContainer>
      <s.ArticleContent>
        {hasImage && (
          <s.ImageWithOverlay>
            <img
              alt=""
              src={article.img_url}
              loading="lazy"
              decoding="async"
              onError={onImageError}
              style={{ display: "block" }}
            />
          </s.ImageWithOverlay>
        )}
        {!dontShowSummary && article.summary && (
          <s.Summary>
            {isSummaryExpanded ? (
              article.summary
            ) : (
              <s.ClampedSummary ref={clampedSummaryRef}>{article.summary}</s.ClampedSummary>
            )}
            {(isSummaryExpanded || summaryOverflows) && (
              <s.SummaryToggle type="button" onClick={onToggleSummary}>
                {kioskExpandLabel(article.language, isSummaryExpanded)}
                <span aria-hidden="true">{isSummaryExpanded ? "▴" : "▾"}</span>
              </s.SummaryToggle>
            )}
          </s.Summary>
        )}
      </s.ArticleContent>
    </s.ArticlePreview>
  );
}
