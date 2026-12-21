import * as c from "./DailyActivityCalendar.sc";
import { formatDurationShort } from "./sessionStats";
import { dayLevel } from "./weeklyActivity";

// Every other day gets its name, as on GitHub; a name on every row is clutter.
const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

function dayTitle(day) {
  const date = day.date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  return day.total ? `${date}: ${formatDurationShort(day.total)}` : `${date}: nothing`;
}

// One square per day, a column per week, darker the more time that day: the
// habit at a glance. `weeks` as dailyTotals returns them.
export default function DailyActivityCalendar({ weeks, today = new Date() }) {
  const todayKey = today.toDateString();
  return (
    <>
      <c.Calendar $weeks={weeks.length} role="img" aria-label="Time per day">
        {WEEKDAYS.map((name, i) => (
          <c.Weekday key={i} aria-hidden>
            {name}
          </c.Weekday>
        ))}
        {weeks.flat().map((day) => (
          <c.Day
            key={day.date.toISOString()}
            $level={dayLevel(day.total)}
            $future={day.future}
            $today={day.date.toDateString() === todayKey}
            title={day.future ? undefined : dayTitle(day)}
          />
        ))}
      </c.Calendar>
      <c.Scale aria-hidden>
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <c.Day key={level} $level={level} />
        ))}
        <span>More</span>
      </c.Scale>
    </>
  );
}
