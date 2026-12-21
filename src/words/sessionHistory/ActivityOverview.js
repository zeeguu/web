import { useContext } from "react";
import { UserContext } from "../../contexts/UserContext";
import { validatedAvatarCharacterColor } from "../../profile/avatarOptions";
import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import useActivityCalendar from "./useActivityCalendar";
import { dailyTotals, streakNote, weeklyTotals, withGoalDays } from "./weeklyActivity";

// The day calendar and weekly chart at the top of History, with its own data: it covers the
// last weeks whatever period the list under it shows. A year, in squares of a
// readable size: the calendar and the bars under it scroll sideways together,
// opened at this week.
const WEEKS = 52;
const CELL = "1.1rem";

export default function ActivityOverview() {
  const { userDetails } = useContext(UserContext);
  const activity = useActivityCalendar(WEEKS);
  if (!activity) return null;
  const { sessions, now, goalDays } = activity;
  return (
    <WeeklyActivityChart weeks={weeklyTotals(sessions, now, WEEKS)} cell={CELL}>
      {(bars) => (
        <DailyActivityCalendar
          weeks={withGoalDays(dailyTotals(sessions, now, WEEKS), goalDays)}
          today={now}
          months
          cell={CELL}
          below={bars}
          streak={streakNote(goalDays)}
          color={validatedAvatarCharacterColor(userDetails?.user_avatar?.character_color)}
        />
      )}
    </WeeklyActivityChart>
  );
}
