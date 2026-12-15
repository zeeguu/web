import styled from "styled-components";
import { zeeguuRedTransparent } from "../components/colors";

// Config pill, styled like the Discover screen's "Topics: … ⚙" control but with
// theme tokens (not hardcoded white) so it renders as a pill in light AND dark.
export const ConfigPill = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  border: 1px solid var(--border-light);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 0.85rem;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    border-color 0.15s,
    color 0.15s;

  &:active {
    transform: scale(0.97);
  }
`;

// The "New" pill over the title, until the learner starts the lesson. A red
// tint with red text, in sentence case: it livens the page without
// outshouting the Play button, as a solid red one did (Dec 2026).
export const NewPill = styled.span`
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  padding: 2px 7px;
  border-radius: 999px;
  color: var(--tinted-red-text);
  background: ${zeeguuRedTransparent};
  line-height: 1.4;
`;

// The pill's line. There whether the pill shows or not ($hidden keeps its
// room): hiding it at the first Play otherwise moved the title and the
// player up under the learner's finger.
export const NewPillRow = styled.div`
  line-height: 1.4;
  visibility: ${({ $hidden }) => ($hidden ? "hidden" : "visible")};
`;

// Date text styling
// Footer container: the Next lesson row
export const FooterWrapper = styled.div`
  margin-top: 24px;
  text-align: center;
`;

// Title wrapper for lesson title
export const LessonTitleWrapper = styled.div`
  /* Close under the New pill, which belongs to it */
  margin-top: 6px;
  /* Room before the player, now that no topic chip sits between them */
  margin-bottom: 20px;

  h2 {
    margin-top: 0;
    /* On the player's card: a step down, a card heading, not the page's */
    ${({ $inCard }) => $inCard && "font-size: 1.3rem;"}
  }
`;

// A Vocabulary lesson's title: each word on its own line, its translation
// after it in parentheses, as in the title the API sends for it.
export const TitleWord = styled.span`
  display: block;
`;

export const TitleTranslation = styled.span`
  font-size: 0.62em;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
`;
