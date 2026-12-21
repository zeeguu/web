import * as w from "./WeeklyActivityChart.sc";
import { ACTIVITY_KINDS } from "../../components/ActivityLegend";
import { formatDurationShort } from "./sessionStats";
import { averageOfPastWeeks } from "./weeklyActivity";

// Every fourth week gets its date; the last one is "This week".
const LABEL_EVERY = 4;

function weekLabel(start) {
  return start.toLocaleDateString([], { day: "numeric", month: "short" });
}

// Time per week over the last weeks, split by kind of activity in the colours
// of the History bar under it. `weeks` as weeklyTotals returns them;
// `children` (the day calendar) goes between the figures and the bars. Or
// `children` is a function given the bars, to put them in the calendar's
// own scroller (its `below`), and `cell` the width of a week, its column of
// days: then they scroll together, a bar under its week.
export default function WeeklyActivityChart({ weeks, children, cell }) {
  const busiest = Math.max(...weeks.map((week) => week.total));
  if (busiest === 0) return null;

  const thisWeek = weeks[weeks.length - 1];
  const average = averageOfPastWeeks(weeks);
  const kinds = ACTIVITY_KINDS.filter(({ key }) => weeks.some((week) => week[key] > 0));

  // Under fixed weeks the calendar's month names say when, so no dates
  const barsAndDates = (
    <>
      <w.Bars $cell={cell}>
        {weeks.map((week) => (
          <w.Week
            $cell={cell}
            key={week.start.toISOString()}
            title={`Week of ${weekLabel(week.start)}: ${formatDurationShort(week.total)}`}
            style={{ height: `${(100 * week.total) / busiest}%` }}
          >
            {kinds.map(({ key }) =>
              week[key] > 0 ? (
                <w.Segment key={key} $kind={key} style={{ height: `${(100 * week[key]) / week.total}%` }} />
              ) : null,
            )}
          </w.Week>
        ))}
      </w.Bars>

      {!cell && (
        <w.Dates aria-hidden>
          {weeks.map((week, i) => {
            const isCurrent = i === weeks.length - 1;
            const labelled = !isCurrent && i % LABEL_EVERY === 0 && i < weeks.length - 2;
            return (
              <w.DateLabel key={week.start.toISOString()} $current={isCurrent}>
                {isCurrent ? "This week" : labelled ? weekLabel(week.start) : ""}
              </w.DateLabel>
            );
          })}
        </w.Dates>
      )}
    </>
  );

  return (
    <w.Chart aria-label={`Time per week, last ${weeks.length} weeks`}>
      <w.Headline>
        <w.Figure>
          <w.FigureLabel>This week</w.FigureLabel>
          <w.FigureValue>{formatDurationShort(thisWeek.total)}</w.FigureValue>
        </w.Figure>
        {average > 0 && (
          <w.Figure>
            <w.FigureLabel>Weekly average</w.FigureLabel>
            <w.FigureValue>{formatDurationShort(average)}</w.FigureValue>
          </w.Figure>
        )}
      </w.Headline>

      <w.Body $scrolls={!!cell}>
        {typeof children === "function" ? (
          children(barsAndDates)
        ) : (
          <>
            {children}
            {barsAndDates}
          </>
        )}

        <w.Legend kinds={kinds} />
      </w.Body>
    </w.Chart>
  );
}
