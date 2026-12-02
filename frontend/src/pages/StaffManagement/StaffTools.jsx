import { useState } from 'react';
import * as staffApi from '../../api/staffApi.js';
import * as attendanceApi from '../../api/attendanceApi.js';
import * as payrollApi from '../../api/payrollApi.js';
import { saveBlob } from '../../api/client.js';
import { attempt } from '../../api/errorHandler.js';
import { useResource } from '../../hooks/useResource.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import ManageRewards from './ManageRewards.jsx';
import ManageDeductions from './ManageDeductions.jsx';
import PayrollDetails from './PayrollDetails.jsx';
import AttendanceDetailsModal from './AttendanceDetailsModal.jsx';
import LeaveManagement from './LeaveManagement.jsx';
import Dropdown from '../../components/common/Dropdown.jsx';
import { useDebounced } from '../../hooks/useDebounced.js';
import PayrollOverviewChart from './PayrollOverviewChart.jsx';
import PayrollStatusCard from './PayrollStatusCard.jsx';
import EditPayrollModal from './EditPayrollModal.jsx';
import { validatePayrollRecord } from '../../validation/payrollValidation.js';
import { validateShift } from '../../validation/shiftValidation.js';
import ConfirmationModal from '../../components/modals/ConfirmationModal.jsx';

