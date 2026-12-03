import styled, { css } from "styled-components";
import { Link } from "react-router-dom";

// Under the lesson type card on the Listen page: the settings set once and
// seldom changed (Schedule, Pace), each a quiet line with an icon, what it is
// now, and a chevron. A link where it opens a page, a button where it opens a
// dialog; they look the same.

const quiet = css`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--text-secondary);
  text-decoration: none;
  cursor: pointer;
`;

export const QuietLink = styled(Link)`
  ${quiet}
`;

export const QuietButton = styled.button`
  ${quiet}
`;

// The links stacked, centred under the card
export const QuietLinks = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
`;
