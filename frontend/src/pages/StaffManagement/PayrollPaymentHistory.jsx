import EmptyState from '../../components/common/EmptyState.jsx';

const money = (n) => `LKR ${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PayrollPaymentHistory({ records = [] }) {
  if (!records.length) return <EmptyState message="No payroll history found"/>;
  return <div className="gtable staff-table" style={{ '--cols': '1fr 1fr 1fr 1fr' }}><div className="gtable__inner">
    <div className="gtable__row gtable__head"><span>Pay date</span><span>Basic</span><span>Net pay</span><span>Status</span></div>
    {records.map((row) => <div className="gtable__row" key={row.id}><span>{row.payDate}</span><span>{money(row.basicSalary)}</span><span>{money(row.netPay)}</span><span>{row.status}</span></div>)}
  </div></div>;
}
