import { useLayoutEffect, useRef } from "react";
import * as c from "./DailyActivityCalendar.sc";
import { formatDurationShort } from "./sessionStats";
import { dayLevel, monthLabels } from "./weeklyActivity";
import { ACTIVITY_KINDS } from "../../components/ActivityLegend";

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
// longest streak (streakNote). `cell`: a CSS width for each week's column;
// then the squares keep that size and the calendar scrolls sideways, opened
// at today. `mark`: how a day that reached its goal shows (see MARKS).
export default function DailyActivityCalendar({
  weeks,
  today = new Date(),
  months = false,
  streak,
  cell,
  mark = c.MARKS.DOT,
}) {
  const todayKey = today.toDateString();
  const anyGoal = weeks.some((week) => week.some((day) => day.goal));
  const scroller = useRef(null);

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [weeks.length, cell]);

  const days = (
    <>
      {months && (
        <c.Months $weeks={weeks.length} $cell={cell} aria-hidden>
          {monthLabels(weeks).map(({ week, name }) => (
            <c.Month key={week} style={{ gridColumn: week + 1 }}>
              {name}
            </c.Month>
          ))}
        </c.Months>
      )}
      <c.Calendar $weeks={weeks.length} $cell={cell} role="img" aria-label="Time per day">
        {weeks.flat().map((day) => (
          <c.Day
            key={day.date.toISOString()}
            $level={dayLevel(day.total)}
            $future={day.future}
            $today={day.date.toDateString() === todayKey}
            $goal={!!day.goal}
            $goalUnknown={day.goalUnknown}
            $mark={mark}
            title={day.future ? undefined : dayTitle(day)}
          />
        ))}
      </c.Calendar>
    </>
  );

  return (
    <>
      {cell ? <c.Scroller ref={scroller}>{days}</c.Scroller> : days}
      <c.Note>
        {streak && <c.NoteItem>{streak}</c.NoteItem>}
        {anyGoal && mark === c.MARKS.COLOR && (
          <c.NoteItem aria-hidden>
            <c.Day $level={2} $mark={mark} />
            short of the goal
          </c.NoteItem>
        )}
        {anyGoal && mark !== c.MARKS.COLOR && (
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
