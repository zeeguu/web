import { useState } from "react";
import { fn } from "storybook/test";
import { playStreakChime } from "../utils/chimes";
import { StyledButton } from "./allButtons.sc";
import { TopBarContainer } from "./Banners.sc";
import StreakMedal from "./StreakMedal";

const flagStyle = { width: "1.15rem", height: "1.15rem", borderRadius: "50%", objectFit: "cover" };
const flag = <img src="/static/flags-new/da.svg" alt="Danish" style={flagStyle} />;

export default {
  title: "Streak/StreakMedal",
  component: StreakMedal,
  args: { children: flag, onLanded: fn(), onSeared: fn() },
  // On the top bar's own background, where it lives
  decorators: [
    (Story) => (
      <TopBarContainer style={{ justifyContent: "flex-start", padding: "1.5rem" }}>
        <Story />
      </TopBarContainer>
    ),
  ],
};

// Nothing studied yet
export const NotStarted = { args: { percent: 0 } };

// Most of the way to today's goal
export const InProgress = { args: { percent: 78 } };

// Another language, not studied today: no ring, that one is the current language's
export const NoRing = {};

// Done for the day; it stays like this until tomorrow
export const Done = { args: { done: true } };

function ReplayableMedals({ onLanded, onSeared }) {
  const [phase, setPhase] = useState("studying");
  const replay = () => {
    setPhase("studying");
    setTimeout(() => setPhase("searing"), 700);
  };
  const medal = { percent: 96, searing: phase === "searing", done: phase === "done" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "3rem", padding: "2rem", flexWrap: "wrap" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
        <StreakMedal
        {...medal}
        onLanded={() => {
          playStreakChime();
          onLanded();
        }}
        onSeared={() => {
          setPhase("done");
          onSeared();
        }}
      >
        {flag}
      </StreakMedal>
      </div>
      <div style={{ zoom: 4, display: "flex", alignItems: "center", gap: "0.25rem" }}>
        <StreakMedal {...medal}>{flag}</StreakMedal>
      </div>
      <StyledButton $primary onClick={replay}>
        Reach the goal
      </StyledButton>
    </div>
  );
}

// The searing, with the chime: at its real size, and four times larger
export const GoalReached = { render: (args) => <ReplayableMedals {...args} /> };
