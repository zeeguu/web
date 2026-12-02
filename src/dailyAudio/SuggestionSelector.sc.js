import styled from "styled-components";
import { blue100, blue700, blue900, lightGrey } from "../components/colors";

// Left-aligned with the dialog's title, as every part of the dialog is
export const SuggestionWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.8rem;
  width: 100%;
`;

export const PillRow = styled.div`
  display: flex;
  gap: 0.4rem;
`;

export const SelectablePill = styled.button`
  padding: 0.4rem 1rem;
  border-radius: 2rem;
  border: 1.5px solid ${({ $selected }) => ($selected ? blue700 : lightGrey)};
  background: ${({ $selected }) => ($selected ? blue100 : "var(--bg-secondary)")};
  color: ${({ $selected }) => ($selected ? blue900 : "var(--text-primary)")};
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 150ms, background-color 150ms;

  &:active {
    transform: scale(0.96);
    transition: transform 80ms;
  }
`;

export const DescriptionText = styled.p`
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 0;
  margin-top: 0.3em;
  text-align: left;
`;

export const InputArea = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.5rem;
  width: 100%;
  visibility: ${({ $hidden }) => ($hidden ? "hidden" : "visible")};
`;



// A setting's name over its pills, as "Daily lessons" names the row on the
// Listen page's settings card (NextLessonLabel)
export const SettingLabel = styled.span`
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
`;

// What the chosen option means, under its pills
export const SettingHint = styled.span`
  font-size: 0.8rem;
  color: var(--text-secondary);
`;

// A setting: its label, its pills, and a hint
export const SettingGroup = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
`;
