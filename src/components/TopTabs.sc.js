import styled from "styled-components";
import { darkGrey, orange500, zeeguuOrange } from "./colors";

const TopTabsWrapper = styled.div`
  position: sticky;
  /* Parks under the mobile TopBar, which is sticky above it and publishes its
     own height. Unset on desktop (no TopBar), where the fallback is 0. */
  top: var(--top-bar-height, 0px);
  /* Above the scrolling feed (incl. the topic-pill row) so content slides
     cleanly underneath instead of painting over the sticky bar. Below modals
     (1000+) and the bottom nav's overlays. */
  z-index: 10;
  background: var(--bg-primary);
  transition: transform 0.3s ease-in-out;
  padding-top: 0.5em;

  /* On mobile the row gets its air from .headmenuTab's 7ex line-height;
     desktop has no such line-height, so give the bar room explicitly. */
  @media (min-width: 769px) {
    padding-top: 1.5em;
    padding-bottom: 0.5em;
  }

  &.in-flow {
    position: static;
    transform: none;
  }

  &.header--hidden {
    /* Its own height *plus* the bar above it — translating only -100% would
       leave the row peeking out below a hidden TopBar whenever the TopBar is
       the taller of the two. */
    transform: translateY(calc(-100% - var(--top-bar-height, 0px)));
  }
`;

const TopTabs = styled.div`
  position: relative;

  .all__tabs {
    line-height: 1.4em;
    /* Row height lives here, NOT in the separator's padding — otherwise
       single-tab pages (no separator) render a visibly shorter bar. */
    min-height: 3em;
    width: fit-content;
    align-items: center;
    display: flex;
    justify-content: center;
    gap: 0.8em;
    padding: 0rem 1rem;
    border-radius: 1rem;
    margin: 0 auto;
    margin-top: 0.5em;
  }

  .all__tabs--compact {
    min-height: auto;
    padding: 0 0.75rem;
    gap: 1.25em;
    font-size: 0.9em;
  }

  .all__tabs--with-bg {
    background-color: var(--infobox-bg);
  }

  .headmenuTab {
    font-size: 1.2em;
    font-weight: 400;
    letter-spacing: 0;
    display: flex;
    align-items: center;
    color: var(--text-primary);
  }

  .headmenuTab.active {
    color: var(--text-primary);
    font-weight: 600;
  }

  /* Scoped to devices with a real hover capability. On iOS (and any
     touch-only device) :hover styles trigger sticky-hover: the first
     tap paints the hover color and *swallows* the click; a second tap
     is needed to actually navigate. Gating on (hover: hover) means
     these styles simply don't exist on touch devices. */
  @media (hover: hover) {
    .headmenuTab:hover,
    a:hover {
      color: ${zeeguuOrange};
    }
  }

  .row__bar {
    margin: 0px;
    /* Horizontal spacing only — vertical padding here would set the row
       height for multi-tab pages and desync them from single-tab ones. */
    padding: 0 1.5em;
  }

  .bar {
    width: 1em;
    height: 0px;
    border: 1px solid ${darkGrey};
    transform: rotate(-90deg);
  }

  /*******MEDIA QUERIES **********/
  @media screen and (max-width: 768px) {
    .headmenuTab {
      font-size: 1em;
      font-weight: 500;
      line-height: 7ex;
      color: var(--text-muted);
    }

    .headmenuTab.active {
      font-weight: 700;
      color: var(--text-primary);
    }
  }

  .is-active {
    font-weight: 600;
  }

  /* Icon-only tabs can't show "bolder when active" — make the active SVG
     orange so the user gets a visible "you're here" cue. */
  .headmenuTab.active svg {
    color: ${zeeguuOrange};
  }

  /* Home icon styling - black when inactive, orange fill when active */
  .headmenuTab.icon-inactive svg {
    color: gray;
  }

  .headmenuTab.icon-active svg {
    color: ${zeeguuOrange};
  }

  /* Declared last so it wins over the mobile rules above. The line sits on
     whatever border the page header draws under the row. */
  .all__tabs--underlined {
    gap: 1.75em;
  }

  .all__tabs--underlined .headmenuTab {
    line-height: 1.4em;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid transparent;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .all__tabs--underlined .headmenuTab.active {
    color: var(--text-primary);
    font-weight: 600;
    border-bottom-color: currentColor;
  }

  .tab-separator {
    color: #ccc;
    font-size: 1.2em;
    margin: 0 0.3em;
  }
`;

// Beside the label's top corner, taking no width: a row that fits without it
// fits with it.
const TabDot = styled.span`
  position: relative;
  align-self: flex-start;
  width: 0;

  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: 2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: ${orange500};
  }
`;

export { TopTabs, TopTabsWrapper, TabDot };
