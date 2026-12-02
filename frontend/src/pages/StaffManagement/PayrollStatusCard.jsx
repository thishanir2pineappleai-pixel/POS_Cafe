const money = (amount) => `LKR ${Number(amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PayrollStatusCard({ label, value, changePercent, tone = 'blue' }) {
  const hasChange = changePercent !== null && changePercent !== undefined;
  const direction = Number(changePercent) > 0 ? 'up' : Number(changePercent) < 0 ? 'down' : 'same';
  return <article className={`staff-stat payroll-stat payroll-stat--${tone}`}>
    <div><div className="staff-stat__label">{label}</div><strong className="staff-stat__value">{money(value)}</strong>
      <small className="payroll-stat__change">{hasChange ? `${Math.abs(changePercent)}% ${direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→'} vs Last Month` : 'No previous month data'}</small>
    </div>
  </article>;
}
