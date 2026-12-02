import { useState } from 'react';
import * as payrollApi from '../../api/payrollApi.js';
import { attempt } from '../../api/errorHandler.js';
import { useResource } from '../../hooks/useResource.js';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import PayrollPaymentHistory from './PayrollPaymentHistory.jsx';
import EditPayrollModal from './EditPayrollModal.jsx';

const money = (n) => `LKR ${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PayrollDetails({ id, onClose }) {
  const [message, setMessage] = useState(''); const [revision, setRevision] = useState(0); const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false);
  const load = useResource((signal) => payrollApi.getPayroll(id, signal), [id, revision]);
  const row = load.data;
  const pay = async () => {
    const result = await attempt(() => payrollApi.payPayroll(id));
    setMessage(result.ok ? 'Payroll payment recorded.' : result.error); if (result.ok) setRevision((x) => x + 1);
  };
  const edit = async (body) => {
    setSaving(true); setMessage('');
    const result = await attempt(() => payrollApi.updatePayroll(id, body));
    setSaving(false);
    if (!result.ok) { setMessage(result.error); return; }
    setEditing(false); setRevision((x) => x + 1);
  };
  return <section className="panel" aria-labelledby="payroll-detail-title">
    <div className="staff-panel__top"><h2 id="payroll-detail-title">Payroll details</h2><button className="btn btn-outline" onClick={onClose}>Close</button></div>
    {load.loading && !row && <LoadingState message="Loading payroll details…"/>}
    {load.error && <ErrorState message={load.error} onRetry={load.reload}/>}
    {row && <>
      <h3>{row.staff.name} <small>({row.staff.code})</small></h3>
      <p>Pay date: {row.payDate} · Status: {row.status}</p>
      <div className="staff-stats">{Object.entries(row.financialSummary ?? {}).map(([label, value]) => <article className="staff-stat" key={label}><div><div className="staff-stat__label">{label.replace(/[A-Z]/g, (c) => ` ${c}`).trim()}</div><strong>{money(value)}</strong></div></article>)}</div>
      {message && <p role="status">{message}</p>}
      <div className="staff-filters"><button className="btn btn-outline-green" disabled={row.status === 'Paid'} onClick={() => setEditing(true)}>Edit payroll</button><button className="btn btn-green" disabled={row.status === 'Paid'} onClick={pay}>Mark paid</button></div>
      <h3>Rewards this month</h3><EntryRows rows={row.rewardEntries} amountKey="amount"/>
      <h3>Deductions this month</h3><EntryRows rows={row.deductionEntries} amountKey="monthlyAmount"/>
      <h3>Payment history</h3><PayrollPaymentHistory records={row.paymentHistory}/>
    </>}
    {editing && row && <EditPayrollModal record={row} saving={saving} problem={message} onClose={() => { if (!saving) { setEditing(false); setMessage(''); } }} onSave={edit}/>}
  </section>;
}

function EntryRows({ rows = [], amountKey }) {
  if (!rows.length) return <p>No entries recorded for this month.</p>;
  return <div className="gtable staff-table" style={{ '--cols': '1fr 1.5fr 1fr' }}><div className="gtable__inner"><div className="gtable__row gtable__head"><span>Date</span><span>Reason</span><span>Amount</span></div>{rows.map((row) => <div className="gtable__row" key={row.id}><span>{row.date}</span><span>{row.specificReason || row.reason}</span><span>{money(row[amountKey])}</span></div>)}</div></div>;
}
