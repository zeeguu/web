import DailyActivityCalendar from "../words/sessionHistory/DailyActivityCalendar";
import useActivityCalendar from "../words/sessionHistory/useActivityCalendar";
import { dailyTotals, streakNote, withGoalDays } from "../words/sessionHistory/weeklyActivity";
import useScreenWidth from "../hooks/useScreenWidth";
import * as s from "./ProfileActivity.sc";

// A year of days on your own profile, half of it on a phone, where a year's
// squares would be too small to see.
const WEEKS_DESKTOP = 52;
const WEEKS_MOBILE = 26;

export default function ProfileActivity() {
  const { isMobile } = useScreenWidth();
  const weeks = isMobile ? WEEKS_MOBILE : WEEKS_DESKTOP;
  const activity = useActivityCalendar(weeks);
  if (!activity) return null;
  const { sessions, now, goalDays } = activity;
  if (!sessions.length && !goalDays?.max_streak) return null;
  return (
    <s.ActivityCard aria-label="Your activity">
      <DailyActivityCalendar
        weeks={withGoalDays(dailyTotals(sessions, now, weeks), goalDays)}
        today={now}
        months
        streak={streakNote(goalDays)}
      />
    </s.ActivityCard>
  );
}
