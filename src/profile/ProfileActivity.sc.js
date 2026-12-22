import styled from "styled-components";
import { Link } from "react-router-dom";

// the line under the calendar: since when on the left, the way on at the right
export const Footer = styled.div`
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin-top: 0.6rem;
  font-size: 0.8rem;
`;

export const MemberSince = styled.span`
  color: var(--text-muted);
`;

// to the sessions on My Activity; quiet, as the note above it
export const HistoryLink = styled(Link)`
  margin-left: auto;
  color: var(--text-secondary);
  text-decoration: none;

  @media (hover: hover) {
    &:hover {
      color: var(--text-primary);
      text-decoration: underline;
    }
  }
`;
