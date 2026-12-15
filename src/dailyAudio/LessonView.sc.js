import styled from "styled-components";
import { successGreen } from "../components/colors";

export const LessonWrapper = styled.div`
  padding: 20px;
  /* $roomy: the Listen page's lesson, lower under the top bar, where it
     sat cramped */
  ${({ $roomy }) => $roomy && "padding-top: 40px;"}
`;

export const LessonTitle = styled.h2`
  color: var(--lesson-title-color);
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
  color: var(--quiet-link-color);
  border: none;
  border-radius: 0;
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
`;

// The page's last row, centred: e.g. the audio lesson settings link
export const BottomRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 32px;
`;
