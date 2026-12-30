import styled from "styled-components";
import { orange500 } from "../components/colors";
import { RaisedCard } from "../components/RaisedCard.sc";

// One badge a row on a phone, two on a desktop: narrower, the descriptions
// ran to four or five lines
export const BadgeContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 0.75rem;
`;

// The picture on the left; what it is for and the way to the next on the right
export const BadgeCard = styled(RaisedCard).attrs({ $small: true })`
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.9rem 1rem;
  cursor: pointer;
`;

export const BadgePicture = styled.div`
  flex: none;
  width: 6.5rem;
  height: 6.5rem;

  /* The smallest phones (320px): leaves room for a badge's longest word */
  @media (max-width: 350px) {
    width: 4.5rem;
    height: 4.5rem;
  }
`;

export const BadgeText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  /* Clear of the New tag in the corner */
  padding-top: ${({ $hasTag }) => ($hasTag ? "0.6rem" : 0)};
`;

export const IconContainer = styled.div`
  width: 150px;
  height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 0.5rem auto;

  @media (max-width: 768px) {
    width: 100px;
    height: 100px;
  }
`;

export const BadgeIcon = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;

  ${({ $achieved }) =>
    !$achieved &&
    `
    filter: grayscale(100%);
    opacity: 0.5;
  `}
`;

// What the badge counts, over its name
export const BadgeLabel = styled.div`
  margin-bottom: -0.25rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
`;

export const PopUpLabel = styled(BadgeLabel)`
  margin: 0;
  font-size: 1rem;
  text-align: center;
`;

// The badge's color ($color) once you have it; grey, as its picture, until then
export const BadgeTitle = styled.div`
  font-size: 1.3rem;
  font-weight: 800;
  line-height: 1.15;
  overflow-wrap: anywhere;

  @media (max-width: 350px) {
    font-size: 1.1rem;
  }

  color: ${({ $achieved, $color }) => ($achieved ? $color : "var(--text-muted)")};
`;

export const CardDescription = styled.div`
  font-size: 0.85rem;
  color: var(--text-secondary);
`;

// A square per level, then which level it is
export const CardLevels = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.4rem;
`;

export const LevelSquare = styled.div`
  flex: 0 1 1.25rem;
  height: 0.75rem;
  background-color: var(--badge-progress-bg);
  border-radius: 4px;
  overflow: hidden;
`;

// Paler while the level is still on its way
export const LevelSquareFill = styled.div`
  width: ${({ $percent }) => $percent}%;
  height: 100%;
  background-color: ${({ $color }) => $color};
  opacity: ${({ $isPartial }) => ($isPartial ? 0.55 : 1)};
`;

export const CardLevelCount = styled.div`
  margin-left: auto;
  padding-left: 0.2rem;
  white-space: nowrap;
  font-size: 0.8rem;
  color: var(--text-muted);
`;

export const LevelTitle = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  text-align: center;
  font-size: 0.9rem;
  font-weight: bold;
  margin: 3px 0;
  color: var(--text-primary);
`;

export const BadgeDescription = styled.div`
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-secondary);
`;

export const AchievedAtBox = styled.div`
  margin-top: 3px;
  align-self: center;
  display: inline-block;
  background-color: var(--achieved-bg);
  color: var(--text-secondary);
  padding: 0.3rem 0.6rem;
  border-radius: 12px;
  font-size: 0.85rem;

  @media (max-width: 768px) {
    padding: 0.2rem 0.4rem;
  }
`;

export const ProgressWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  margin-top: 6px;
  width: 100%;
  
  span {
    text-align: center;
    font-size: 0.7rem;
    font-weight: bold;
    color: var(--text-secondary);
  }
  
`;

export const ProgressBar = styled.div`
  width: 6rem;
  height: 0.6rem;
  background-color: var(--badge-progress-bg);
  border-radius: 6px;
  overflow: hidden;
`;

// As wide as its track and cut off at $percent, so that its color deepens
// towards the goal and is full only there: how strong it is says how close.
// A mask, not color-mix(): that needs iOS 16.2, and without it the bar would
// be empty; without the mask it is only in full color.
const DEEPENING = "linear-gradient(to right, rgb(0 0 0 / 40%), rgb(0 0 0))";

export const ProgressFill = styled.div`
  height: 100%;
  clip-path: inset(0 ${({ $percent }) => 100 - $percent}% 0 0);
  background-color: ${({ $isCurrent, $color }) => ($isCurrent ? $color : "var(--text-primary)")};
  -webkit-mask-image: ${({ $isCurrent }) => ($isCurrent ? DEEPENING : "none")};
  mask-image: ${({ $isCurrent }) => ($isCurrent ? DEEPENING : "none")};
`;

export const ProgressText = styled.div`
  margin-top: 6px;
  font-size: 0.85rem;
  text-align: right;
  color: var(--text-muted);

  @media (max-width: 768px) {
    margin-top: 3px;
  }
`;

export const NewTag = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  z-index: 2;

  background: ${orange500};
  color: var(--card-bg);

  padding: 0.2em 0.6em;
  font-size: 0.7rem;
  font-weight: 700;

  /* the card's own corner, top right */
  border-radius: 0 12px 0 8px;
`;

export const LevelRow = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 32px;
  margin-bottom: 24px;
  min-width: 16em;

  background: var(--card-bg);
  box-shadow: 0 1px 3px var(--shadow-color);
  border-radius: 16px;
  border: 2px
    ${({ $achieved, $isCurrent }) => {
      if ($achieved) return "";
      if ($isCurrent) return "";
      return "dashed var(--text-muted)";
    }};

  opacity: ${({ $achieved, $isCurrent }) => ($achieved || $isCurrent ? 1 : 0.4)};
`;
