import { useEffect, useState } from "react";
import styled from "styled-components";
import ClearableInput from "../components/ClearableInput";
import { SelectablePill } from "./SuggestionSelector.sc";
import { zeeguuOrange } from "../components/colors";
import { A0_SITUATIONS, lessonsIn, sameSituation } from "./a0Situations";
import { MAX_SUGGESTION_LENGTH } from "./suggestionTypes";

// The learner picks their daily situation from pills, at every level. Only
// where the pills come from differs:
//   - At A0, the curated list (a0Situations.js, ordered the way a newcomer
//     needs them): their current situation, what the API suggested after their
//     latest lesson, then the next ones they have not had yet, a
//     recommendation, not a sample.
//   - Above A0, their own: the current one, then the ones the API suggested
//     after their latest situation lesson (suggested, DailyAudioLesson.
//     next_situations), then the situations they had lessons in, most recent
//     first. "At the café" would be patronising at B1, and the learner's own
//     are one tap away instead of retyped.
// "More situations" shows them all, "Type your own" a text field. Each pill says
// how many lessons they have had in it. A saved situation that is none of the
// pills (typed by the learner) is a pill too (✏️), selected: opening the dialog
// on a text field with the keyboard up read as being asked to type something.
// With nothing to pick from (above A0, before any situation lesson) the text
// field is all there is.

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

// Above A0: the suggested ones, then the situations had (the API sends them
// most recent first; an API from before lesson_type sends none here, as its
// list mixes in topics).
// A lesson stored without the learner's wording (raw_suggestion is nullable)
// goes by the canonical one; with neither, there is nothing to show.
export function ownSituations(suggested, situations) {
  const had = (situations || [])
    .filter((s) => s.lesson_type === "situation")
    .map((s) => s.raw_suggestion || s.canonical_suggestion)
    .filter(Boolean)
    .map((value) => ({ label: value, value }));
  return unique([...(suggested || []).map((s) => ({ label: s, value: s })), ...had]);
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

export default function SituationPicker({ api, language, a0, suggested, subject, setSubject, placeholder }) {
  // null until loaded: the pills depend on it, and pills that move under the
  // learner's finger once it arrives would be worse than a moment's wait.
  const [situations, setSituations] = useState(null);
  // Typing their own, after tapping "Type your own".
  const [typing, setTyping] = useState(false);
  // What was selected before "Type your own", put back by "Back to the list".
  const [previous, setPrevious] = useState(subject);
  // What they typed, kept when they go back to the list, for when they return.
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  // The saved situation, fixed for the life of the dialog: tapping another pill
  // must not reshuffle the pills.
  const [saved] = useState(() => (subject || "").trim() || null);

  useEffect(() => {
    api.getAudioLessonSituations(language, setSituations, () => setSituations([]));
  }, [api, language]);

  if (situations === null) return null;

  const all = a0 ? unique([...suggestedA0Situations(suggested), ...A0_SITUATIONS]) : ownSituations(suggested, situations);
  const current = saved && find(all, saved);
  // At A0 what the API suggested comes before the beginner list's own
  // recommendation, as above A0
  const shown = expanded
    ? all
    : a0
      ? unique([current, ...suggestedA0Situations(suggested), ...recommendedA0Situations(null, situations)]).slice(
          0,
          RECOMMENDED + 1,
        )
      : unique([current, ...all]).slice(0, RECOMMENDED + 1);
  // The saved situation when it is none of the pills
  const custom = saved && !current ? saved : null;
  const isCustom = custom !== null && sameSituation(subject, custom);
  const nothingToPick = all.length === 0 && !custom;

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

  if (nothingToPick) return input;

  // Typing their own takes the dialog over: the field alone, and a way back.
  // A second popup on top of this one would be two layers on a phone, with
  // the keyboard covering the second.
  if (typing) {
    return (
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
  }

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
        <LinkButton
          type="button"
          onClick={() => {
            setPrevious(subject);
            // Their own situation, or what they typed before going back, to
            // edit rather than retype.
            setSubject(draft || (isCustom ? subject : ""));
            setTyping(true);
          }}
        >
          Type your own
        </LinkButton>
      </Links>
    </div>
  );
}
