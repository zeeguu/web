import { useState } from "react";
import styled from "styled-components";
import { Menu, MenuItem } from "@mui/material";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import { reportDialogPaperStyles } from "../components/ReportDialog.styles";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import strings from "../i18n/definitions";
import { shareLessonLink } from "./shareLessonLink";

// The lesson's actions, in the player, on today's lesson and on an opened past
// lesson alike: show its dialogue (useLessonDialogue, whose text goes under the
// player) and share it, one word each. Whether the dialogue is open shows in
// its button's colour (and aria-expanded), not in a longer label.
// The rare actions, where given (onDelete, onReport), sit behind "⋯ More"
// (icon and word, like the other two, and like the tab bar's More), as
// Hide and Report do on the Read page's cards: out of the way, and Delete not
// a single stray tap away.
export default function LessonActionRow({ api, lesson, dialogue, onDelete, onReport }) {
  const [menuAnchor, setMenuAnchor] = useState(null);
  if (!lesson?.lesson_id) return null;
  const closeAnd = (action) => () => {
    setMenuAnchor(null);
    action();
  };
  return (
    <ActionRow>
      {dialogue.available && (
        <ActionButton
          type="button"
          aria-expanded={dialogue.shown}
          aria-busy={dialogue.loading}
          onClick={dialogue.toggle}
          $active={dialogue.shown}
        >
          <ChatBubbleOutlineRoundedIcon style={{ fontSize: "1rem" }} />
          {strings.dialogue}
        </ActionButton>
      )}
      <ActionButton
        type="button"
        onClick={() => shareLessonLink(api, lesson.lesson_id, lesson.title, lesson.share_uuid)}
      >
        <IosShareRoundedIcon style={{ fontSize: "1rem" }} />
        Share
      </ActionButton>
      {(onDelete || onReport) && (
        <>
          <ActionButton
            type="button"
            aria-haspopup="menu"
            onClick={(e) => setMenuAnchor(e.currentTarget)}
          >
            <MoreHorizRoundedIcon style={{ fontSize: "1rem" }} />
            {strings.more}
          </ActionButton>
          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
            // The app's surface, in both themes; MUI's own is white.
            slotProps={{ paper: { sx: reportDialogPaperStyles } }}
          >
            {onReport && <MenuItem onClick={closeAnd(onReport)}>Report a problem…</MenuItem>}
            {onDelete && <MenuItem onClick={closeAnd(onDelete)}>Delete lesson…</MenuItem>}
          </Menu>
        </>
      )}
    </ActionRow>
  );
}

const ActionRow = styled.div`
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  margin-top: 4px;
`;

const ActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 4px 6px;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 0.85rem;
  color: ${({ $active }) => ($active ? "var(--text-primary)" : "var(--text-secondary)")};
  font-weight: ${({ $active }) => ($active ? 600 : 400)};
  cursor: pointer;
`;
