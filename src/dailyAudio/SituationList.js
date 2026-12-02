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

// The learner's situations above A0, one line each (rows: situationRows.js).
// Their own wording is often a sentence, and as pills it wrapped into a wall
// of two-line buttons; on one line, cut with an ellipsis, a list scans.
// While editing, each row has a ✕ to remove it from the list.
export default function SituationList({ rows, subject, onPick, editing, onRemove }) {
  return (
    <SituationRows role="radiogroup" aria-label="Situation">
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
            {editing && (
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
