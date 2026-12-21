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
