import styled from "styled-components";
import { zeeguuOrange } from "../components/colors";

// The whole row is the button: a big tap target on a phone. $done: the
// current lesson is finished, so what comes next is the thing to look at.
export const NextLessonButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: ${({ $done }) => ($done ? "1rem" : "0.75rem 1rem")};
  box-sizing: border-box;
  border: ${({ $done }) => ($done ? `2px solid ${zeeguuOrange}` : "1px solid var(--border-light)")};
  border-radius: 12px;
  background: var(--bg-secondary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:active {
    transform: scale(0.99);
  }
`;

export const NextLessonText = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
`;

export const NextLessonLabel = styled.span`
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
`;

export const NextLessonSubject = styled.span`
  font-size: ${({ $done }) => ($done ? "1.05rem" : "0.95rem")};
  font-weight: ${({ $done }) => ($done ? 600 : 400)};
  color: var(--text-primary);
  /* Two lines before it is cut: one line cut a topic off at a few words. */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
`;

export const ChangeLink = styled.span`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--orange-text);
`;

// inline: one sentence under a heading, on the screens without a lesson
// $quiet: under a lesson not yet finished, where it is a side note: smaller,
// and centred in the full width rather than in a narrow column
export const InlineLine = styled.p`
  margin: ${({ $quiet }) => ($quiet ? "0 auto" : "0 0 32px")};
  max-width: ${({ $quiet }) => ($quiet ? "none" : "300px")};
  font-size: ${({ $quiet }) => ($quiet ? "0.9rem" : "inherit")};
  color: var(--text-secondary);
`;

export const InlineSubject = styled.span`
  color: var(--text-primary);
  font-weight: ${({ $quiet }) => ($quiet ? 500 : 600)};
`;

export const InlineChange = styled.button`
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--orange-text);
  cursor: pointer;
`;
