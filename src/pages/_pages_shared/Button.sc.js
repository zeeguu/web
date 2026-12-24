import styled, { css, keyframes } from "styled-components";
import {
  blue600,
  blue700,
  blue800,
  zeeguuDarkOrange,
  zeeguuOrange,
  zeeguuRed,
  orange300,
  orange600,
  orange500,
  orange800,
} from "../../components/colors";

const gradientDance = keyframes`
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
`;

const pressedStyles = css`
  box-shadow: none;
  transform: translateY(0.2em);
  transition: all ease-in 0.08s;
`;

const loadingStyles = css`
  cursor: progress;
  background-image: linear-gradient(
    100deg,
    ${orange500} 30%,
    ${orange300} 50%,
    ${orange500} 70%
  );
  background-size: 200% 100%;
  animation: ${gradientDance} 1.4s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Button = styled.button`
  cursor: pointer;
  color: var(--orange-btn-text);
  border: none;
  margin: 0;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 0.25rem;
  font-size: 1.2rem;
  padding: 1rem 2.8rem;
  border-radius: 4em;
  font-weight: 600;
  background-color: ${orange500};
  box-shadow: 0px 0.2rem ${orange800};
  transition: all 300ms ease-in-out;
  overflow: hidden;
  white-space: nowrap;
  margin-bottom: 0.2em;

  &:hover {
    background-color: ${orange600};
  }

  &.small {
    padding: 0 2rem;
    font-size: 1rem;
    height: 2.75rem;
  }

  &.left-aligned {
    justify-content: flex-start;
    padding: 0 1.5rem 0 0.5rem;
    gap: 0.5rem;
  }

  &.warning {
    color: white;
    background-color: red;
    box-shadow: 0 0.2em ${zeeguuRed};
  }

  &.grey {
    color: var(--text-primary);
    font-weight: 700;
    background-color: transparent;
    border: solid 0.1rem var(--border-color);
    box-shadow: 0 0.1rem var(--border-color);

    &:hover {
      background-color: var(--hover-bg);
    }
  }

  &:active,
  &.pressed {
    ${pressedStyles}
  }

  // in-flight request: a lighter band sweeps across the button
  &.loading {
    ${loadingStyles}
  }

  ${({ $loading }) =>
    $loading &&
    css`
      ${pressedStyles}
      ${loadingStyles}
    `}

  //span the full width of a parent
  &.full-width-btn {
    padding: 1rem;
    width: 100%;

    @media (max-width: 768px) {
      width: 100%;
      padding: 1rem 0.5rem;
      text-overflow: ellipsis;
      overflow-y: hidden;
    }
  }

  &.small-square-btn {
    border-radius: 0.3rem;
    padding: 1rem;
    border: none;
  }

  &.small-border-btn {
    font-size: 1rem;
    padding: 0.4rem 1.4rem;
  }

  &.blue-btn {
    color: white;
    background-color: ${blue700};
    box-shadow: 0px 0.2rem ${blue800};
  }

  &.blue-outline-btn {
    color: ${blue600};
    background-color: white;
    border: solid ${blue600} 0.2em;
    box-shadow: 0px 0.2em ${blue700};
  }

  &.white-btn {
    color: ${zeeguuOrange};
    background-color: white;
    border: solid ${zeeguuOrange} 0.2em;
    box-shadow: 0px 0.2em ${zeeguuDarkOrange};
  }
`;

export default Button;
