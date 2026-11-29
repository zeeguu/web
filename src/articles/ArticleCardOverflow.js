import { Menu, MenuItem } from "@mui/material";
import { ReportBrokenArticleDialog } from "../reader/ReportBrokenArticle";
import { reportDialogPaperStyles } from "../components/ReportDialog.styles";

// Logged with a report made from a card, as the reader logs WEB_READER.
const ARTICLE_LIST_SOURCE = "ARTICLE_LIST";

// Hide and Report are rare, so they live behind an overflow rather than
// standing beside Save on every card. Shared by every card shape.
export default function ArticleCardOverflow({
  article,
  anchorEl,
  onCloseMenu,
  onHide,
  reportMounted,
  reportOpen,
  onOpenReport,
  onCloseReport,
}) {
  return (
    <>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={onCloseMenu}
        onClick={(e) => e.stopPropagation()}
        // Same app surface as the report dialog it opens; MUI's own is white.
        slotProps={{ paper: { sx: reportDialogPaperStyles } }}
      >
        <MenuItem
          onClick={(e) => {
            e.stopPropagation();
            onCloseMenu();
            onHide();
          }}
        >
          Hide from feed
        </MenuItem>
        <MenuItem
          onClick={(e) => {
            e.stopPropagation();
            onCloseMenu();
            onOpenReport();
          }}
        >
          Report…
        </MenuItem>
      </Menu>

      {/* The dialog renders in a portal, but React still bubbles its clicks up
          to the card, which would open the article -- hence stopPropagation.
          Not mounted until first opened: every card has one. */}
      {reportMounted && (
        <span onClick={(e) => e.stopPropagation()}>
          <ReportBrokenArticleDialog
            articleID={article.id}
            sourceID={article.source_id}
            UMR_SOURCE={ARTICLE_LIST_SOURCE}
            open={reportOpen}
            onClose={onCloseReport}
          />
        </span>
      )}
    </>
  );
}
