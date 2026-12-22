import styled, { css } from "styled-components";

// The weekly bars under the calendar on History use the same gap, so a
// week's column of days sits on its bar.
export const COLUMN_GAP = "4px";

// Columns share the width there is (minmax(0, …) lets them shrink below their
// content), or with $cell are that wide each and the calendar scrolls.
const columns = ({ $weeks, $cell }) => `repeat(${$weeks}, ${$cell || "minmax(0, 1fr)"})`;

// Around a calendar of fixed squares longer than the width: it scrolls
// sideways, opened at its right end (today).
// overscroll-behavior: at either end the swipe stops there, rather than move
// the page or go back a page (with data-no-swipe-back on it, which
// useSwipeBack leaves alone).
export const Scroller = styled.div`
  overflow-x: auto;
  overscroll-behavior-x: contain;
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
// calendar everyone has seen on a GitHub profile. Or in the learner's own
// colour, when Frame sets the shades (calendarShades). The squares carry no
// activity colour; the calendar is about when.
//
// Only a day that reached its goal is green; a day short of it is grey, as
// dark as it was long. A day from before the goal records ($goalUnknown)
// stays green: it may well have reached it, and grey would say it did not.

const SHORT_OF_GOAL = {
  1: "color-mix(in srgb, var(--text-primary) 15%, transparent)",
  2: "color-mix(in srgb, var(--text-primary) 25%, transparent)",
  3: "color-mix(in srgb, var(--text-primary) 35%, transparent)",
  4: "color-mix(in srgb, var(--text-primary) 45%, transparent)",
};

function shade({ $level, $shortOfGoal }) {
  if ($level > 0 && $shortOfGoal) return SHORT_OF_GOAL[$level];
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

  /* The goal reached: an edge in the full colour. On a long day it is the
     fill's own colour and does not show; on a short one it sets the day
     apart from the grey of a day short of the goal. */
  box-shadow: ${({ $goal }) => ($goal ? "inset 0 0 0 1.5px var(--calendar-4)" : "none")};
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

// one thing the note says: the streak, the grey, the scale
export const NoteItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;

  ${Day} {
    width: 0.75rem;
  }
`;

// How strong the learner's colour is at each level, from a little to all of it
const STRENGTHS = [30, 55, 80, 100];

const ownShades = (base) =>
  STRENGTHS.map((percent, i) => `--calendar-${i + 1}: color-mix(in srgb, ${base} ${percent}%, transparent);`).join(
    "\n",
  );

// Holds the calendar and its note. With the learner's own colour
// (--calendar-own, from calendarShades) it replaces index.css's greens with
// shades of it; on the dark ground the colour is lightened first, or a dark
// one (slate, navy) would vanish into it.
export const Frame = styled.div`
  ${({ $own }) =>
    $own &&
    css`
      ${ownShades("var(--calendar-own)")}

      :root[data-theme="dark"] & {
        ${ownShades("color-mix(in oklab, var(--calendar-own) 60%, white)")}
      }
    `}
`;
