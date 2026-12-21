import { useContext, useEffect, useState } from "react";
import { APIContext } from "../../contexts/APIContext";
import WeeklyActivityChart from "./WeeklyActivityChart";
import DailyActivityCalendar from "./DailyActivityCalendar";
import { LOOKS } from "./DailyActivityCalendar.sc";
import { dailyTotals, firstWeekStart, weeklyTotals } from "./weeklyActivity";

// The day calendar and weekly chart at the top of History, with its own data: it covers the
// last weeks whatever period the list under it shows.
export default function ActivityOverview() {
  const api = useContext(APIContext);
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    const now = new Date();
    api.getActivityTime(
      firstWeekStart(now).toISOString(),
      now.toISOString(),
      (sessions) => setActivity({ sessions: sessions || [], now }),
      () => setActivity(null), // the list under it still works; no chart is fine
    );
  }, [api]);

  if (!activity) return null;
  const { sessions, now } = activity;
  return (
    <WeeklyActivityChart weeks={weeklyTotals(sessions, now)}>
      <DailyActivityCalendar weeks={dailyTotals(sessions, now)} today={now} look={LOOKS.FADED} />
    </WeeklyActivityChart>
  );
}
