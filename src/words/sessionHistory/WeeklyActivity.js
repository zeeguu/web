import { useContext, useEffect, useState } from "react";
import { APIContext } from "../../contexts/APIContext";
import WeeklyActivityChart from "./WeeklyActivityChart";
import { firstWeekStart, weeklyTotals } from "./weeklyActivity";

// The weekly chart at the top of History, with its own data: it covers the
// last weeks whatever period the list under it shows.
export default function WeeklyActivity() {
  const api = useContext(APIContext);
  const [weeks, setWeeks] = useState(null);

  useEffect(() => {
    const now = new Date();
    api.getActivityTime(
      firstWeekStart(now).toISOString(),
      now.toISOString(),
      (sessions) => setWeeks(weeklyTotals(sessions || [], now)),
      () => setWeeks(null), // the list under it still works; no chart is fine
    );
  }, [api]);

  return weeks ? <WeeklyActivityChart weeks={weeks} /> : null;
}
