import styled from "styled-components";
import { Link } from "react-router-dom";

// to the sessions on My Activity; quiet, as the note above it
export const SeeMore = styled(Link)`
  display: block;
  margin-top: 0.6rem;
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
