// Made-up sessions for the activity stories: the same every time (a seeded
// generator), spread over the days of the last twelve weeks.

export const STORY_NOW = new Date(2026, 11, 17, 18); // a Thursday evening

const MIN = 60 * 1000;

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function session(session_type, day, minutes) {
  const start = new Date(day);
  start.setHours(19, 0, 0, 0);
  return { session_type, start_time: start.toISOString(), duration: Math.round(minutes * MIN) };
}

// `activeFromDaysAgo`: nothing before; `restDays`: days ago with nothing.
export function storySessions({ activeFromDaysAgo = 83, restDays = [], chance = 0.7, seed = 7 } = {}) {
  const random = seeded(seed);
  const sessions = [];
  for (let daysAgo = activeFromDaysAgo; daysAgo >= 0; daysAgo--) {
    const day = new Date(STORY_NOW);
    day.setDate(day.getDate() - daysAgo);
    const roll = random();
    if (restDays.includes(daysAgo) || roll > chance) continue;
    sessions.push(session("reading", day, 5 + 40 * random()));
    if (random() < 0.6) sessions.push(session("exercise", day, 3 + 15 * random()));
    if (random() < 0.5) sessions.push(session("browsing", day, 1 + 6 * random()));
    if (random() < 0.15) sessions.push(session("audio", day, 6));
  }
  return sessions;
}

// A learner with a habit, a week off in November, and nothing yet today.
export const REGULAR = storySessions({ restDays: [0, 25, 26, 27, 28, 29, 30, 31] });

// Started a little over two weeks ago.
export const NEW_LEARNER = storySessions({ activeFromDaysAgo: 16, chance: 0.8, seed: 3 });

// A year of it, with the November week off.
export const YEAR = storySessions({ activeFromDaysAgo: 364, restDays: [25, 26, 27, 28, 29, 30, 31], seed: 11 });

const MIN_GOAL = 15;

// Made-up /goal_days for `sessions`: each day with 15 minutes reached a
// 15-minute goal; the current and longest streak counted from them. With
// `knownFrom` (YYYY-MM-DD), as the API: only the days from then on are listed,
// and before only those of the two streaks.
export function storyGoalDays(sessions, now = STORY_NOW, knownFrom = null) {
  const minutes = new Map();
  sessions.forEach(({ start_time, duration }) => {
    const key = new Date(start_time).toLocaleDateString("sv-SE"); // YYYY-MM-DD, local
    minutes.set(key, (minutes.get(key) || 0) + duration / MIN);
  });
  const reached = [...minutes].filter(([, m]) => m >= MIN_GOAL).map(([key]) => key).sort();

  let run = 0;
  let longest = 0;
  let longestEnd = null;
  let previous = null;
  reached.forEach((key) => {
    const day = new Date(`${key}T12:00`);
    run = previous && (day - previous) / (24 * 60 * MIN) < 1.5 ? run + 1 : 1;
    if (run > longest) [longest, longestEnd] = [run, key];
    previous = day;
  });
  const sinceLast = previous ? Math.round((new Date(now).setHours(12, 0, 0, 0) - previous) / (24 * 60 * MIN)) : 99;
  const inStreak = (key, end, length) => {
    if (!end || !length) return false;
    const days = (new Date(`${end}T12:00`) - new Date(`${key}T12:00`)) / (24 * 60 * MIN);
    return days >= 0 && days < length;
  };
  const currentEnd = reached[reached.length - 1];
  const listed = knownFrom
    ? reached.filter(
        (key) => key >= knownFrom || inStreak(key, longestEnd, longest) || inStreak(key, currentEnd, run),
      )
    : reached;
  return {
    days: listed.map((date) => ({ date, goal_minutes: date >= (knownFrom || "") ? MIN_GOAL : null })),
    known_from: knownFrom,
    daily_streak: sinceLast <= 1 ? run : 0,
    max_streak: longest,
    max_streak_end: longestEnd,
  };
}
