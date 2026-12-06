import styled from "styled-components";
import { zeeguuOrange } from "../components/colors";

// Under the player: the lesson settings in a card filled like the player.
// $done: today's lesson is finished, so the card gets an orange border, the
// next lesson being now the thing to think about.
export const SettingsCard = styled.section`
  max-width: 600px;
  margin: 0 auto;
  border-radius: 12px;
  overflow: hidden;
  background: var(--card-bg);
  border: 2px solid ${({ $done }) => ($done ? zeeguuOrange : "transparent")};
  text-align: left;
`;

// One setting: its name, what it is now, a chevron. The whole row is the
// button, opening that setting's dialog. The names share a column, so the
// values line up whatever their length.
export const SettingRow = styled.button`
  display: grid;
  grid-template-columns: 4.5rem 1fr auto;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  box-sizing: border-box;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  & + & {
    border-top: 1px solid var(--border-light);
  }

  &:focus-visible {
    outline-offset: -3px;
  }
`;

export const SettingName = styled.span`
  font-size: 0.85rem;
  color: var(--text-secondary);
`;

export const SettingValue = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 0.95rem;
`;

// Two lines before it is cut: a long topic
export const ValueText = styled.span`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
`;

// "Next lesson · tomorrow": what the rows under it are about. h3: under the
// lesson's title (h2).
export const NextLessonHeading = styled.h3`
  margin: 0;
  padding: 0.75rem 1rem 0.25rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--orange-text);
`;

export const Chevron = styled.span`
  display: inline-flex;
  color: var(--orange-text);
`;
