import strings from "../i18n/definitions";

// What a badge counts, in plain words, as its levels have playful names. Told
// by the picture, as the color is (badgeColors).
const LABELS = {
  "read-articles": "badgeArticlesRead",
  "translated-words": "badgeWordsTranslated",
  "correct-exercises": "badgePractice",
  "learned-words": "badgeWordsLearned",
  "completed-audio-lessons": "badgeAudioLessons",
  "streak-days": "badgeStreak",
  friends: "badgeFriends",
};

// A badge we have no label for yet: the category's name, as the API has it
export function badgeLabel(iconName, categoryName) {
  const key = LABELS[badgeSlug(iconName)];
  return key ? strings[key] : categoryName;
}

export function badgeSlug(iconName) {
  return iconName?.replace(/^\//, "").replace(/\.svg$/, "");
}
