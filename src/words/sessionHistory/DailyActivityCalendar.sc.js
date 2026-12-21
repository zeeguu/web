import styled from "styled-components";

// The weekly bars under the calendar on History use the same gap, so a
// week's column of days sits on its bar.
export const COLUMN_GAP = "4px";

// Columns share the width there is (minmax(0, …) lets them shrink below their
// content), or with $cell are that wide each and the calendar scrolls.
const columns = ({ $weeks, $cell }) => `repeat(${$weeks}, ${$cell || "minmax(0, 1fr)"})`;

// Around a calendar of fixed squares longer than the width: it scrolls
// sideways, opened at its right end (today).
export const Scroller = styled.div`
  overflow-x: auto;
  scrollbar-width: thin;
  margin-bottom: 1.2em;
  padding: 2px 2px 4px; /* room for today's outline */

  > div:last-child {
    margin-bottom: 0;
  }
`;

export const Months = styled.div`
  display: grid;
  width: ${({ $cell }) => ($cell ? "max-content" : "auto")};
  grid-template-columns: ${columns};
  column-gap: ${COLUMN_GAP};
  margin-bottom: 4px;
  font-size: 0.7rem;
  line-height: 1;
  color: var(--text-muted);
`;

// a month's name over the week its first day falls in; it runs on over the
// next columns, which have none
export const Month = styled.span`
  grid-row: 1;
  white-space: nowrap;
`;

export const Calendar = styled.div`
  display: grid;
  width: ${({ $cell }) => ($cell ? "max-content" : "auto")};
  grid-template-columns: ${columns};
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  gap: 3px ${COLUMN_GAP};
  margin-bottom: 1.2em;
`;

// Green, more of it the longer the day, in GitHub's shades (index.css): the
// calendar everyone has seen on a GitHub profile. The squares carry no
// activity colour; the calendar is about when.
//
// How a day that reached its goal shows ($mark): "dot", a dot on its green;
// or "color", where only such days are green and a day short of the goal is
// grey, as dark as it was long. A day from before the goal records
// ($goalUnknown) stays green: it may well have reached it.
export const MARKS = { DOT: "dot", COLOR: "color" };

const SHORT_OF_GOAL = {
  1: "color-mix(in srgb, var(--text-primary) 15%, transparent)",
  2: "color-mix(in srgb, var(--text-primary) 25%, transparent)",
  3: "color-mix(in srgb, var(--text-primary) 35%, transparent)",
  4: "color-mix(in srgb, var(--text-primary) 45%, transparent)",
};

function shade({ $level, $mark, $goal, $goalUnknown }) {
  if ($mark === MARKS.COLOR && $level > 0 && !$goal && !$goalUnknown) return SHORT_OF_GOAL[$level];
  return `var(--calendar-${$level})`;
}

export const Day = styled.span`
  position: relative;
  aspect-ratio: 1;
  border-radius: 2px;
  background: ${shade};
  visibility: ${({ $future }) => ($future ? "hidden" : "visible")};
  outline: ${({ $today }) => ($today ? "1.5px solid var(--text-secondary)" : "none")};
  outline-offset: 1px;

  /* The day's goal reached: a dot in the middle, in a colour that stands
     out on that shade (index.css) */
  &::after {
    content: "";
    display: ${({ $goal, $mark }) => ($goal && $mark !== MARKS.COLOR ? "block" : "none")};
    position: absolute;
    top: 50%;
    left: 50%;
    width: min(36%, 6px); /* no bigger on History's large squares */
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: ${({ $level }) => `var(--calendar-dot-${$level || 1})`};
  }
`;

export const Note = styled.div`
  margin: -0.6em 0 1.2em;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 0.3em 1.2em;
  font-size: 0.75rem;
  color: var(--text-muted);
`;

// one thing the note says: a scale, the ring, the streak
export const NoteItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;

  ${Day} {
    width: 0.75rem;
  }
`;
