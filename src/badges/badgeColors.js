import { badgeSlug } from "./badgeLabel";

// Each badge has a color of its own, its elephant's: the title and the
// progress bar take it too (--badge-* in index.css). The badge is told by its
// picture, which all its levels share.
const COLORED_BADGES = [
  "read-articles",
  "translated-words",
  "correct-exercises",
  "learned-words",
  "completed-audio-lessons",
  "streak-days",
  "friends",
];

// A badge without a color yet is gold
const GOLD = { title: "var(--lesson-title-color)", bar: "var(--orange-400)" };

export function badgeColors(iconName) {
  const badge = badgeSlug(iconName);
  if (!COLORED_BADGES.includes(badge)) return GOLD;
  return { title: `var(--badge-${badge}-title)`, bar: `var(--badge-${badge}-bar)` };
}
