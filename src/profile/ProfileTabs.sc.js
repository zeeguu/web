import styled from "styled-components";
import { TopTabsWrapper } from "../components/TopTabs.sc";

export const ProfileTabRow = styled.div`
  border-bottom: 1px solid var(--border-light);
  margin-bottom: 1rem;

  ${TopTabsWrapper} {
    padding-top: 0;
    padding-bottom: 0;
  }

  /* the active tab's line lies on the row's own */
  .headmenuTab {
    margin-bottom: -1px;
  }

  /* four tabs across a phone */
  @media (max-width: 576px) {
    .all__tabs {
      margin-top: 0;
      padding: 0;
      gap: 1.25em;
    }
  }
`;
