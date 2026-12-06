import { useEffect, useState } from "react";
import styled from "styled-components";
import ClearableInput from "../components/ClearableInput";
import { zeeguuOrange } from "../components/colors";
import { A0_SITUATIONS, lessonsIn, sameSituation } from "./a0Situations";
import { MAX_SUGGESTION_LENGTH } from "./suggestionTypes";
import SituationList from "./SituationList";
import { RemovedLine } from "./SituationList.sc";
import { findRow, rowHas, situationLabel, situationRows } from "./situationRows";

// The learner picks the situation their lessons are about. Only where the
// situations come from, and how they are shown, differs:
//   - At A0, rows from the curated list (a0Situations.js, ordered the way a
//     newcomer needs them), in the same list as above A0 (SituationList):
//     their current situation, what the API suggested after their latest
//     lesson, then the next ones they have not had yet, a recommendation, not
//     a sample. Each row says how many lessons they have had in it. "More
//     situations" shows them all, "New situation" a field.
//   - Above A0, their own, which are sentences. The dialog opens on the
//     current one in a field, to change a word of it or clear it and write
//     another; under it "Suggested for you" (what the API suggested after the
//     latest situation lesson, DailyAudioLesson.next_situations), and "Your
//     situations (N) ›", a screen listing theirs (SituationList, rows from
//     situationRows.js), most recent first, each whole. Picking one there
//     goes back with it. A row of theirs has a ✕ to remove it
//     (hide_audio_lesson_situation), with an Undo. With onChoose, picking a
//     row saves it at once (see DailyLessonSettingsDialog).
// Topics above A0 the same way (kind "topic"): the current one in the field,
// suggestions, and "Past topics (N) ›". What is suggested is the caller's
// (SuggestionSelector: the API's, else starterSubjects.js).
// A saved situation that is none of the others (typed by the learner) is
// shown too. With nothing to pick from (above A0, before any situation
// lesson) the text field is all there is.

const RECOMMENDED = 3;

const Links = styled.div`
  display: flex;
  gap: 1.2rem;
  margin-top: 0.7rem;
`;

const LinkButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: ${zeeguuOrange};
  cursor: pointer;
`;

// The field under the suggestions, when nothing is saved yet
const FieldBelow = styled.div`
  margin-top: 0.8rem;
`;

// The screen listing them
const ListHeader = styled.div`
  margin-bottom: 0.6rem;
`;

const GroupLabel = styled.div`
  margin: 1rem 0 0.4rem;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
