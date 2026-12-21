import styled from "styled-components";
import ActivityLegend from "../../components/ActivityLegend";
import { ACTIVITY_COLOR } from "../../components/ActivityLegend.sc";
import { COLUMN_GAP } from "./DailyActivityCalendar.sc";

export const Chart = styled.section`
  width: 100%;
  margin: 0.5em 0 2em;
  padding-bottom: 1.5em;
  border-bottom: 1px solid var(--border-color);
`;

// Twelve columns no wider than a day's square should be: on a wide screen
// the squares would grow to tiles. Weeks of a fixed width ($scrolls) take
// the whole width and scroll.
export const Body = styled.div`
  max-width: ${({ $scrolls }) => ($scrolls ? "none" : "26rem")};
`;

export const Headline = styled.div`
  display: flex;
  gap: 2em;
  margin-bottom: 1em;
`;

export const Figure = styled.div`
  display: flex;
  flex-direction: column;
`;

export const FigureLabel = styled.span`
  font-size: 0.85rem;
  color: var(--text-secondary);
`;

export const FigureValue = styled.span`
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
`;

export const Bars = styled.div`
  width: ${({ $cell }) => ($cell ? "max-content" : "auto")};
  height: 7rem;
  display: flex;
  align-items: flex-end;
  gap: ${COLUMN_GAP};
  border-bottom: 1px solid var(--border-color);
`;

// one week; the height is its share of the busiest week
export const Week = styled.div`
  flex: ${({ $cell }) => ($cell ? `0 0 ${$cell}` : "1")};
  display: flex;
  flex-direction: column-reverse;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
  min-height: 2px;
  background: var(--bg-tertiary);
`;

export const Segment = styled.div`
  background: ${({ $kind }) => ACTIVITY_COLOR[$kind]};
`;

export const Dates = styled.div`
  display: flex;
  gap: ${COLUMN_GAP};
  margin-top: 0.3em;
  font-size: 0.75rem;
  color: var(--text-muted);
`;

// under every week, so the labels line up with the bars; most stay empty
export const DateLabel = styled.span`
  flex: 1;
  white-space: nowrap;
  overflow: visible;
  font-weight: ${({ $current }) => ($current ? 700 : 400)};
  color: ${({ $current }) => ($current ? "var(--text-secondary)" : "inherit")};
  text-align: ${({ $current }) => ($current ? "right" : "left")};
  direction: ${({ $current }) => ($current ? "rtl" : "ltr")};
`;

export const Legend = styled(ActivityLegend)`
  margin-top: 0.8em;
`;
