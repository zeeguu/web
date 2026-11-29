import { opensLikeAButton } from "../utils/input/keys";
import SearchSnippet from "./SearchSnippet";
import * as s from "./ArticlePreview.sc";
import { MetaStrip, MetaItem } from "../components/MetaStrip.sc";
import SourceItem from "./SourceItem";
import ArticlePreviewOverlay from "./ArticlePreviewOverlay";
import { TranslatableText } from "../reader/TranslatableText";
import { estimateReadingTime } from "../utils/misc/readableTime";
import { sourceMasthead } from "../utils/misc/articleHelpers";
import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import SubjectRoundedIcon from "@mui/icons-material/SubjectRounded";

// Preview browsing mode: a plain teaser (non-interactive title + summary)
// whose whole body is one tap target that opens the interactive overlay.
// "Open" affordances are gone (the card *is* the open). Save (convenience)
// and Hide stay as stopPropagation siblings so they don't open the overlay.
// Headlines (compact) is the exception: its title IS tappable-to-translate,
// so it gets Open back as an explicit action.
export default function ArticleFeedCard({
  article,
  compact,
  interactiveTitle,
  interactiveSummary,
  hasImage,
  onImageError,
  sourceLabel,
  aiLabel,
  shouldOpenInZeeguu,
  classTags,
  savedTag,
  uploaderItem,
  publishedTimeSlot,
  searchLink,
  onSelectTopic,
  isArticleSaved,
  setIsArticleSaved,
  onToggleSave,
  showSaveAndHide,
  showHide,
  onHideArticle,
  overflowButton,
  overflowElements,
  isAnimatingOut,
  onOpenPreview,
  previewOpen,
  onClosePreview,
  hasExtension,
  externalUrl,
  shouldOpenWithModal,
  setDoNotShowRedirectionModal_UserPreference,
}) {
  // Headlines: the title carries the same tap-to-translate as the reader, so
  // a word tap must not also open the article. Words render as <z-tag> (and
  // their translation/alter-menu chrome lives inside one), so only taps that
  // land on a word are swallowed — the spaces around them, the meta strip and
  // the thumbnail still open the card, keeping the whole row a tap target.
  const titleIsInteractive = compact && !!interactiveTitle;
  const swallowWordTaps = (e) => {
    if (e.target.closest?.("z-tag")) e.stopPropagation();
  };
  const compactTitle = titleIsInteractive ? (
    <s.Title onClick={swallowWordTaps}>
      <TranslatableText interactiveText={interactiveTitle} translating={true} pronouncing={true} />
    </s.Title>
  ) : (
    <s.Title>{article.title}</s.Title>
  );

  // The image pill names where a tap lands ("Summary" when there is no
  // Zeeguu-readable copy). When that summary is the model's, the pill says
  // "AI summary" and IS the card's one AI mark -- so the kicker does not
  // repeat it. Otherwise (AI-simplified, or no image) the kicker carries it.
  // Photo or source tile: either way the card has a media slot, so it needs
  // no separate action row or corner ×.
  const hasMedia = hasImage || !!sourceLabel;
  const pillLabel = shouldOpenInZeeguu ? "Read" : aiLabel === "AI summary" ? "AI summary" : "Summary";
  const aiMarkInPill = hasImage && pillLabel === "AI summary";

  // Kicker above the title: what the article IS -- topic, class, AI mark,
  // saved state -- as a quiet uppercase label, the way news sites set the
  // section above a headline. Grey, not link blue, so nothing competes with
  // the title for the first glance.
  const kickerItems = [
    ...(classTags || []),
    ...(article.topics_list || []).map(([topicTitle]) =>
      // Where the feed can filter, the topic IS that filter: a tap narrows
      // the feed to it, like the pill of the same name, instead of falling
      // through to the card and opening the article.
      onSelectTopic ? (
        <s.KickerTopic
          key={topicTitle}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectTopic(topicTitle);
          }}
        >
          {topicTitle}
        </s.KickerTopic>
      ) : (
        <span key={topicTitle}>{topicTitle}</span>
      ),
    ),
    aiLabel && !aiMarkInPill ? <span key="ai">{aiLabel}</span> : null,
    savedTag,
  ].filter(Boolean);
  const kicker = kickerItems.length > 0 ? <s.Kicker>{kickerItems}</s.Kicker> : null;

  // Under the title: where it CAME FROM, on one line. With the "is" half
  // moved to the kicker, this fits a phone without the two-row split.
  const metaStrip = (
    <MetaStrip>
      {uploaderItem}
      {article.matched_searches &&
        article.matched_searches.map((search) => (
          <MetaItem key={`search-${search}`}>
            🔍&nbsp;
            {searchLink(search)}
          </MetaItem>
        ))}
      <SourceItem article={article} sourceLabel={sourceLabel} />
      {publishedTimeSlot}
      {(article.metrics?.word_count || article.word_count) > 0 && (
        <MetaItem>
          {estimateReadingTime(article.metrics?.word_count || article.word_count || 0)
            .replace(" minutes", " min")
            .replace(" minute", " min")}
        </MetaItem>
      )}
    </MetaStrip>
  );

  const imageEl = hasImage ? (
    <img
      alt=""
      src={article.img_url}
      loading="lazy"
      decoding="async"
      onError={onImageError}
      style={{ display: "block" }}
    />
  ) : sourceLabel ? (
    // No photo: the publisher's name fills the photo's slot. The slot is
    // what marks where each card starts and where its text column begins;
    // an image-less card without it reads as the tail of the card above.
    <s.SourceTile aria-hidden="true">
      <span>{sourceMasthead(sourceLabel)}</span>
    </s.SourceTile>
  ) : null;

  const saveIcon = isArticleSaved ? (
    <BookmarkRoundedIcon style={{ fontSize: 18 }} />
  ) : (
    <BookmarkBorderRoundedIcon style={{ fontSize: 18 }} />
  );

  const cardImage = imageEl ? (
    <s.ImageWithOverlay>
      {imageEl}
      {/* Say where the tap actually lands. Without a Zeeguu-readable copy it
          opens the preview overlay -- headed "Summary" -- and leaving for
          the original is a further, deliberate tap inside it. An external
          icon here would promise a jump that has not happened yet. */}
      {/* The pill and Save sit on a photo because the photo stands for the
          article. On the source tile they would read as being about the
          publisher, so there the AI mark stays in the kicker and Save moves
          to the meta line with the article's other controls. */}
      {hasImage && <s.ImageOpenPill>{pillLabel}</s.ImageOpenPill>}
      {showSaveAndHide && hasImage && (
        <s.SaveIconButton
          type="button"
          onClick={onToggleSave}
          aria-label={isArticleSaved ? "Remove from saves" : "Save"}
        >
          {saveIcon}
        </s.SaveIconButton>
      )}
    </s.ImageWithOverlay>
  ) : null;

  // Meta line with the overflow at its end. Hiding is rare and one-way, so
  // it does not earn standing next to Save on every card.
  const metaRow = (
    <s.MetaRow>
      {metaStrip}
      {showSaveAndHide && hasMedia && !hasImage && (
        <s.MetaSaveButton
          type="button"
          onClick={onToggleSave}
          aria-label={isArticleSaved ? "Remove from saves" : "Save"}
        >
          {saveIcon}
        </s.MetaSaveButton>
      )}
      {overflowButton(showHide)}
    </s.MetaRow>
  );

  // Image-less cards have no photo to carry Open and Save, so those two keep
  // a text row. Hide is in the overflow either way.
  const feedActions = (
    <s.SummaryActionRow>
      <s.SaveActionButton
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenPreview();
        }}
        aria-label="Open article"
      >
        {shouldOpenInZeeguu ? (
          <MenuBookRoundedIcon style={{ fontSize: 16 }} />
        ) : (
          <SubjectRoundedIcon style={{ fontSize: 16 }} />
        )}
        {shouldOpenInZeeguu ? "Read" : "Summary"}
      </s.SaveActionButton>
      {showSaveAndHide && (
        <s.SaveActionButton
          type="button"
          onClick={onToggleSave}
          aria-label={isArticleSaved ? "Remove from saves" : "Save"}
        >
          {isArticleSaved ? (
            <BookmarkRoundedIcon style={{ fontSize: 16 }} />
          ) : (
            <BookmarkBorderRoundedIcon style={{ fontSize: 16 }} />
          )}
          {isArticleSaved ? "Saved" : "Save"}
        </s.SaveActionButton>
      )}
    </s.SummaryActionRow>
  );

  return (
    <s.ArticlePreview
      style={{
        maxHeight: isAnimatingOut ? "0" : "1000px",
        opacity: isAnimatingOut ? "0" : "1",
        overflow: isAnimatingOut ? "hidden" : "visible",
        transition: "max-height 0.3s ease-out, opacity 0.3s ease-out",
        marginBottom: isAnimatingOut ? "0" : undefined,
      }}
    >
      {/* With an image, Hide lives as an eye-off at the image's bottom-right
          (mirroring Save at top-right) — the top-right × collided with Save on
          stacked mobile layouts. Image-less cards keep the corner ×. */}
      {!hasMedia && showHide && (
        <s.HideButton onClick={() => onHideArticle()} aria-label="Hide from feed">
          <CloseRoundedIcon style={{ fontSize: 18 }} />
        </s.HideButton>
      )}

      <s.PreviewCardClickable {...opensLikeAButton(onOpenPreview)}>
        {compact ? (
          // Headlines: the image leads, then title + meta + actions. On
          // mobile that stacks; on desktop CompactCard reflows the same DOM
          // into a row with the image as a small thumbnail on the left.
          <s.CompactCard>
            {cardImage && <s.CompactMedia>{cardImage}</s.CompactMedia>}
            <s.CompactText>
              {kicker}
              {compactTitle}
              {metaRow}
              <SearchSnippet snippet={article.search_snippet} />
              {!hasMedia && feedActions}
            </s.CompactText>
          </s.CompactCard>
        ) : (
          // Preview: the image leads, then title + meta + short summary,
          // then the actions. Stacked on mobile, image-left beside the text
          // on desktop -- the same shape Headlines takes.
          <>
            <s.ArticleContent>
              {cardImage}
              <s.ContentColumn>
                {kicker}
                <s.TitleContainer>
                  <s.Title>{article.title}</s.Title>
                </s.TitleContainer>
                {metaRow}
                <SearchSnippet snippet={article.search_snippet} />
                {article.summary && (
                  <s.PreviewSummary>
                    <s.PreviewClampedSummary>{article.summary}</s.PreviewClampedSummary>
                  </s.PreviewSummary>
                )}
              </s.ContentColumn>
            </s.ArticleContent>
            {!hasMedia && feedActions}
          </>
        )}
      </s.PreviewCardClickable>
      {overflowElements}

      {/* Mounted only while open: each card renders one of these, so mounting
          eagerly would run the overlay's prefs fetch per card. Its interactive
          text is built in the card (see useArticlePreviewTokens in ArticlePreview)
          so it survives this unmount. */}
      {previewOpen && (
        <ArticlePreviewOverlay
          article={article}
          open
          interactiveTitle={interactiveTitle}
          interactiveSummary={interactiveSummary}
          onClose={onClosePreview}
          hasExtension={hasExtension}
          isArticleSaved={isArticleSaved}
          onToggleSave={onToggleSave}
          setIsArticleSaved={setIsArticleSaved}
          externalUrl={externalUrl}
          should_open_with_modal={shouldOpenWithModal}
          setDoNotShowRedirectionModal_UserPreference={setDoNotShowRedirectionModal_UserPreference}
        />
      )}
    </s.ArticlePreview>
  );
}