`;

const unique = (choices) =>
  choices.filter((choice, i) => choice && choices.findIndex((c) => c && sameSituation(c.value, choice.value)) === i);

const find = (choices, subject) => choices.find((c) => sameSituation(c.value, subject)) || null;

// A0: the current situation and the next ones not had yet; had them all, the
// ones had least.
export function recommendedA0Situations(current, situations) {
  const notHad = A0_SITUATIONS.filter((s) => s !== current && lessonsIn(s.value, situations) === 0);
  const rest = notHad.length
    ? notHad
    : A0_SITUATIONS.filter((s) => s !== current).sort(
        (a, b) => lessonsIn(a.value, situations) - lessonsIn(b.value, situations),
      );
  return [...(current ? [current] : []), ...rest.slice(0, RECOMMENDED)];
}

// A0: what the API suggested after the latest lesson, as the beginner list's
// pill where it is one of them, else as it is.
export function suggestedA0Situations(suggested) {
  return (suggested || []).filter(Boolean).map((s) => find(A0_SITUATIONS, s) || { label: s, value: s });
}

// A0: a situation from the beginner list (or the learner's own, ✏️) as a row
// of the same list as above A0, its emoji before its name
const a0Row = ({ emoji, label, value }, situations) => ({
  label: emoji ? `${emoji} ${label}` : situationLabel(label),
  value,
  values: [value],
  lessons: lessonsIn(value, situations),
});

const key = (text) => (text || "").trim().toLowerCase();

export default function SituationPicker({
  api,
  language,
  a0,
  suggested,
  subject,
  setSubject,
  placeholder,
  onChoose,
  kind = "situation",
}) {
  // null until loaded: the list depends on it, and rows that move under the
  // learner's finger once it arrives would be worse than a moment's wait.
  const [situations, setSituations] = useState(null);
  // Typing their own, after tapping "New situation".
  const [typing, setTyping] = useState(false);
  // What was selected before "New situation", put back by "Back to the list".
  const [previous, setPrevious] = useState(subject);
  // What they typed, kept when they go back to the list, for when they return.
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  // The saved situation, fixed for the life of the dialog: tapping another one
  // must not reshuffle the list.
  const [saved] = useState(() => (subject || "").trim() || null);
  // Above A0: on the screen that lists the learner's own ("Past situations")
  const [choosing, setChoosing] = useState(false);
  // Above A0: removing situations (✕ on the list). removed: the wordings
  // removed in this dialog (key()), lastRemoved: the row "Undo" brings back.
  const [removed, setRemoved] = useState(() => new Set());
  const [lastRemoved, setLastRemoved] = useState(null);

  useEffect(() => {
    api.getAudioLessonSituations(language, setSituations, () => setSituations([]));
  }, [api, language]);

  if (situations === null) return null;

  const input = (
    <ClearableInput
      placeholder={placeholder}
      maxLength={MAX_SUGGESTION_LENGTH}
      value={subject}
      onChange={(e) => setSubject(e.target.value.replace(/\n/g, " "))}
      onClear={() => setSubject("")}
      autoFocus={typing}
    />
  );

  const typeYourOwn = (startFrom) => (
    <LinkButton
      type="button"
      onClick={() => {
        setPrevious(subject);
        // Their own situation, or what they typed before going back, to
        // edit rather than retype.
        setSubject(draft || startFrom);
        setTyping(true);
      }}
    >
      New situation
    </LinkButton>
  );

  // Typing their own takes the dialog over: the field alone, and a way back.
  // A second popup on top of this one would be two layers on a phone, with
  // the keyboard covering the second.
  const typingView = (
    <div>
      {input}
      <Links>
        <LinkButton
          type="button"
          onClick={() => {
            setDraft(subject);
            setSubject(previous);
            setTyping(false);
          }}
        >
          ← Back to the list
        </LinkButton>
      </Links>
    </div>
  );

  if (!a0) {
    const allRows = situationRows(suggested, situations, kind);
    const pastLabel = kind === "topic" ? "Past topics" : "Past situations";
    const isRemoved = (value) => removed.has(key(value));
    const rows = allRows.filter((row) => !row.values.some(isRemoved));
    // The saved situation when it is none of the rows (typed by the learner)
    const customRow =
      saved && !findRow(allRows, saved) && !isRemoved(saved)
        ? { label: situationLabel(saved), value: saved, values: [saved], lessons: lessonsIn(saved, situations) }
        : null;
    const list = customRow ? [customRow, ...rows] : rows;
    // From what was there when the dialog opened: removing the last one
    // leaves an empty list, not a text field that takes over.
    if (allRows.length === 0 && !customRow && removed.size === 0) return input;
    // Picking a row is the choice. With onChoose (changing daily lessons
    // already set up) it is saved at once and the dialog closes, as the Pace
    // and the Schedule do; else it is selected, for the dialog's button.
    const pick = (row) => {
      setLastRemoved(null);
      setChoosing(false);
      if (onChoose) return onChoose(row.value);
      if (!row.values.some((v) => sameSituation(v, subject))) setSubject(row.value);
    };

    const suggestedRows = list.filter((row) => row.suggested && !rowHas(row, saved));
    // A typed one without lessons yet is in the field, not in the past ones
    const ownRows = list.filter((row) => !row.suggested && (row !== customRow || row.lessons > 0));

    // The dialog opens on the situation the lessons are about, in a field:
    // changing a word of it is the most common change, and clearing it is how
    // to write a new one. Under it what the API suggests, then a link to the
    // learner's own: going back to an old one is rarer, and listed here they
    // made the dialog a wall that grew with every situation.
    if (!choosing) {
      // With a saved one, the field is on top, to change a word of it. With
      // none (a first time, or coming from another type), picking is the easy
      // way and comes first; the field is the fallback at the bottom, one
      // line. Decided from what was saved when the dialog opened, so it does
      // not jump while the learner types or clears it.
      const fieldFirst = !!saved;
      const field = (
        <ClearableInput
          placeholder={fieldFirst ? placeholder : "Or write your own…"}
          maxLength={MAX_SUGGESTION_LENGTH}
          value={subject}
          onChange={(e) => setSubject(e.target.value.replace(/\n/g, " "))}
          onClear={() => setSubject("")}
        />
      );
      return (
        <div>
          {fieldFirst && field}
          {suggestedRows.length > 0 && (
            <>
              <GroupLabel>Suggested for you</GroupLabel>
              <SituationList rows={suggestedRows} subject={subject} onPick={pick} label="Suggested for you" />
            </>
          )}
          {!fieldFirst && <FieldBelow>{field}</FieldBelow>}
          {ownRows.length > 0 && (
            <Links>
              <LinkButton type="button" onClick={() => setChoosing(true)}>
                {pastLabel} ({ownRows.length}) ›
              </LinkButton>
            </Links>
          )}
        </div>
      );
    }

    const setRemovedValues = (values, isGone) =>
      setRemoved((before) => {
        const after = new Set(before);
        values.forEach((v) => (isGone ? after.add(key(v)) : after.delete(key(v))));
        return after;
      });

    const putBack = ({ row, wasSelected }) => {
      setRemovedValues(row.values, false);
      // Still nothing picked since: it is selected again
      if (wasSelected && !(subject || "").trim()) setSubject(row.value);
    };

    const remove = (row) => {
      const removal = { row, wasSelected: row.values.some((v) => sameSituation(v, subject)) };
      setRemovedValues(row.values, true);
      // Removing the selected one only unselects it
      if (removal.wasSelected) setSubject("");
      setLastRemoved(removal);
      row.values.forEach((v) =>
        api.hideAudioLessonSubject(language, kind, v, null, () => {
          putBack(removal);
          setLastRemoved(null);
        }),
      );
    };

    const undo = () => {
      putBack(lastRemoved);
      lastRemoved.row.values.forEach((v) => api.unhideAudioLessonSubject(language, kind, v));
      setLastRemoved(null);
    };

    // The learner's own, all of them, where they can also remove one
    return (
      <div>
        <ListHeader>
          <LinkButton type="button" onClick={() => setChoosing(false)}>
            ‹ Back
          </LinkButton>
        </ListHeader>
        {ownRows.length > 0 && (
          <>
            <GroupLabel>{pastLabel}</GroupLabel>
            <SituationList rows={ownRows} subject={subject} onPick={pick} onRemove={remove} label={pastLabel} />
          </>
        )}
        {lastRemoved && (
          <RemovedLine role="status">
            Removed ·
            <LinkButton type="button" onClick={undo}>
              Undo
            </LinkButton>
          </RemovedLine>
        )}
      </div>
    );
  }

  const all = unique([...suggestedA0Situations(suggested), ...A0_SITUATIONS]);
  const current = saved && find(all, saved);
  // What the API suggested comes before the beginner list's own recommendation
  const shown = expanded
    ? all
    : unique([current, ...suggestedA0Situations(suggested), ...recommendedA0Situations(null, situations)]).slice(
        0,
        RECOMMENDED + 1,
      );
  // The saved situation when it is none of the pills
  const custom = saved && !current ? saved : null;
  const isCustom = custom !== null && sameSituation(subject, custom);

  if (typing) return typingView;

  return (
    <div>
      <SituationList
        rows={[
          ...(custom ? [a0Row({ emoji: "✏️", label: custom, value: custom }, situations)] : []),
          ...shown.map((choice) => a0Row(choice, situations)),
        ]}
        subject={subject}
        onPick={(row) => (onChoose ? onChoose(row.value) : setSubject(row.value))}
      />
      <Links>
        {!expanded && all.length > shown.length && (
          <LinkButton type="button" onClick={() => setExpanded(true)}>
            More situations
          </LinkButton>
        )}
        {typeYourOwn(isCustom ? subject : "")}
      </Links>
    </div>
  );
}
