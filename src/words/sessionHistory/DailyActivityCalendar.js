import * as c from "./DailyActivityCalendar.sc";
import { formatDurationShort } from "./sessionStats";
import { dayLevel } from "./weeklyActivity";
import { ACTIVITY_KINDS } from "../../components/ActivityLegend";

// Every other day gets its name, as on GitHub; a name on every row is clutter.
const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

// For the scale under a split calendar: a made-up day of each level
const SAMPLE_SPLIT = { total: 10, reading: 5, exercise: 3, browsing: 2, audio: 0 };

function dayTitle(day) {
  const date = day.date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  if (!day.total) return `${date}: nothing`;
  const parts = ACTIVITY_KINDS.filter(({ key }) => day[key] > 0).map(
    ({ key, label }) => `${label.toLowerCase()} ${formatDurationShort(day[key])}`,
  );
  return `${date}: ${formatDurationShort(day.total)} (${parts.join(", ")})`;
}

function Segments({ day }) {
  return ACTIVITY_KINDS.filter(({ key }) => day[key] > 0).map(({ key }) => (
    <c.Segment key={key} $kind={key} $share={day[key] / day.total} />
  ));
}

// One square per day, a column per week, darker the more time that day: the
// habit at a glance. `weeks` as dailyTotals returns them. `look`: one ink, or
// split by kind of activity in the bars' colours (see LOOKS).
export default function DailyActivityCalendar({ weeks, today = new Date(), look = c.LOOKS.INK }) {
  const split = look !== c.LOOKS.INK;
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
            $look={look}
            title={day.future ? undefined : dayTitle(day)}
          >
            {split && day.total > 0 && (
              <c.Fill $level={dayLevel(day.total)} $look={look}>
                <Segments day={day} />
              </c.Fill>
            )}
          </c.Day>
        ))}
      </c.Calendar>
      {look === c.LOOKS.FADED ? (
        <c.FadedNote>Fainter = shorter day</c.FadedNote>
      ) : (
        <c.Scale aria-hidden>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <c.Day key={level} $level={level} $look={look}>
              {split && level > 0 && (
                <c.Fill $level={level} $look={look}>
                  <Segments day={SAMPLE_SPLIT} />
                </c.Fill>
              )}
            </c.Day>
          ))}
          <span>More</span>
        </c.Scale>
      )}
    </>
  );
}
