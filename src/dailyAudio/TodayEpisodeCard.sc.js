import styled from "styled-components";
import { zeeguuRed, zeeguuRedTransparent } from "../components/colors";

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

// Small freshness badge next to the date: shown until today's lesson is
// completed. Red so it pops against the orange-heavy screen and reads like a
// "new" notification badge, not just more brand color.
export const NewPill = styled.span`
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 999px;
  color: #fff;
  background: ${zeeguuRed};
  line-height: 1.4;

  /* $quiet: a tint with red text, in sentence case, so it does not outshout
     the Play button. Being compared with the solid one (stories). */
  ${({ $quiet }) =>
    $quiet &&
    `
    color: var(--tinted-red-text);
    background: ${zeeguuRedTransparent};
    font-weight: 700;
    font-size: 0.7rem;
    letter-spacing: 0.02em;
    text-transform: none;
  `}
`;

// Date and metadata container
export const DateLineWrapper = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
`;

// Date text styling
// Footer container: the Next lesson row
export const FooterWrapper = styled.div`
  margin-top: 24px;
  text-align: center;
`;

// Title wrapper for lesson title
export const LessonTitleWrapper = styled.div`
  margin-top: 8px;
  /* Room before the player, now that no topic chip sits between them */
  margin-bottom: 20px;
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
