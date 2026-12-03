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

// The learner picks the situation their lessons are about. Only where the
// situations come from, and how they are shown, differs:
//   - At A0, pills from the curated list (a0Situations.js, ordered the way a
//     newcomer needs them): their current situation, what the API suggested
//     after their latest lesson, then the next ones they have not had yet, a
//     recommendation, not a sample. Each pill says how many lessons they have
//     had in it. "More situations" shows them all, "Type your own" a field.
//   - Above A0, their own, which are sentences. The dialog shows the current
//     one whole and "Choose another situation ›", which opens a screen
//     listing them (SituationList, rows from situationRows.js): "+ New
//     situation", then "Suggested for you" (what the API suggested after the
//     latest situation lesson, DailyAudioLesson.next_situations), then
//     "Yours" (the situations they had lessons in, most recent first), each
//     whole. Picking one goes back to the dialog with it. A row of theirs has
//     a ✕ to remove it (hide_audio_lesson_situation), with an Undo.
// A saved situation that is none of the others (typed by the learner) is
// shown too. With nothing to pick from (above A0, before any situation
// lesson) the text field is all there is.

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

// Above A0, in the dialog: the situation the lessons are about, whole
const CurrentSituation = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
`;

const CurrentName = styled.p`
  margin: 0;
  font-size: 1rem;
  line-height: 1.35;
  color: var(--text-primary);
`;

const NoneChosen = styled.p`
  margin: 0;
  font-size: 0.9rem;
  color: var(--text-secondary);
`;

// The screen listing them
const ListHeader = styled.div`
  margin-bottom: 0.6rem;
`;

const NewSituation = styled.button`
  width: 100%;
  padding: 0.65rem 0.8rem;
  border: 1.5px dashed var(--border-color);
  border-radius: 10px;
  background: none;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: left;
  color: var(--orange-text);
  cursor: pointer;
`;

const GroupLabel = styled.div`
  margin: 1rem 0 0.4rem;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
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
  // Above A0: removing situations (✕ on the list). removed: the wordings
  // removed in this dialog (key()), lastRemoved: the row "Undo" brings back.
  // Above A0: on the screen that lists the situations ("Choose another")
  const [choosing, setChoosing] = useState(false);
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
    const allRows = situationRows(suggested, situations);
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
    if (typing) return typingView;

    // The dialog shows the situation the lessons are about, whole, and a way
    // to another: the learner's situations are sentences, and a list of them
    // made the dialog a wall. The list is a screen of its own (choosing).
    if (!choosing) {
      const chosen = findRow(list, subject);
      const name = chosen ? chosen.label : (subject || "").trim() ? situationLabel(subject) : null;
      return (
        <CurrentSituation>
          {name ? <CurrentName>{name}</CurrentName> : <NoneChosen>No situation chosen yet</NoneChosen>}
          <LinkButton type="button" onClick={() => setChoosing(true)}>
            {name ? "Choose another situation ›" : "Choose a situation ›"}
          </LinkButton>
        </CurrentSituation>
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

    // Picking one is the choice: back to the dialog with it
    const pick = (row) => {
      if (!row.values.some((v) => sameSituation(v, subject))) setSubject(row.value);
      setLastRemoved(null);
      setChoosing(false);
    };

    const suggestedRows = list.filter((row) => row.suggested);
    const ownRows = list.filter((row) => !row.suggested);

    return (
      <div>
        <ListHeader>
          <LinkButton type="button" onClick={() => setChoosing(false)}>
            ‹ Back
          </LinkButton>
        </ListHeader>
        <NewSituation
          type="button"
          onClick={() => {
            setPrevious(subject);
            setSubject(draft);
            setTyping(true);
          }}
        >
          + New situation
        </NewSituation>
        {suggestedRows.length > 0 && (
          <>
            <GroupLabel>Suggested for you</GroupLabel>
            <SituationList rows={suggestedRows} subject={subject} onPick={pick} label="Suggested for you" />
          </>
        )}
        {ownRows.length > 0 && (
          <>
            <GroupLabel>Yours</GroupLabel>
            <SituationList rows={ownRows} subject={subject} onPick={pick} onRemove={remove} label="Yours" />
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
