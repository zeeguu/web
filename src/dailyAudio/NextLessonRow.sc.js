import styled from "styled-components";
import { zeeguuOrange } from "../components/colors";

// The whole row is the button: a big tap target on a phone. $done: the
// current lesson is finished, so what comes next is the thing to look at.
// $quiet: the same row, filled like the player but with no border, before the
// lesson is finished; it gets its orange border when it becomes $done, so it
// reads as one element waking up.
export const NextLessonButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: ${({ $done }) => ($done ? "1rem" : "0.75rem 1rem")};
  box-sizing: border-box;
  border: ${({ $done, $quiet, $inCard }) =>
    $inCard
      ? "none"
      : $done
        ? `2px solid ${zeeguuOrange}`
        : $quiet
          ? "1px solid transparent"
          : "1px solid var(--border-light)"};
  border-radius: ${({ $inCard }) => ($inCard ? "0" : "12px")};
  /* The player card's own fill (--card-bg) when it sits under the player, so
     the two read as one family; the finished card adds only the orange border.
     In a card, the card has both. */
  background: ${({ $quiet, $done, $inCard }) =>
    $inCard ? "transparent" : $quiet || $done ? "var(--card-bg)" : "var(--bg-secondary)"};
  color: var(--text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:active {
    transform: scale(0.99);
  }

  /* In a card, which clips anything past its edge */
  &:focus-visible {
    outline-offset: ${({ $inCard }) => ($inCard ? "-3px" : "0")};
  }
`;

export const NextLessonText = styled.span`
  display: flex;
  flex-direction: column;
  /* Room between the small label and the subject under it */
  gap: 4px;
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

// How the lessons are made, under the subject
export const NextLessonDetail = styled.span`
  font-size: 0.8rem;
  color: var(--text-secondary);
`;

// The row's end, on the quiet row and the card alike
export const ChangeLink = styled.span`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--orange-text);
`;

// inline: one sentence under a heading, on the screens without a lesson
export const InlineLine = styled.p`
  margin: 0 0 32px;
  max-width: 300px;
  color: var(--text-secondary);
`;

export const InlineSubject = styled.span`
  color: var(--text-primary);
  font-weight: 600;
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
