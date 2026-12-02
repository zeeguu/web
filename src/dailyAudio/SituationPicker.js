import { useEffect, useState } from "react";
import styled from "styled-components";
import ClearableInput from "../components/ClearableInput";
import { SelectablePill } from "./SuggestionSelector.sc";
import { zeeguuOrange } from "../components/colors";
import { A0_SITUATIONS, lessonsIn, sameSituation } from "./a0Situations";
import { MAX_SUGGESTION_LENGTH } from "./suggestionTypes";
import SituationList from "./SituationList";
import { RemovedLine } from "./SituationList.sc";
import { findRow, situationLabel, situationRows } from "./situationRows";

// The learner picks their daily situation from a list. Only where it comes
// from, and how it looks, differs:
//   - At A0, pills from the curated list (a0Situations.js, ordered the way a
//     newcomer needs them): their current situation, what the API suggested
//     after their latest lesson, then the next ones they have not had yet, a
//     recommendation, not a sample. Each pill says how many lessons they have
//     had in it.
//   - Above A0, their own, one per line (SituationList, rows from
//     situationRows.js): the current one, then the ones the API suggested
//     after their latest situation lesson (suggested, DailyAudioLesson.
//     next_situations), then the situations they had lessons in, most recent
//     first. "At the café" would be patronising at B1, and the learner's own
//     are one tap away instead of retyped. "Edit" lets them remove the ones
//     they are done with (hide_audio_lesson_situation), with an Undo.
// "More situations" shows them all, "New situation" a text field. A saved
// situation that is none of the others (typed by the learner) is shown too,
// selected: opening the dialog on a text field with the keyboard up read as
// being asked to type something. With nothing to pick from (above A0, before
// any situation lesson) the text field is all there is.

const RECOMMENDED = 3;

const Pills = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
`;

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

const Count = styled.span`
  font-weight: 400;
  opacity: 0.7;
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

function SituationPill({ emoji, label, lessons, selected, onClick }) {
  return (
    <SelectablePill
      type="button"
      role="radio"
      aria-checked={selected}
      $selected={selected}
      title={lessons ? `${lessons} ${lessons === 1 ? "lesson" : "lessons"} so far` : "New"}
      onClick={onClick}
    >
      {emoji && <span aria-hidden="true">{emoji} </span>}
      {label}
      {lessons > 0 && <Count> · {lessons}</Count>}
    </SelectablePill>
  );
}

const key = (text) => (text || "").trim().toLowerCase();

export default function SituationPicker({ api, language, a0, suggested, subject, setSubject, placeholder }) {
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
  // Above A0: removing situations ("Edit"). removed: the wordings removed in
  // this dialog (key()), lastRemoved: the row "Undo" brings back.
  const [editing, setEditing] = useState(false);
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
        setEditing(false);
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
    const allRows = situationRows(suggested, situations);
    const isRemoved = (value) => removed.has(key(value));
    const rows = allRows.filter((row) => !row.values.some(isRemoved));
    const current = findRow(rows, saved);
    // The saved situation when it is none of the rows (typed by the learner)
    const customRow =
      saved && !findRow(allRows, saved) && !isRemoved(saved)
        ? { label: situationLabel(saved), value: saved, values: [saved], lessons: lessonsIn(saved, situations) }
        : null;
    const list = customRow ? [customRow, ...rows] : rows;
    const first = current || customRow;
    const shown = expanded
      ? list
      : [...(first ? [first] : []), ...list.filter((row) => row !== first)].slice(0, RECOMMENDED + 1);
    // From what was there when the dialog opened: removing the last one
    // leaves an empty list, not a text field that takes over.
    if (allRows.length === 0 && !customRow && removed.size === 0) return input;
    if (typing) return typingView;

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
        api.hideAudioLessonSituation(language, v, null, () => {
          putBack(removal);
          setLastRemoved(null);
        }),
      );
    };

    const undo = () => {
      putBack(lastRemoved);
      lastRemoved.row.values.forEach((v) => api.unhideAudioLessonSituation(language, v));
      setLastRemoved(null);
    };

    return (
      <div>
        <SituationList
          rows={shown}
          subject={subject}
          editing={editing}
          onPick={(row) => {
            if (!row.values.some((v) => sameSituation(v, subject))) setSubject(row.value);
          }}
          onRemove={remove}
        />
        {lastRemoved && (
          <RemovedLine role="status">
            Removed ·
            <LinkButton type="button" onClick={undo}>
              Undo
            </LinkButton>
          </RemovedLine>
        )}
        <Links>
          {!expanded && list.length > shown.length && (
            <LinkButton type="button" onClick={() => setExpanded(true)}>
              More situations
            </LinkButton>
          )}
          {(list.length > 0 || editing) && (
            <LinkButton
              type="button"
              onClick={() => {
                setEditing(!editing);
                setLastRemoved(null);
              }}
            >
              {editing ? "Done" : "Edit"}
            </LinkButton>
          )}
          {typeYourOwn(customRow && sameSituation(subject, customRow.value) ? subject : "")}
        </Links>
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
      <Pills role="radiogroup" aria-label="Situation">
        {custom && (
          <SituationPill
            emoji="✏️"
            label={custom}
            lessons={lessonsIn(custom, situations)}
            selected={isCustom}
            onClick={() => setSubject(custom)}
          />
        )}
        {shown.map(({ emoji, label, value }) => (
          <SituationPill
            key={value}
            emoji={emoji}
            label={label}
            lessons={lessonsIn(value, situations)}
            selected={sameSituation(subject, value)}
            onClick={() => setSubject(value)}
          />
        ))}
      </Pills>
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
