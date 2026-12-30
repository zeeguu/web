import styled, { css, keyframes } from "styled-components";
import { streakEmber, streakFireOrange, streakGlow, white } from "./colors";

// The searing, in order: the ring closes, the orange burns inward from it,
// and the finished medal lands, throwing sparks.
const CLOSE_MS = 350;
const BURN_MS = 400;
const LANDING_MS = 550;
export const LANDS_AT_MS = CLOSE_MS + BURN_MS;
export const SEARING_MS = LANDS_AT_MS + LANDING_MS;

// Half of the medal's 1.3rem: an inset shadow this deep fills the disc.
const RADIUS = "0.65rem";

// Two inset shadows: the orange, and a glowing edge running just ahead of it.
const burnInward = keyframes`
  from { box-shadow: inset 0 0 0 0 ${streakFireOrange}, inset 0 0 0 0 ${streakGlow}; }
  30% { box-shadow: inset 0 0 0 0.12rem ${streakFireOrange}, inset 0 0 0.15rem 0.25rem ${streakGlow}; }
  to { box-shadow: inset 0 0 0 ${RADIUS} ${streakFireOrange}, inset 0 0 0.15rem ${RADIUS} ${streakGlow}; }
`;

const coolDown = keyframes`
  from { box-shadow: 0 0 0.5rem 0.15rem ${streakGlow}, 0 0 0.9rem 0.2rem ${streakFireOrange}; }
  to { box-shadow: 0 0 0.5rem 0.15rem transparent, 0 0 0.9rem 0.2rem transparent; }
`;

const land = keyframes`
  0% { transform: scale(1); }
  30% { transform: scale(1.35); }
  60% { transform: scale(0.92); }
  100% { transform: scale(1); }
`;

const whiten = keyframes`
  to { color: ${white}; }
`;

const fly = keyframes`
  0% { opacity: 1; transform: rotate(var(--angle)) translateX(0.6rem) scale(1); }
  60% { opacity: 1; }
  100% { opacity: 0; transform: rotate(var(--angle)) translateX(var(--reach)) scale(0.3); }
`;

const searing = css`
  animation: ${land} ${LANDING_MS}ms ease-out ${LANDS_AT_MS}ms;

  &::before {
    background: none;
    animation:
      ${burnInward} ${BURN_MS}ms ease-in ${CLOSE_MS}ms both,
      ${coolDown} ${LANDING_MS}ms ease-out ${LANDS_AT_MS}ms forwards;
  }

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: ${streakFireOrange};
    /* Takes over from the inset shadow, which the glow then replaces. */
    visibility: hidden;
    animation: ${keyframes`to { visibility: visible; }`} 1ms linear ${LANDS_AT_MS}ms forwards;
  }

  svg.flame {
    animation: ${whiten} ${BURN_MS / 2}ms ease-in ${CLOSE_MS + BURN_MS / 2}ms forwards;
  }
`;

// Same size as a flag, whatever the state, so the bar never shifts.
export const Medal = styled.span`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.3rem;
  height: 1.3rem;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: ${({ $done }) => ($done ? streakFireOrange : "none")};
  }

  svg.flame {
    position: relative;
    z-index: 1;
    font-size: 0.9rem;
    color: ${({ $done }) => ($done ? white : "var(--text-faint)")};
  }

  ${({ $searing }) => $searing && searing}
`;

export const Spark = styled.span`
  position: absolute;
  top: calc(50% - 0.08rem);
  left: calc(50% - 0.15rem);
  width: 0.3rem;
  height: 0.16rem;
  border-radius: 0.1rem;
  background: ${({ $dark }) => ($dark ? streakEmber : streakFireOrange)};
  opacity: 0;
  pointer-events: none;
  animation: ${fly} 500ms ease-out ${LANDS_AT_MS}ms;
`;
