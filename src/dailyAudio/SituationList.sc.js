import styled from "styled-components";

// The situation list above A0 (SituationList.js): one row per situation, its
// name whole, the row the tap target.

export const SituationRows = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  border-top: 1px solid var(--border-light);
`;

export const SituationRow = styled.div`
  display: flex;
  align-items: flex-start;
  border-bottom: 1px solid var(--border-light);
`;

export const PickButton = styled.button`
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.65rem 0.25rem;
  background: none;
  border: none;
  font-family: inherit;
  font-size: 0.9rem;
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;

  @media (hover: hover) {
    &:hover {
      background: var(--bg-secondary);
    }
  }
`;

// Keeps the labels aligned whether or not a row is checked
export const CheckSlot = styled.span`
  flex: none;
  width: 1.1rem;
  display: flex;
  padding-top: 0.05rem;
  color: var(--orange-text);

  svg {
    font-size: 1.1rem;
  }
`;

export const SituationName = styled.span`
  flex: 1;
  min-width: 0;
  line-height: 1.35;
  font-weight: ${({ $selected }) => ($selected ? 600 : 400)};
`;

export const LessonCount = styled.span`
  flex: none;
  padding-top: 0.15rem;
  font-size: 0.75rem;
  color: var(--text-secondary);
`;

export const RemoveButton = styled.button`
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;

  svg {
    font-size: 1.1rem;
  }

  @media (hover: hover) {
    &:hover {
      color: var(--text-primary);
    }
  }
`;

// "Removed · Undo", under the list after a row is removed
export const RemovedLine = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
`;
