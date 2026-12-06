import { fn } from "storybook/test";
import { APIContext } from "../../../contexts/APIContext";
import { UserContext } from "../../../contexts/UserContext";
import Voices from "./Voices";

const api = { saveUserPreferences: (prefs, ok) => ok("OK") };

const withPreferences = (preferences) => (Story) => (
  <APIContext.Provider value={api}>
    <UserContext.Provider
      value={{
        userDetails: { learned_language: "da", da_cefr_level: 0 },
        userPreferences: { daily_goal_minutes: "10", ...preferences },
        setUserPreferences: fn(),
      }}
    >
      <Story />
    </UserContext.Provider>
  </APIContext.Provider>
);

export default {
  title: "Settings/Voices",
  component: Voices,
  parameters: { layout: "fullscreen" },
};

export const Chosen = { decorators: [withPreferences({ audio_lesson_character: "woman" })] };

// Not chosen yet (or the old "either")
export const NotChosen = { decorators: [withPreferences({})] };
