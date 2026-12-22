import { useContext, useEffect, useState } from "react";
import { APIContext } from "../../contexts/APIContext";
import { firstWeekStart } from "./weeklyActivity";

// The last `weeks` weeks of activity in the learned language, for the day
// calendar: { sessions, now, goalDays }, null until the sessions are in, or
// { failed: true } if they could not be loaded. goalDays stays null if only they fail: then the
// calendar has no rings, which is fine.
export default function useActivityCalendar(weeks) {
  const api = useContext(APIContext);
  const [activity, setActivity] = useState(null);
  const [goalDays, setGoalDays] = useState(null);

  useEffect(() => {
    const now = new Date();
    const from = firstWeekStart(now, weeks).toISOString();
    api.getActivityTime(
      from,
      now.toISOString(),
      (sessions) => setActivity({ sessions: sessions || [], now }),
      () => setActivity({ failed: true }),
    );
    api.getGoalDays(from, now.toISOString(), setGoalDays, () => setGoalDays(null));
  }, [api, weeks]);

  return activity && { ...activity, goalDays };
}
