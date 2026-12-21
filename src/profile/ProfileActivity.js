import DailyActivityCalendar from "../words/sessionHistory/DailyActivityCalendar";
import useActivityCalendar from "../words/sessionHistory/useActivityCalendar";
import { dailyTotals, streakNote, withGoalDays } from "../words/sessionHistory/weeklyActivity";
import strings from "../i18n/definitions";
import * as s from "./ProfileActivity.sc";

// A year of days on your own profile, in squares as large as the page's
// text: the calendar scrolls sideways, opened at today, rather than shrink
// them to fit a year into a phone.
const WEEKS = 52;
const CELL = "1.1rem";

// `color`: the learner's own (their avatar's character colour) for the shades
export default function ProfileActivity({ color }) {
  const activity = useActivityCalendar(WEEKS);
  if (!activity) return null;
  const { sessions, now, goalDays } = activity;
  if (!sessions.length && !goalDays?.max_streak) return null;
  return (
    <s.ActivityCard>
      <s.ActivityHeading>{strings.activity}</s.ActivityHeading>
      <DailyActivityCalendar
        weeks={withGoalDays(dailyTotals(sessions, now, WEEKS), goalDays)}
        today={now}
        months
        cell={CELL}
        color={color}
        streak={streakNote(goalDays)}
      />
      <s.SeeMore to="/activity-history">{strings.seeMore} ›</s.SeeMore>
    </s.ActivityCard>
  );
}
