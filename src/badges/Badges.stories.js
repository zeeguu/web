import { userEvent, within } from "storybook/test";
import { APIContext } from "../contexts/APIContext";
import Badges from "./Badges";

// An activity's five levels, [name, threshold, description once earned], with
// those up to currentValue earned
const category = (name, icon, currentValue, levels, newest = false) => ({
  name,
  current_value: currentValue,
  badges: levels.map(([levelName, threshold, earned], i) => {
    const achieved = currentValue >= threshold;
    const isLatest = achieved && !(currentValue >= levels[i + 1]?.[1]);
    return {
      name: levelName,
      icon_name: icon && `${icon}.svg`,
      threshold,
      achieved,
      is_shown: !(newest && isLatest),
      achieved_at: achieved ? "2026-12-01T10:00:00Z" : null,
      achieved_description: earned,
      unachieved_description: `${name}: ${threshold}`,
    };
  }),
});

const BADGES = [
  // Newly earned
  category(
    "Articles",
    "read-articles",
    31,
    [
      ["Rookie Reader", 5],
      ["Page Turner", 25, "25 articles. You're not browsing you're reading."],
      ["Story Seeker", 100],
      ["Reading Enthusiast", 500],
      ["Bookworm", 1000],
    ],
    true,
  ),
  // Nearly at the next
  category("Learned words", "learned-words", 44, [
    ["Word Curious", 1],
    ["Translation Enthusiast", 10, "10 words mastered. Your brain just got a little more multilingual."],
    ["Lexical Leader", 50],
    ["Word Wizard", 250],
    ["Polyglot Machine", 750],
  ]),
  // Every level earned
  category("Audio lessons", "completed-audio-lessons", 320, [
    ["Audio Novice", 1],
    ["Sound Seeker", 25],
    ["Accent Explorer", 50],
    ["Fluent Listener", 150],
    ["Audio Virtuoso", 300, "300 lessons. Every level earned."],
  ]),
  category("Translated words", "translated-words", 1310, [
    ["Word Explorer", 10],
    ["Vocabulary Builder", 100],
    ["Meaning Mapper", 500],
    ["Lexicon Navigator", 1000, "1000 words in. At this point, you're arguing with the dictionary."],
    ["Translation Master", 2500],
  ]),
  category("Exercises", "correct-exercises", 120, [
    ["Exercise Starter", 10, "10 exercises down. The warm-up is officially over."],
    ["Practice Builder", 250],
    ["Practice Grinder", 1000],
    ["Seasoned Solver", 5000],
    ["Exercise Master", 20000],
  ]),
  category("Friends", "friends", 6, [
    ["Newcomer", 1],
    ["Connector", 3],
    ["Socializer", 5, "5 friends learning alongside you. Safety in numbers."],
    ["Community Builder", 7],
    ["Leader", 10],
  ]),
  // No color of its own yet: gold
  category("New kind", null, 2, [
    ["Something New", 1, "A badge without a picture"],
    ["Newer", 4],
  ]),
  // None yet
  category("Streak", "streak-days", 2, [
    ["Consistent Starter", 7],
    ["Streak Builder", 30],
    ["Dedicated Learner", 90],
    ["Habitual Learner", 180],
    ["Streak Master", 365],
  ]),
];

// As the API sends a friend's: only the levels earned, how many there are, and
// no progress
const FRIEND_BADGES = BADGES.map(({ name, badges }) => ({
  name,
  badges: badges.filter((b) => b.achieved),
  level_count: badges.length,
})).filter(({ badges }) => badges.length > 0);

export default {
  title: "Profile/Badges",
  component: Badges,
  decorators: [
    (Story) => (
      <APIContext.Provider
        value={{
          getMyBadges: (onSuccess) => onSuccess(BADGES),
          getFriendBadges: (username, onSuccess) => onSuccess(FRIEND_BADGES),
          markAllBadgesSeen: () => {},
        }}
      >
        <Story />
      </APIContext.Provider>
    ),
  ],
};

export const Default = {};

export const OfAFriend = { args: { username: "friend" } };

// A badge tapped: all its levels
export const Levels = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByText("Page Turner"));
  },
};
