import styled from "styled-components";
import { Link } from "react-router-dom";

// a card as the tabs under it are (ProfileTabs' TabsSection)
export const ActivityCard = styled.section`
  background: var(--card-bg);
  border-radius: 8px;
  box-shadow: 0 1px 3px var(--shadow-color);
  padding: 1rem 1rem 0.8rem;
  margin-bottom: 1rem;
`;

export const ActivityHeading = styled.h2`
  margin: 0 0 0.6rem;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
`;

// to the whole of it on My Activity; quiet, as the note above it
export const SeeMore = styled(Link)`
  display: block;
  text-align: right;
  font-size: 0.8rem;
  color: var(--text-secondary);
  text-decoration: none;

  @media (hover: hover) {
    &:hover {
      color: var(--text-primary);
      text-decoration: underline;
    }
  }
`;
