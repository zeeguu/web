import { useContext } from "react";
import { UserContext } from "../../contexts/UserContext";
import { validatedAvatarCharacterColor } from "../../profile/avatarOptions";
import EmptyState from "../../components/EmptyState";
import strings from "../../i18n/definitions";
import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import useActivityCalendar from "./useActivityCalendar";
import { dailyTotals, streakNote, weeklyTotals, withGoalDays } from "./weeklyActivity";

// The day calendar and weekly chart of the profile's Overview tab, with their
// own data. A year, in squares of a readable size: the calendar and the bars
// under it scroll sideways together, opened at this week. Without sessions in
// that year, a sentence instead; `children` comes after either.
const WEEKS = 52;
const CELL = "1.1rem";

export default function ActivityOverview({ children }) {
  const { userDetails } = useContext(UserContext);
  const activity = useActivityCalendar(WEEKS);

  return (
    <>
      {activityOrMessage()}
      {children}
    </>
  );

  function activityOrMessage() {
    if (!activity) return <EmptyState message={strings.loadingActivity} fillHeight={false} />;
    if (activity.failed) return <EmptyState message={strings.couldNotLoadActivity} fillHeight={false} />;

    const { sessions, now, goalDays } = activity;
    const streak = streakNote(goalDays);
    if (!sessions.length) {
      // A streak from before this year: not a newcomer, but someone returning
      return (
        <EmptyState message={streak ? strings.noActivityThisYear : strings.noActivityYet} fillHeight={false}>
          {streak && <p>{streak}</p>}
        </EmptyState>
      );
    }

    return (
      <WeeklyActivityChart weeks={weeklyTotals(sessions, now, WEEKS)} cell={CELL}>
        {(bars) => (
          <DailyActivityCalendar
            weeks={withGoalDays(dailyTotals(sessions, now, WEEKS), goalDays)}
            today={now}
            months
            cell={CELL}
            below={bars}
            streak={streak}
            color={validatedAvatarCharacterColor(userDetails?.user_avatar?.character_color)}
          />
        )}
      </WeeklyActivityChart>
    );
  }
}
