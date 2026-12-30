import styled, { css, keyframes } from "styled-components";
import { streakEmber, streakFireOrange, streakGlow } from "./colors";

// The searing, in order: the ring closes, turns white-hot, and the medal
// lands, throwing sparks and lighting the flame.
const CLOSE_MS = 250;
const HEAT_MS = 600;
const LANDING_MS = 900;
export const LANDS_AT_MS = CLOSE_MS + HEAT_MS;
export const SEARING_MS = LANDS_AT_MS + LANDING_MS;

const RING_WIDTH = "0.15rem";

// With Reduce Motion nothing moves, but the ring still glows and the flame
// still lights: the moment should not pass unseen.
const whenMotionIsFine = (styles) => css`
  @media (prefers-reduced-motion: no-preference) {
    ${styles}
  }
`;

const heatUp = keyframes`
  from { border-color: ${streakFireOrange}; box-shadow: 0 0 0 0 ${streakFireOrange}; }
  to { border-color: ${streakGlow}; box-shadow: 0 0 0.6rem 0.2rem ${streakFireOrange}; }
`;

const coolDown = keyframes`
  from { border-color: ${streakGlow}; box-shadow: 0 0 1.1rem 0.45rem ${streakFireOrange}; }
  to { border-color: ${streakFireOrange}; box-shadow: 0 0 1.1rem 0.45rem transparent; }
`;

const land = keyframes`
  0% { transform: scale(1); }
  30% { transform: scale(1.45); }
  60% { transform: scale(0.93); }
  100% { transform: scale(1); }
`;

const light = keyframes`
  to { color: ${streakFireOrange}; }
`;

const ignite = keyframes`
  0% { color: ${streakGlow}; transform: scale(0.8); }
  35% { color: ${streakFireOrange}; transform: scale(1.7) rotate(-6deg); }
  65% { transform: scale(0.95) rotate(3deg); }
  100% { color: ${streakFireOrange}; transform: scale(1); }
`;

const fly = keyframes`
  0% { opacity: 1; transform: rotate(var(--angle)) translateX(0.75rem) scale(1); }
  60% { opacity: 1; }
  100% { opacity: 0; transform: rotate(var(--angle)) translateX(var(--reach)) scale(0.3); }
`;

// Around the flag. Same size whatever the state, so the bar never shifts.
export const Medal = styled.span`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.6rem;
  height: 1.6rem;

  ${({ $searing }) =>
    $searing &&
    css`
      z-index: 1;
      ${whenMotionIsFine(css`
        animation: ${land} ${LANDING_MS}ms ease-out ${LANDS_AT_MS}ms;
      `)}
    `}
`;

// The closed ring of a finished day.
export const ClosedRing = styled.span`
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  border-radius: 50%;
  border: ${RING_WIDTH} solid ${streakFireOrange};

  ${({ $searing }) =>
    $searing &&
    css`
      border-color: transparent;
      animation:
        ${heatUp} ${HEAT_MS}ms ease-in ${CLOSE_MS}ms forwards,
        ${coolDown} ${LANDING_MS}ms ease-out ${LANDS_AT_MS}ms forwards;
    `}
`;

export const Flame = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  font-size: 0.95rem;
  color: ${({ $lit }) => ($lit ? streakFireOrange : "var(--text-faint)")};

  ${({ $searing }) =>
    $searing &&
    css`
      animation: ${light} ${LANDING_MS / 2}ms ease-out ${LANDS_AT_MS}ms forwards;
      ${whenMotionIsFine(css`
        animation: ${ignite} ${LANDING_MS}ms ease-out ${LANDS_AT_MS}ms forwards;
      `)}
    `}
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
  ${whenMotionIsFine(css`
    animation: ${fly} ${LANDING_MS - 50}ms ease-out ${LANDS_AT_MS}ms;
  `)}
`;
