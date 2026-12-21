import styled, { css } from "styled-components";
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

// The looks besides ink split the square by kind, in the bars' colours,
// and show the length of the day either by fading the whole square
// ("faded") or by its size within the cell ("sized").
export const LOOKS = { INK: "ink", FADED: "faded", SIZED: "sized" };
const FADED_OPACITY = { 0: 1, 1: 0.4, 2: 0.6, 3: 0.8, 4: 1 };
const DARK_FADED_FAINTEST = 0.55;
const SIZED_SIDE = { 0: "0%", 1: "45%", 2: "65%", 3: "85%", 4: "100%" };

function dayBackground({ $level, $look }) {
  if ($look === LOOKS.INK || $level === 0) return SHADE[$level];
  if ($look === LOOKS.SIZED) return SHADE[0]; // the cell; the day's square sits in it
  return "none";
}

export const Day = styled.span`
  position: relative;
  aspect-ratio: 1;
  border-radius: 3px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: ${dayBackground};
  visibility: ${({ $future }) => ($future ? "hidden" : "visible")};
  outline: ${({ $today }) => ($today ? "1.5px solid var(--text-secondary)" : "none")};
  outline-offset: 1px;

  /* The day's goal reached: a ring at full strength, whatever the fading of
     a short day, so the habit shows apart from the time spent. */
  ${({ $goal }) =>
    $goal &&
    css`
      &::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: 3px;
        box-shadow: inset 0 0 0 2px var(--text-primary);
      }
    `}
`;

// what is coloured in a day: all of it, or for "sized" a square as large as
// the day was long
export const Fill = styled.span`
  width: ${({ $level, $look }) => ($look === LOOKS.SIZED ? SIZED_SIDE[$level] : "100%")};
  height: ${({ $level, $look }) => ($look === LOOKS.SIZED ? SIZED_SIDE[$level] : "100%")};
  border-radius: 2px;
  overflow: hidden;
  display: flex;
  flex-direction: column-reverse;
  /* the fading is the fill's, not the day's, so a goal ring stays whole */
  opacity: ${({ $level, $look }) => ($look === LOOKS.FADED ? FADED_OPACITY[$level] : 1)};

  /* On the dark ground the faintest colours turn to mud; a little more of
     them keeps blue blue and green green */
  ${({ $level, $look }) =>
    $look === LOOKS.FADED &&
    $level === 1 &&
    css`
      :root[data-theme="dark"] & {
        opacity: ${DARK_FADED_FAINTEST};
      }
    `}
`;

// a kind's share of the day, stacked from the bottom as in the bars; never
// thinner than 2px, so a few minutes of listening still shows
export const Segment = styled.span`
  flex: ${({ $share }) => $share} 0 0;
  min-height: 2px;
  background: ${({ $kind }) => ACTIVITY_COLOR[$kind]};
`;

// Under a calendar split by kind, the colours are the bars' legend; what is
// left to say is what the fading means.
export const FadedNote = styled.p`
  margin: -0.6em 0 1.2em;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 0.3em 1em;
  font-size: 0.75rem;
  color: var(--text-muted);

  ${Day} {
    width: 0.75rem;
    margin-right: 0.3em;
  }
`;

export const NoteItem = styled.span`
  display: inline-flex;
  align-items: center;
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
