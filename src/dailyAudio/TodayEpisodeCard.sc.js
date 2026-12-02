import styled from "styled-components";
import { Link } from "react-router-dom";
import { zeeguuOrange, zeeguuRed } from "../components/colors";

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

// Under the player: one card for how lessons are made, the daily lessons'
// subject on top and the general audio lesson preferences under it. Filled
// like the player; once the lesson is finished it gets the orange border, so
// what comes next stands out.
export const LessonSettingsCard = styled.div`
  max-width: 600px;
  margin: 0 auto;
  border-radius: 12px;
  overflow: hidden;
  background: var(--card-bg);
  border: 2px solid ${({ $done }) => ($done ? zeeguuOrange : "transparent")};
  text-align: left;
`;

// The general audio lesson preferences (daily on/off, time to answer,
// repetition): the card's second row.
export const AudioSettingsRow = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--border-light);
  /* As the subject in the row above (NextLessonSubject): links are 500 elsewhere */
  font-size: 0.95rem;
  font-weight: 400;
  color: var(--text-primary);
  text-decoration: none;

  /* The card's only row when there is no daily lessons row: no line above it */
  &:first-child {
    border-top: none;
  }

  /* Inside the card, which clips anything past its edge */
  &:focus-visible {
    outline-offset: -3px;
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

// On the screens without a lesson: the general audio lesson preferences, as a link.
export const AudioSettingsLink = styled(Link)`
  font-size: 0.9rem;
  color: var(--text-secondary);
  text-decoration: none;
`;
