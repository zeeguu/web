import { useContext } from "react";
import { UserContext } from "../../contexts/UserContext";
import { validatedAvatarCharacterColor } from "../../profile/avatarOptions";
import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import useActivityCalendar from "./useActivityCalendar";
import { WEEKS_SHOWN, dailyTotals, streakNote, weeklyTotals, withGoalDays } from "./weeklyActivity";

// The day calendar and weekly chart at the top of History, with its own data: it covers the
// last weeks whatever period the list under it shows.
export default function ActivityOverview() {
  const { userDetails } = useContext(UserContext);
  const activity = useActivityCalendar(WEEKS_SHOWN);
  if (!activity) return null;
  const { sessions, now, goalDays } = activity;
  return (
    <WeeklyActivityChart weeks={weeklyTotals(sessions, now)}>
      <DailyActivityCalendar
        weeks={withGoalDays(dailyTotals(sessions, now), goalDays)}
        today={now}
        streak={streakNote(goalDays)}
        color={validatedAvatarCharacterColor(userDetails?.user_avatar?.character_color)}
      />
    </WeeklyActivityChart>
  );
}
