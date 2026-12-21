import styled from "styled-components";
import { ACTIVITY_COLOR } from "../../components/ActivityLegend.sc";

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

// Ink, more of it the longer the day: dark on the light ground, light on the
// dark one. No activity colour, so on this page a colour only ever means a
// kind of activity (the bars under it); the calendar is about when.
const SHADE = {
  0: "var(--bg-tertiary)",
  1: "color-mix(in srgb, var(--text-primary) 22%, transparent)",
  2: "color-mix(in srgb, var(--text-primary) 42%, transparent)",
  3: "color-mix(in srgb, var(--text-primary) 64%, transparent)",
  4: "color-mix(in srgb, var(--text-primary) 88%, transparent)",
};

// Split by kind instead: the whole square fainter the shorter the day
const SPLIT_OPACITY = { 0: 1, 1: 0.4, 2: 0.6, 3: 0.8, 4: 1 };

export const Day = styled.span`
  aspect-ratio: 1;
  border-radius: 3px;
  overflow: hidden;
  display: flex;
  flex-direction: column-reverse;
  background: ${({ $level, $split }) => ($split && $level > 0 ? "none" : SHADE[$level])};
  opacity: ${({ $level, $split }) => ($split ? SPLIT_OPACITY[$level] : 1)};
  visibility: ${({ $future }) => ($future ? "hidden" : "visible")};
  outline: ${({ $today }) => ($today ? "1.5px solid var(--text-secondary)" : "none")};
  outline-offset: 1px;
`;

// a kind's share of the day, stacked from the bottom as in the bars; never
// thinner than 2px, so a few minutes of listening still shows
export const Segment = styled.span`
  flex: ${({ $share }) => $share} 0 0;
  min-height: 2px;
  background: ${({ $kind }) => ACTIVITY_COLOR[$kind]};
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
