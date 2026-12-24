import styled from "styled-components";

// A card raised off the page: in light white with a warm shadow, as the
// lesson on the Listen page. $small: one of many in a grid, where a full
// shadow around each would weigh too much.
export const RaisedCard = styled.div`
  background: var(--raised-card-bg);
  border-radius: 12px;
  box-shadow: ${({ $small }) => ($small ? "var(--raised-card-shadow-small)" : "var(--raised-card-shadow)")};
  padding: 1rem;
`;
