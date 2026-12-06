import { units } from "../lib/format";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (billIso) => MONTHS[Number(billIso.slice(5, 7)) - 1];

// Billed units for up to the last 12 bills, oldest on the left.
function UnitsChart({ bills }) {
  const shown = bills.slice(0, 12).reverse();
  if (shown.length < 2) return null;

  const values = shown.map((b) => Number(b.bill.netBilledUnits) || 0);
  const max = Math.max(...values, 1);
  const width = 320;
  const height = 140;
  const top = 18;
  const bottom = 20;
  const gap = 6;
  const barWidth = (width - gap * (shown.length - 1)) / shown.length;

  return (
    <section className="card">
      <h2>Units billed</h2>
      <svg
        className="chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Units billed per month: ${shown.map((b, i) => `${monthLabel(b.billIso)} ${values[i]}`).join(", ")}`}
      >
        {shown.map((b, i) => {
          const h = ((height - top - bottom) * values[i]) / max;
          const x = i * (barWidth + gap);
          const y = height - bottom - h;
          return (
            <g key={b.billIso}>
              <rect className="chart-bar" x={x} y={y} width={barWidth} height={h} rx="3" />
              {shown.length <= 8 && (
                <text className="chart-value" x={x + barWidth / 2} y={y - 4} textAnchor="middle">
                  {units(values[i])}
                </text>
              )}
              <text className="chart-label" x={x + barWidth / 2} y={height - 5} textAnchor="middle">
                {monthLabel(b.billIso)}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}

export default UnitsChart;
