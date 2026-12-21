import { useContext, useEffect, useState } from "react";
import { APIContext } from "../../contexts/APIContext";
import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import { LOOKS } from "./DailyActivityCalendar.sc";
import { dailyTotals, firstWeekStart, streakNote, weeklyTotals, withGoalDays } from "./weeklyActivity";

// The day calendar and weekly chart at the top of History, with its own data: it covers the
// last weeks whatever period the list under it shows.
export default function ActivityOverview() {
  const api = useContext(APIContext);
  const [activity, setActivity] = useState(null);
  const [goalDays, setGoalDays] = useState(null);

  useEffect(() => {
    const now = new Date();
    const from = firstWeekStart(now).toISOString();
    api.getActivityTime(
      from,
      now.toISOString(),
      (sessions) => setActivity({ sessions: sessions || [], now }),
      () => setActivity(null), // the list under it still works; no chart is fine
    );
    // without them the calendar has no rings, which is fine too
    api.getGoalDays(from, now.toISOString(), setGoalDays, () => setGoalDays(null));
  }, [api]);

  if (!activity) return null;
  const { sessions, now } = activity;
  return (
    <WeeklyActivityChart weeks={weeklyTotals(sessions, now)}>
      <DailyActivityCalendar
        weeks={withGoalDays(dailyTotals(sessions, now), goalDays)}
        today={now}
        look={LOOKS.FADED}
        streak={streakNote(goalDays)}
      />
    </WeeklyActivityChart>
  );
}
