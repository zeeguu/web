import styled from "styled-components";

// Room left of the squares for the weekday names. The weekly bars under the
// calendar leave the same room, so a week's column of days sits on its bar.
export const WEEKDAY_GUTTER = "2rem";
export const COLUMN_GAP = "4px";

export const Calendar = styled.div`
  display: grid;
  grid-template-columns: ${WEEKDAY_GUTTER} repeat(${({ $weeks }) => $weeks}, 1fr);
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  gap: 3px ${COLUMN_GAP};
  margin-bottom: 1.2em;
`;

export const Weekday = styled.span`
  font-size: 0.7rem;
  line-height: 1;
  align-self: center;
  color: var(--text-muted);
`;

// The brand orange, more of it the longer the day: see-through steps work on
// the light ground and the dark one alike.
const SHADE = {
  0: "var(--bg-tertiary)",
  1: "color-mix(in srgb, var(--orange-500) 30%, transparent)",
  2: "color-mix(in srgb, var(--orange-500) 55%, transparent)",
  3: "color-mix(in srgb, var(--orange-500) 80%, transparent)",
  4: "var(--orange-500)",
};

export const Day = styled.span`
  aspect-ratio: 1;
  border-radius: 3px;
  background: ${({ $level }) => SHADE[$level]};
  visibility: ${({ $future }) => ($future ? "hidden" : "visible")};
  outline: ${({ $today }) => ($today ? "1.5px solid var(--text-secondary)" : "none")};
  outline-offset: 1px;
`;

export const Scale = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 3px;
  margin: -0.6em 0 1.2em;
  font-size: 0.75rem;
  color: var(--text-muted);

  ${Day} {
    width: 0.75rem;
  }

  span:first-child {
    margin-right: 0.3em;
  }
  span:last-child {
    margin-left: 0.3em;
  }
`;
