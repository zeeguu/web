import { useMemo, useState } from "react";
import { fn } from "storybook/test";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import { StyledButton } from "./allButtons.sc";
import { TopBarContainer } from "./Banners.sc";
import LanguageStreakBar from "./LanguageStreakBar";

const danish = { code: "da", language: "Danish", daily_streak: 6, practiced_today: false, ms_to_streak: 45_000 };
// No date: nothing is remembered between stories, so each can be replayed
const doneToday = { practiced_today: true, ms_to_streak: 0 };

function BarWithFakeApi({ streaks, showStreakCount = "true", onOpenModal }) {
  // The bar asks again every 5 seconds; the button changes what it hears next.
  const [server] = useState({ goalReached: false });
  const api = useMemo(
    () => ({
      logUserActivity: () => {},
      getAllLanguageStreaks: (callback) =>
        callback(streaks.map((lang, i) => (i === 0 && server.goalReached ? { ...lang, ...doneToday } : lang))),
    }),
    [streaks, server],
  );
  const user = useMemo(
    () => ({
      userDetails: { learned_language: "da" },
      userPreferences: { daily_goal_minutes: "5", show_streak_count: showStreakCount },
    }),
    [showStreakCount],
  );
  return (
    <APIContext.Provider value={api}>
      <UserContext.Provider value={user}>
        <ToastContainer position="top-center" hideProgressBar />
        <TopBarContainer>
          <LanguageStreakBar onOpenModal={onOpenModal} />
        </TopBarContainer>
        {!streaks[0].practiced_today && (
          <StyledButton $primary onClick={() => (server.goalReached = true)}>
            Reach the goal (within 5 seconds)
          </StyledButton>
        )}
      </UserContext.Provider>
    </APIContext.Provider>
  );
}

export default {
  title: "Streak/LanguageStreakBar",
  component: LanguageStreakBar,
  args: { onOpenModal: fn(), streaks: [danish] },
  render: (args) => <BarWithFakeApi {...args} />,
};

// Studying toward today's goal. The button plays the whole moment: the toast,
// then the medal is seared
export const InProgress = {};

// Done for the day
export const Done = { args: { streaks: [{ ...danish, ...doneToday }] } };

// The number of days turned off in Settings
export const CountHidden = { args: { streaks: [{ ...danish, ...doneToday }], showStreakCount: "false" } };

// Each language finished today has its medal
export const SeveralLanguages = {
  args: {
    streaks: [
      danish,
      { code: "de", language: "German", daily_streak: 124, ...doneToday },
      { code: "fr", language: "French", daily_streak: 31, ...doneToday },
      { code: "es", language: "Spanish", daily_streak: 12, practiced_today: false, ms_to_streak: null },
      { code: "it", language: "Italian", daily_streak: 3, practiced_today: false, ms_to_streak: null },
    ],
  },
};
