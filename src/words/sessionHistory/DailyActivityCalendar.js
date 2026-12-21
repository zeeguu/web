import * as c from "./DailyActivityCalendar.sc";
import { formatDurationShort } from "./sessionStats";
import { dayLevel, monthLabels } from "./weeklyActivity";
import { ACTIVITY_KINDS } from "../../components/ActivityLegend";

// Every other day gets its name, as on GitHub; a name on every row is clutter.
const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

function goalTitle(goal) {
  if (!goal) return "";
  return goal.minutes ? `, goal reached (${goal.minutes} min)` : ", goal reached";
}

function dayTitle(day) {
  const date = day.date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  if (!day.total) return `${date}: nothing${goalTitle(day.goal)}`;
  const parts = ACTIVITY_KINDS.filter(({ key }) => day[key] > 0).map(
    ({ key, label }) => `${label.toLowerCase()} ${formatDurationShort(day[key])}`,
  );
  return `${date}: ${formatDurationShort(day.total)} (${parts.join(", ")})${goalTitle(day.goal)}`;
}

// One square per day, a column per week, darker the more time that day: the
// habit at a glance. `weeks` as dailyTotals returns them, or withGoalDays: a
// day whose goal was reached gets a ring. `months`: the month names above the
// columns, for a calendar too long to read without. `streak`: the note on the
// longest streak (streakNote).
export default function DailyActivityCalendar({ weeks, today = new Date(), months = false, streak }) {
  const todayKey = today.toDateString();
  const anyGoal = weeks.some((week) => week.some((day) => day.goal));
  return (
    <>
      {months && (
        <c.Months $weeks={weeks.length} aria-hidden>
          {monthLabels(weeks).map(({ week, name }) => (
            <c.Month key={week} style={{ gridColumn: week + 2 }}>
              {name}
            </c.Month>
          ))}
        </c.Months>
      )}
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
            $goal={!!day.goal}
            title={day.future ? undefined : dayTitle(day)}
          />
        ))}
      </c.Calendar>
      <c.Note>
        {streak && <c.NoteItem>{streak}</c.NoteItem>}
        {anyGoal && (
          <c.NoteItem aria-hidden>
            <c.Day $level={3} $goal />
            goal reached
          </c.NoteItem>
        )}
        <c.NoteItem aria-hidden>
          less
          {[0, 1, 2, 3, 4].map((level) => (
            <c.Day key={level} $level={level} />
          ))}
          more
        </c.NoteItem>
      </c.Note>
    </>
  );
}