const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };
const monthNow = () => today().slice(0, 7);
const money = (n) => `LKR ${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const StaffSelect = ({ value, onChange, required = true }) => {
  const load = useResource((signal) => staffApi.listStaff({ limit: 100 }, signal));
  return <select className="input" required={required} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Select staff</option>{(load.data?.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}</select>;
};
function Shell({ title, children, error, retry, tools }) {
  return <section className="panel staff-panel"><div className="staff-panel__top"><h2>{title}</h2>{tools}</div>{error && <ErrorState message={error} onRetry={retry} />}{children}</section>;
}
function Rows({ loading, error, retry, rows, columns, empty = 'No records found' }) {
  if (loading && !rows?.length) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!rows?.length) return <EmptyState message={empty} />;
  return <div className="gtable staff-table" style={{ '--cols': `repeat(${columns.length}, minmax(110px, 1fr))` }}><div className="gtable__inner"><div className="gtable__row gtable__head">{columns.map((x) => <span key={x}>{x}</span>)}</div>{rows.map((row, i) => <div className="gtable__row" key={row.id ?? `${row.date}-${row.staff?.id ?? i}`}>{row.cells.map((cell, j) => <span key={j}>{cell}</span>)}</div>)}</div></div>;
}
export function AttendanceManagement() {
  const [date, setDate] = useState(today());
  const [query, setQuery] = useState('');
  const search = useDebounced(query);
  const [msg, setMsg] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState('attendance');
  const [details, setDetails] = useState(null);
  const [exportNotice, setExportNotice] = useState('');
  const load = useResource((signal) => attendanceApi.listAttendance({ date, q: search, page, limit: 10 }, signal), [date, search, page]);
  const summary = useResource((signal) => attendanceApi.attendanceSummary({ date }, signal), [date]);
  const rows = load.data?.data ?? [];
  const exportRows = async (format) => {
    setMsg(''); setExportNotice('');
    const result = await attempt(() => attendanceApi.exportAttendance({ date, q: search || undefined, format }));
    if (!result.ok && result.status === 501 && format !== 'csv') setExportNotice('PDF and XLS export are not available yet. Please use CSV.');
    else if (!result.ok) setMsg(result.error);
    else saveBlob(result.data.blob, result.data.filename || 'attendance.csv');
  };
  return <Shell title="Attendance" error={msg}>
    <div className="staff-tabs" role="tablist" aria-label="Attendance views">
      <button type="button" role="tab" aria-selected={view === 'attendance'} className={`staff-tab${view === 'attendance' ? ' is-active' : ''}`} onClick={() => setView('attendance')}>Attendance</button>
      <button type="button" role="tab" aria-selected={view === 'leave'} className={`staff-tab${view === 'leave' ? ' is-active' : ''}`} onClick={() => setView('leave')}>Leave management</button>
    </div>
    {view === 'leave' ? <LeaveManagement onBack={() => setView('attendance')}/> : <>
      <div className="staff-stats">{[['Total Staff', summary.data?.totalStaff], ['Present', summary.data?.present], ['Late', summary.data?.late], ['Absent', summary.data?.absent], ['Leave', summary.data?.leave]].map(([label, value]) => <article className="staff-stat" key={label}><div><div className="staff-stat__label">{label}</div><strong className="staff-stat__value">{value ?? '-'}</strong></div></article>)}</div>
      <div className="staff-filters"><label className="field"><span className="field-label">Date</span><input className="input" type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }}/></label><SearchInput value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search staff"/><Dropdown triangle value="" placeholder="Export" options={[{ value: 'csv', label: 'CSV' }, { value: 'pdf', label: 'PDF' }, { value: 'xls', label: 'XLS' }]} onChange={exportRows}/></div>
      {exportNotice && <p role="status">{exportNotice}</p>}
      <Rows loading={load.loading} error={load.error} retry={load.reload} rows={rows.map((row) => ({ id: `${row.staff.id}-${row.date}`, cells: [row.staff.name, row.staff.role?.name ?? '-', row.date, row.checkIn ?? '-', row.checkOut ?? '-', row.status, <button type="button" className="btn btn-outline-green" onClick={() => setDetails(row)}>Details</button>] }))} columns={['Staff', 'Role', 'Date', 'Check in', 'Check out', 'Status', 'Action']}/>
      {load.data && <Pagination page={load.data.meta.page} pageSize={load.data.meta.limit} total={load.data.meta.total} onChange={setPage} label="records"/>}
      {details && <AttendanceDetailsModal row={details} onClose={() => setDetails(null)}/>}
    </>}
  </Shell>;
}
export function ShiftManagement() {
  const { user } = useAuth(); const isOwner = user?.role === 'Owner';
  const [name, setName] = useState(''); const [startTime, setStart] = useState('06:00'); const [endTime, setEnd] = useState('14:00'); const [message, setMessage] = useState(''); const [reloadKey, setReloadKey] = useState(0); const [editing, setEditing] = useState(null); const [deleting, setDeleting] = useState(null);
  const shifts = useResource((signal) => staffApi.listShifts(signal), [reloadKey]); const roster = useResource((signal) => staffApi.listRoster({ limit: 50 }, signal), [reloadKey]);
  const refresh = () => setReloadKey((x) => x + 1);
  const create = async (e) => { e.preventDefault(); const body = { name: name.trim(), startTime, endTime }; const errors = validateShift(body); if (Object.keys(errors).length) { setMessage(Object.values(errors).join(' ')); return; } const r = await attempt(() => editing ? staffApi.updateShift(editing.id, body) : staffApi.createShift(body)); setMessage(r.ok ? (editing ? 'Shift updated.' : 'Shift created.') : r.error); if (r.ok) { setName(''); setStart('06:00'); setEnd('14:00'); setEditing(null); refresh(); } };
  const status = async (id, active) => { const r = await attempt(() => staffApi.setShiftStatus(id, active)); setMessage(r.ok ? 'Shift updated.' : r.error); if (r.ok) refresh(); };
  const edit = (shift) => { setEditing(shift); setName(shift.name); setStart(shift.startTime); setEnd(shift.endTime); setMessage(''); };
  const remove = async () => { const target = deleting; setDeleting(null); const r = await attempt(() => staffApi.deleteShift(target.id)); setMessage(r.ok ? 'Shift deleted.' : r.error); if (r.ok) refresh(); };
  return <Shell title="Shifts and weekly roster" error={message} retry={refresh}>
    <form className="staff-filters" onSubmit={create}><input className="input" required maxLength={50} placeholder="Shift name" value={name} onChange={(e) => setName(e.target.value)}/><input className="input" type="time" required value={startTime} onChange={(e) => setStart(e.target.value)}/><input className="input" type="time" required value={endTime} onChange={(e) => setEnd(e.target.value)}/><button className="btn btn-green">{editing ? 'Save shift' : 'Add shift'}</button>{editing && <button type="button" className="btn btn-outline" onClick={() => { setEditing(null); setName(''); setStart('06:00'); setEnd('14:00'); }}>Cancel</button>}</form>
    <Rows loading={shifts.loading} error={shifts.error} retry={shifts.reload} rows={(shifts.data ?? []).map((s) => ({ id: s.id, cells: [s.name, s.startTime, s.endTime, s.staffCount, s.active ? 'Active' : 'Inactive', <><button type="button" className="btn btn-outline-green" onClick={() => edit(s)}>Edit</button> <button type="button" className="btn btn-outline-green" onClick={() => status(s.id, !s.active)}>{s.active ? 'Turn off' : 'Turn on'}</button> {isOwner && <button type="button" className="btn btn-outline" onClick={() => setDeleting(s)}>Delete</button>}</>] }))} columns={['Shift', 'Start', 'End', 'Staff', 'Status', 'Action']}/>
    <h3>Weekly staff roster</h3><Rows loading={roster.loading} error={roster.error} retry={roster.reload} rows={(roster.data?.data ?? []).map((r) => ({ id: r.staff.id, cells: [r.staff.name, ...['mon','tue','wed','thu','fri','sat','sun'].map((day) => <RosterCell key={day} staff={r.staff} day={day} value={r.days[day]} shifts={shifts.data ?? []} done={refresh} fail={setMessage}/>)] }))} columns={['Staff', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}/>
    {deleting && <ConfirmationModal message={`Delete the ${deleting.name} shift?`} confirmLabel="Delete" onCancel={() => setDeleting(null)} onConfirm={remove}/>}
  </Shell>;
}
function RosterCell({ staff, day, value, shifts, done, fail }) {
  const [busy, setBusy] = useState(false);
  const save = async (next) => { setBusy(true); const r = await attempt(() => next === '' ? staffApi.clearRoster(staff.id, { day }) : staffApi.assignRoster(staff.id, next === 'off' ? { off: true, applyTo: 'day', day } : { shiftId: Number(next), applyTo: 'day', day })); setBusy(false); if (r.ok) done(); else fail(r.error); };
  const selected = value?.type === 'off' ? 'off' : value?.shiftId ? String(value.shiftId) : '';
  return <select aria-label={`${staff.name} ${day}`} className="input" disabled={busy} value={selected} onChange={(e) => save(e.target.value)}><option value="">-</option><option value="off">Off</option>{shifts.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>;
}

export function PayrollManagement() {
  const [month, setMonth] = useState(monthNow());
  const [q, setQ] = useState('');
  const search = useDebounced(q);
  const [staffId, setStaffId] = useState('');
  const [roleId, setRoleId] = useState('');
  const [status, setStatus] = useState('');
  const [payDate, setPayDate] = useState(today());
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [detailId, setDetailId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const rolesLoad = useResource((signal) => staffApi.listRoles(signal));
  const summary = useResource((signal) => payrollApi.payrollSummary({ month }, signal), [month, reloadKey]);
  const overview = useResource((signal) => payrollApi.payrollOverview({ month, months: 6 }, signal), [month, reloadKey]);
  const query = { month, q: search || undefined, staffId: staffId || undefined, roleId: roleId || undefined, status: status || undefined, page, limit: 10 };
  const load = useResource((signal) => payrollApi.listPayroll(query, signal), [month, search, staffId, roleId, status, page, reloadKey]);
  const refresh = () => setReloadKey((value) => value + 1);
  const create = async (event) => {
    event.preventDefault(); setMessage('');
    const body = { staffId: Number(staffId), payDate };
    const errors = validatePayrollRecord(body);
    if (Object.keys(errors).length) { setMessage(Object.values(errors).join(' ')); return; }
    const result = await attempt(() => payrollApi.createPayroll(body));
    setMessage(result.ok ? 'Payroll record created.' : result.error);
    if (result.ok) { setStaffId(''); refresh(); }
  };
  const pay = async (id) => {
    setMessage('');
    const result = await attempt(() => payrollApi.payPayroll(id));
    setMessage(result.ok ? 'Payment recorded.' : result.error);
    if (result.ok) refresh();
  };
  const saveEdit = async (body) => {
    setSaving(true); setMessage('');
    const result = await attempt(() => payrollApi.updatePayroll(editing.id, body));
    setSaving(false);
    if (!result.ok) { setMessage(result.error); return; }
    setEditing(null); refresh();
  };
  const exportCsv = async (format) => {
    setMessage(''); setNotice('');
    const result = await attempt(() => payrollApi.exportPayroll({ ...query, format }));
    if (!result.ok && result.status === 501 && format !== 'csv') setNotice('PDF and XLS export are not available yet. Please use CSV.');
    else if (!result.ok) setMessage(result.error);
    else saveBlob(result.data.blob, result.data.filename || 'payroll.csv');
  };
  const statuses = summary.data?.payrollStatus ?? {};
  const upcoming = summary.data?.upcomingPayroll;
  const meta = load.data?.meta;
  return <Shell title="Payroll" error={message} retry={refresh} tools={<Dropdown triangle value="" placeholder="Export" options={[{ value: 'csv', label: 'CSV' }, { value: 'pdf', label: 'PDF' }, { value: 'xls', label: 'XLS' }]} onChange={exportCsv}/> }>
    <div className="staff-filters"><label className="field"><span className="field-label">Pay month</span><input className="input" type="month" value={month} onChange={(event) => { setMonth(event.target.value); setPage(1); }}/></label></div>
    <div className="staff-stats">
      <PayrollStatusCard tone="blue" label="Total Salary" value={summary.data?.totalBasicSalary?.value} changePercent={summary.data?.totalBasicSalary?.changePercent}/>
      <PayrollStatusCard tone="green" label="Total Rewards" value={summary.data?.totalReward?.value} changePercent={summary.data?.totalReward?.changePercent}/>
      <PayrollStatusCard tone="orange" label="Total Deductions" value={summary.data?.totalDeductions?.value} changePercent={summary.data?.totalDeductions?.changePercent}/>
      <PayrollStatusCard tone="purple" label="Total Net Pay" value={summary.data?.totalNetCost?.value} changePercent={summary.data?.totalNetCost?.changePercent}/>
    </div>
    {summary.error && <ErrorState message={summary.error} onRetry={summary.reload}/>}
    {overview.error && <ErrorState message={overview.error} onRetry={overview.reload}/>}
    <PayrollOverviewChart points={overview.data?.points ?? []}/>
    <div className="staff-stats payroll-status-counts">
      {['overdue', 'pending', 'paid'].map((key) => <article className="staff-stat" key={key}><div><div className="staff-stat__label">{key[0].toUpperCase() + key.slice(1)}</div><strong className="staff-stat__value">{statuses[key] ?? 0}</strong></div></article>)}
      <article className="staff-stat"><div><div className="staff-stat__label">Upcoming payroll</div><strong className="staff-stat__value">{upcoming?.nextPayDate ?? '-'}</strong><small>{upcoming?.daysRemaining === null || upcoming?.daysRemaining === undefined ? 'No upcoming payroll' : `${upcoming.daysRemaining} days remaining`}</small></div></article>
    </div>
    <section className="panel staff-panel">
      <div className="staff-panel__top"><h2>Payroll records</h2><SearchInput value={q} onChange={(value) => { setQ(value); setPage(1); }} placeholder="Search staff"/>
        <Dropdown value={status} placeholder="All statuses" options={[{ value: '', label: 'All statuses' }, ...['Pending', 'Overdue', 'Paid'].map((value) => ({ value, label: value }))]} onChange={(value) => { setStatus(value); setPage(1); }}/>
        <Dropdown value={roleId} placeholder="All roles" options={[{ value: '', label: 'All roles' }, ...(rolesLoad.data ?? []).map((role) => ({ value: String(role.id), label: role.name }))]} onChange={(value) => { setRoleId(value); setPage(1); }}/>
      </div>
      <form className="staff-filters" onSubmit={create}><StaffSelect value={staffId} onChange={setStaffId}/><label className="field"><span className="field-label">Pay date</span><input className="input" type="date" required value={payDate} onChange={(event) => setPayDate(event.target.value)}/></label><button className="btn btn-green" disabled={!staffId}>Add payroll record</button></form>
      {notice && <p role="status">{notice}</p>}
      <Rows loading={load.loading} error={load.error} retry={load.reload} rows={(load.data?.data ?? []).map((row) => ({ id: row.id, cells: [row.staff?.name ?? row.name, row.payDate, money(row.basicSalary), money(row.rewards), money(row.deductions), money(row.netPay), row.status, <><button type="button" className="btn btn-outline-green" onClick={() => setDetailId(row.id)}>Details</button> <button type="button" className="btn btn-outline-green" disabled={row.status === 'Paid'} onClick={() => setEditing(row)}>Edit</button> <button type="button" className="btn btn-green" disabled={row.status === 'Paid'} onClick={() => pay(row.id)}>PAY</button></>] }))} columns={['Staff', 'Pay date', 'Basic salary', 'Rewards', 'Deductions', 'Net pay', 'Status', 'Actions']}/>
      {meta && <Pagination page={meta.page} pageSize={meta.limit} total={meta.total} onChange={setPage} label="payroll records"/>}
    </section>
    {detailId && <PayrollDetails id={detailId} onClose={() => setDetailId(null)}/>}
    <h3 id="payroll-entries">Staff List - Reward / Deduction</h3><ManageRewards/><ManageDeductions/>
    {editing && <EditPayrollModal record={editing} saving={saving} problem={message} onClose={() => { if (!saving) { setEditing(null); setMessage(''); } }} onSave={saveEdit}/>}
  </Shell>;
}
