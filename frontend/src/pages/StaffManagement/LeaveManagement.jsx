import { useState } from 'react';
import * as attendanceApi from '../../api/attendanceApi.js';
import * as staffApi from '../../api/staffApi.js';
import { saveBlob } from '../../api/client.js';
import { attempt } from '../../api/errorHandler.js';
import AddButton from '../../components/buttons/AddButton.jsx';
import DeleteButton from '../../components/buttons/DeleteButton.jsx';
import Dropdown from '../../components/common/Dropdown.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import ConfirmationModal from '../../components/modals/ConfirmationModal.jsx';
import SuccessModal from '../../components/modals/SuccessModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDebounced } from '../../hooks/useDebounced.js';
import { useResource } from '../../hooks/useResource.js';
import LeaveFormModal from './LeaveFormModal.jsx';

const PAGE_SIZE = 8;
const LABELS = { hour_permission: 'Hour permission', half_day: 'Half day leave', full_day: 'Full day leave' };
const dateText = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString() : '—';

export default function LeaveManagement({ onBack }) {
  const { user } = useAuth();
  const canDelete = user?.role === 'Owner';
  const [query, setQuery] = useState('');
  const search = useDebounced(query);
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const queryParams = { q: search, type: type || undefined, page, limit: PAGE_SIZE };
  const list = useResource((signal) => attendanceApi.listLeaves(queryParams, signal), [search, type, page, revision]);
  const summary = useResource((signal) => attendanceApi.leaveSummary({}, signal), [revision]);
  const staffLoad = useResource((signal) => staffApi.listStaff({ page: 1, limit: 100 }, signal));
  const rows = list.data?.data ?? [];
  const refresh = () => setRevision((value) => value + 1);

  const save = async (body) => {
    setSaving(true); setProblem('');
    const result = await attempt(() => editing?.id ? attendanceApi.updateLeave(editing.id, body) : attendanceApi.createLeave(body));
    setSaving(false);
    if (!result.ok) { setProblem(result.error); return; }
    setEditing(undefined); setProblem(''); refresh();
    setToast({ title: editing?.id ? 'Leave updated' : 'Leave added', message: `${editing?.id ? 'The leave record was updated' : 'The leave record was added'} successfully.` });
  };
  const openEdit = async (row) => {
    setProblem('');
    const result = await attempt(() => attendanceApi.getLeave(row.id));
    if (result.ok) setEditing(result.data); else setProblem(result.error);
  };
  const remove = async () => {
    const target = deleting; setDeleting(null);
    const result = await attempt(() => attendanceApi.deleteLeave(target.id));
    if (!result.ok) { setProblem(result.error); return; }
    refresh(); setToast({ title: 'Leave deleted', message: 'The leave record was deleted successfully.' });
  };
  const exportRows = async (format) => {
    setNotice(''); setProblem('');
    const result = await attempt(() => attendanceApi.exportLeaves({ q: search, type: type || undefined, format }));
    if (!result.ok && result.status === 501 && format !== 'csv') setNotice('PDF and XLS export are not available yet. Please use CSV.');
    else if (!result.ok) setProblem(result.error);
    else saveBlob(result.data.blob, result.data.filename || 'leaves.csv');
  };

  return <section className="panel staff-panel" aria-labelledby="leave-title">
    <div className="staff-panel__top">
      <button type="button" className="btn btn-outline" onClick={onBack}>Back to Attendance</button>
      <h2 id="leave-title">Leave management</h2>
      <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search staff"/>
      <Dropdown value={type} placeholder="All leave types" options={[{ value: '', label: 'All leave types' }, ...Object.entries(LABELS).map(([value, label]) => ({ value, label }))]} onChange={(value) => { setType(value); setPage(1); }}/>
      <AddButton label="Add Leave" onClick={() => { setProblem(''); setEditing(null); }}/>
      <Dropdown triangle value="" placeholder="Export" options={[{ value: 'csv', label: 'CSV' }, { value: 'pdf', label: 'PDF' }, { value: 'xls', label: 'XLS' }]} onChange={exportRows}/>
    </div>
    <div className="staff-stats">
      {[['Total Leave', summary.data?.totalLeave], ['Hour Permission', summary.data?.hourPermission], ['Half Day', summary.data?.halfDay], ['Full Day', summary.data?.fullDay]].map(([label, value]) => <article className="staff-stat" key={label}><div><div className="staff-stat__label">{label}</div><strong className="staff-stat__value">{value ?? '—'}</strong></div></article>)}
    </div>
    {problem && <ErrorState message={problem}/>}{notice && <p className="staff-notice" role="status">{notice}</p>}
    {summary.error && <ErrorState message={summary.error} onRetry={summary.reload}/>}
    {list.loading && !list.data && <LoadingState message="Loading leave records…"/>}
    {list.error && <ErrorState message={list.error} onRetry={list.reload}/>}
    {list.data && (rows.length ? <div className="gtable staff-table" style={{ '--cols': '1.2fr 1fr 1fr 1.1fr 1.5fr .9fr' }}><div className="gtable__inner">
      <div className="gtable__row gtable__head">{['Staff', 'Date', 'Leave type', 'Duration', 'Reason', 'Actions'].map((label) => <span key={label}>{label}</span>)}</div>
      {rows.map((row) => <div className="gtable__row" key={row.id}><span>{row.staff.name}<small>{row.staff.code}</small></span><span>{dateText(row.date)}</span><span>{LABELS[row.type] ?? row.typeLabel}</span><span>{row.type === 'hour_permission' ? `${row.startTime} – ${row.endTime}` : row.type === 'half_day' ? `${row.half} half` : 'Full day'}</span><span>{row.reason || '—'}</span><span><button type="button" className="btn btn-outline-green" onClick={() => openEdit(row)}>Edit</button> {canDelete && <DeleteButton label={`Delete leave for ${row.staff.name}`} onClick={() => setDeleting(row)}/>}</span></div>)}
    </div></div> : <EmptyState message="No leave records found."/>)}
    {list.data?.meta && <Pagination page={list.data.meta.page} pageSize={list.data.meta.limit} total={list.data.meta.total} onChange={setPage} label="leave records"/>}
    {editing !== undefined && <LeaveFormModal leave={editing} staff={staffLoad.data?.data ?? []} saving={saving} problem={problem} onClose={() => { if (!saving) { setEditing(undefined); setProblem(''); } }} onSave={save}/>}
    {deleting && <ConfirmationModal message={`Delete the leave record for ${deleting.staff.name}?`} confirmLabel="Delete" onCancel={() => setDeleting(null)} onConfirm={remove}/>}
    {toast && <SuccessModal title={toast.title} message={toast.message} onClose={() => setToast(null)}/>}
  </section>;
}
