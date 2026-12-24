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
      level("Story Seeker", "Read 100 articles", "read-articles", 100, false),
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
      level("Lexical Leader", "Master 50 words", "learned-words", 50, false),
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
  {
    name: "Translated words",
    current_value: 1310,
    badges: [
      level("Lexicon Navigator", "1000 words in. At this point, you're arguing with the dictionary.", "translated-words", 1000, true),
      level("Translation Master", "Translate 2500 words", "translated-words", 2500, false),
    ],
  },
  {
    name: "Exercises",
    current_value: 120,
    badges: [
      level("Exercise Starter", "10 exercises down. The warm-up is officially over.", "correct-exercises", 10, true),
      level("Practice Builder", "Solve 250 exercises correctly", "correct-exercises", 250, false),
    ],
  },
  {
    name: "Friends",
    current_value: 6,
    badges: [
      level("Socializer", "5 friends learning alongside you. Safety in numbers.", "friends", 5, true),
      level("Community Builder", "Add 7 friends", "friends", 7, false),
    ],
  },
  // No color of its own yet: gold
  {
    name: "New kind",
    current_value: 2,
    badges: [level("Something New", "A badge without a picture", "", 1, true), level("Newer", "Later", "", 4, false)].map(
      (each) => ({ ...each, icon_name: null }),
    ),
  },
  // None yet
  {
    name: "Streak",
    current_value: 2,
    badges: [level("Consistent Starter", "Maintain a streak for 7 days", "streak-days", 7, false)],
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
