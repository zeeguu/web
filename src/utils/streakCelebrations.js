// What has been celebrated of each language's daily goal, and for which day,
// remembered on this device: the toast (ANNOUNCED) and the medal (SEARED).
// The day is the server's (last_practiced_date, today's once today counts), so
// a phone whose clock or time zone differs does not celebrate twice.
export const ANNOUNCED = "announced";
export const SEARED = "seared";

const STORAGE_KEY = "streakCelebrations";

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function hasCelebrated(what, lang) {
  const day = load()[lang.code]?.[what];
  return Boolean(day) && day === lang.last_practiced_date;
}

export function noteCelebrated(what, lang) {
  if (!lang?.last_practiced_date) return;
  const all = load();
  all[lang.code] = { ...all[lang.code], [what]: lang.last_practiced_date };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: at worst it is celebrated again.
  }
}
