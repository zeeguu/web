import styled from "styled-components";
import { zeeguuOrange, successGreen } from "../components/colors";

export const LessonWrapper = styled.div`
  padding: 20px;
`;

export const LessonTitle = styled.h2`
  color: ${zeeguuOrange};
  margin-bottom: ${({ $compact }) => ($compact ? "4px" : "10px")};
`;

export const LessonMetadata = styled.p`
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 10px;
`;

export const CompletionCheck = styled.span`
  color: ${successGreen};
  font-size: 20px;
`;

export const SubtleTextButton = styled.button`
  background-color: transparent;
  color: var(--text-faint);
  border: none;
  border-radius: 0;
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
`;

// Quiet links side by side in the page's last row (Previous days, Daily lessons)
export const BottomLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
`;

// The page's last row, centred: e.g. the audio lesson settings link
export const BottomRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 32px;
`;
