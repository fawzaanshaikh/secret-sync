import { niceTicks } from '../lib/chartTicks.js';

const WEEKDAY_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Single-series magnitude-over-time: a plain accent-colored bar per day, no
// legend needed (the card title names the series). Bar heights are scaled
// against a rounded tick max (not the tallest bar), so the y-axis gives an
// actual quantity reference instead of the tallest bar always reading "100%
// full" with no way to tell what that means.
export function ActivityBarChart({ data }) {
  const max = Math.max(0, ...data.map((d) => d.count));
  const ticks = niceTicks(max);
  const scaleMax = ticks[ticks.length - 1] || 1;

  return (
    <div className="chart-plot">
      <div className="chart-axis">
        {ticks.map((t) => (
          <div key={t} className="chart-axis-tick" style={{ bottom: `${(t / scaleMax) * 100}%` }}>
            <span className="chart-axis-label">{t}</span>
            <span className="chart-axis-gridline" />
          </div>
        ))}
      </div>

      <div className="chart-bars">
        {data.map((d) => {
          const date = new Date(`${d.date}T00:00:00Z`);
          const label = `${FULL_DATE_FORMAT.format(date)}: ${d.count} change${d.count === 1 ? '' : 's'}`;
          return (
            <div key={d.date} className="chart-bar-col">
              <div className="chart-bar-track">
                <div
                  className="chart-bar"
                  style={{ height: `${(d.count / scaleMax) * 100}%` }}
                  tabIndex={0}
                  role="img"
                  aria-label={label}
                >
                  <span className="chart-tooltip">{d.count}</span>
                </div>
              </div>
              <span className="chart-bar-label">{WEEKDAY_FORMAT.format(date)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
