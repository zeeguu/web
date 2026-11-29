import styled from "styled-components";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import strings from "../i18n/definitions";
import { shareLessonLink } from "./shareLessonLink";

// The lesson's actions, in the player, on today's lesson and on an opened past
// lesson alike: show its dialogue (useLessonDialogue, whose text goes under the
// player), share it, and, where onDelete is given, delete it. One word each,
// so all three fit on one row on a phone. Whether the dialogue is open shows
// in its button's colour (and aria-expanded), not in a longer label.
export default function LessonActionRow({ api, lesson, dialogue, onDelete }) {
  if (!lesson?.lesson_id) return null;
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
      {onDelete && (
        <ActionButton type="button" onClick={onDelete}>
          <DeleteOutlineRoundedIcon style={{ fontSize: "1rem" }} />
          {strings.delete}
        </ActionButton>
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
