import styled from "styled-components";

// Room left of the squares for the weekday names. The weekly bars under the
// calendar on History leave the same room, so a week's column of days sits on
// its bar.
export const WEEKDAY_GUTTER = "2rem";
export const COLUMN_GAP = "4px";

// minmax(0, …): a year of columns shrinks to the width there is, rather than
// running out of it
const columns = ({ $weeks }) => `${WEEKDAY_GUTTER} repeat(${$weeks}, minmax(0, 1fr))`;

export const Months = styled.div`
  display: grid;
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
  grid-template-columns: ${columns};
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  gap: 3px ${COLUMN_GAP};
  margin-bottom: 1.2em;
`;

// line-height 0: the name is drawn centred on its row without making it
// taller, so the rows stay even where the squares are smaller than the text
export const Weekday = styled.span`
  font-size: 0.7rem;
  line-height: 0;
  align-self: center;
  color: var(--text-muted);
`;

// Ink, more of it the longer the day: dark on the light ground, light on the
// dark one. One ink, no activity colours: the calendar is about when.
const SHADE = {
  0: "var(--bg-tertiary)",
  1: "color-mix(in srgb, var(--text-primary) 22%, transparent)",
  2: "color-mix(in srgb, var(--text-primary) 42%, transparent)",
  3: "color-mix(in srgb, var(--text-primary) 64%, transparent)",
  4: "color-mix(in srgb, var(--text-primary) 88%, transparent)",
};

export const Day = styled.span`
  position: relative;
  aspect-ratio: 1;
  border-radius: 2px;
  background: ${({ $level }) => SHADE[$level]};
  visibility: ${({ $future }) => ($future ? "hidden" : "visible")};
  outline: ${({ $today }) => ($today ? "1.5px solid var(--text-secondary)" : "none")};
  outline-offset: 1px;

  /* The day's goal reached: a dot in the middle, in the ground's colour on
     a dark day and in ink on a light one, so it shows on every shade
     without bringing a colour in. */
  &::after {
    content: "";
    display: ${({ $goal }) => ($goal ? "block" : "none")};
    position: absolute;
    top: 50%;
    left: 50%;
    width: min(36%, 6px); /* no bigger on History's large squares */
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: ${({ $level }) => ($level >= 2 ? "var(--bg-primary)" : "var(--text-primary)")};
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
