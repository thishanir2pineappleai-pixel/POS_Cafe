const SERIES = [
  { key: 'totalDeductions', label: 'Total Deductions', color: '#e58b35' },
  { key: 'totalSalary', label: 'Total Salary', color: '#298f72' },
  { key: 'totalNetPay', label: 'Total Net Pay', color: '#6656ad' },
];
const money = (amount) => `LKR ${Number(amount ?? 0).toLocaleString()}`;

export default function PayrollOverviewChart({ points = [] }) {
  const width = 640; const height = 250; const left = 64; const right = 18; const top = 20; const bottom = 42;
  const values = points.flatMap((point) => SERIES.map((series) => Number(point[series.key] ?? 0)));
  const max = Math.max(...values, 1);
  const innerWidth = width - left - right; const innerHeight = height - top - bottom;
  const x = (index) => left + (points.length < 2 ? innerWidth / 2 : index * innerWidth / (points.length - 1));
  const y = (value) => top + innerHeight - Number(value ?? 0) * innerHeight / max;
  const ticks = [0, max / 2, max];
  return <section className="panel payroll-overview" aria-labelledby="payroll-overview-title">
    <h2 id="payroll-overview-title">Payroll Overview</h2>
    <div className="payroll-chart-legend">{SERIES.map((series) => <span key={series.key}><i style={{ backgroundColor: series.color }}/> {series.label}</span>)}</div>
    {points.length === 0 ? <p>No payroll overview data for these months.</p> : <div className="payroll-chart-scroll">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Payroll deductions, salary and net pay over the last months">
        {ticks.map((tick, index) => <g key={index}><line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="#e6e9e7"/><text x={left - 8} y={y(tick) + 4} textAnchor="end">{money(tick)}</text></g>)}
        {SERIES.map((series) => <g key={series.key}><polyline fill="none" stroke={series.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={points.map((point, index) => `${x(index)},${y(point[series.key])}`).join(' ')}/>{points.map((point, index) => <circle key={point.month} cx={x(index)} cy={y(point[series.key])} r="4" fill={series.color}><title>{`${series.label}: ${money(point[series.key])}`}</title></circle>)}</g>)}
        {points.map((point, index) => <text key={point.month} x={x(index)} y={height - 12} textAnchor="middle">{new Date(`${point.month}-01T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}</text>)}
      </svg>
    </div>}
  </section>;
}
