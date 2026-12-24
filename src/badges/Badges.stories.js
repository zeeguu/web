import { userEvent, within } from "storybook/test";
import { APIContext } from "../contexts/APIContext";
import Badges from "./Badges";

const level = (name, description, icon, threshold, achieved, isShown = true) => ({
  name,
  icon_name: `${icon}.svg`,
  threshold,
  achieved,
  is_shown: isShown,
  achieved_at: achieved ? "2026-12-01T10:00:00Z" : null,
  achieved_description: description,
  unachieved_description: description,
});

const BADGES = [
  // Newly earned
  {
    name: "Articles",
    current_value: 31,
    badges: [
      level("Page Turner", "25 articles. You're not browsing you're reading.", "read-articles", 25, true, false),
      level("Bookworm", "Read 100 articles", "read-articles", 100, false),
    ],
  },
  {
    name: "Learned words",
    current_value: 44,
    badges: [
      level(
        "Translation Enthusiast",
        "10 words mastered. Your brain just got a little more multilingual.",
        "learned-words",
        10,
        true,
      ),
      level("Word Collector", "Master 50 words", "learned-words", 50, false),
    ],
  },
  // Every level earned
  {
    name: "Audio lessons",
    current_value: 170,
    badges: [
      level("Fluent Listener", "150 lessons deep. You hear meaning where others hear noise.", "completed-audio-lessons", 150, true),
    ],
  },
  // None yet
  {
    name: "Streak",
    current_value: 2,
    badges: [level("Week Warrior", "Practice 7 days in a row", "streak-days", 7, false)],
  },
];

export default {
  title: "Profile/Badges",
  component: Badges,
  decorators: [
    (Story) => (
      <APIContext.Provider value={{ getMyBadges: (onSuccess) => onSuccess(BADGES), markAllBadgesSeen: () => {} }}>
        <Story />
      </APIContext.Provider>
    ),
  ],
};

export const Default = {};

// A badge tapped: all its levels
export const Levels = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByText("Page Turner"));
  },
};
