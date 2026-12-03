import CheckIcon from "@mui/icons-material/Check";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { lessonCountText, rowHas } from "./situationRows";
import {
  SituationRows,
  SituationRow,
  PickButton,
  CheckSlot,
  SituationName,
  LessonCount,
  RemoveButton,
} from "./SituationList.sc";

// The learner's situations above A0 (rows: situationRows.js), on the screen
// that lists them ("Choose another situation"). Their own wording is often a
// sentence: each row shows it whole, wrapping, left-aligned. Cut to a line it
// could not be told apart; as pills it was a wall of buttons. A row the
// learner had lessons in has a ✕ to remove it (onRemove); a suggestion has
// none, it is not theirs. label: the list's name for screen readers.
export default function SituationList({ rows, subject, onPick, onRemove, label = "Situation" }) {
  return (
    <SituationRows role="radiogroup" aria-label={label}>
      {rows.map((row) => {
        const selected = rowHas(row, subject);
        const count = lessonCountText(row.lessons);
        return (
          <SituationRow key={row.value}>
            <PickButton
              type="button"
              role="radio"
              aria-checked={selected}
              title={row.label}
              onClick={() => onPick(row)}
            >
              <CheckSlot aria-hidden="true">{selected && <CheckIcon />}</CheckSlot>
              <SituationName $selected={selected}>{row.label}</SituationName>
              {count && <LessonCount>{count}</LessonCount>}
            </PickButton>
            {onRemove && !row.suggested && (
              <RemoveButton type="button" aria-label={`Remove ${row.label}`} onClick={() => onRemove(row)}>
                <CloseRounded />
              </RemoveButton>
            )}
          </SituationRow>
        );
      })}
    </SituationRows>
  );
}
