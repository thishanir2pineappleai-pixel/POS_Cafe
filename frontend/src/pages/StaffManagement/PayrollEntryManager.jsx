import { useState } from 'react';
import { attempt } from '../../api/errorHandler.js';
import { saveBlob } from '../../api/client.js';
import * as staffApi from '../../api/staffApi.js';
import AddButton from '../../components/buttons/AddButton.jsx';
import DeleteButton from '../../components/buttons/DeleteButton.jsx';
import Dropdown from '../../components/common/Dropdown.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import ConfirmationModal from '../../components/modals/ConfirmationModal.jsx';
import { useResource } from '../../hooks/useResource.js';
import PayrollEntryModal from './PayrollEntryModal.jsx';

const PAGE_SIZE = 10;
const money = (n) => `LKR ${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PayrollEntryManager({ api, title, kind }) {
  const [staffId, setStaffId] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [modal, setModal] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const params = { staffId: staffId || undefined, date: date || undefined, page, limit: PAGE_SIZE };
  const load = useResource((signal) => api.list(params, signal), [staffId, date, page, revision]);
  const staffLoad = useResource((signal) => staffApi.listStaff({ limit: 100 }, signal));
  const rows = load.data?.data ?? [];
  const refresh = () => setRevision((value) => value + 1);
  const openEdit = async (row) => {
    setMessage('');
    const result = await attempt(() => api.get(row.id));
    if (result.ok) setModal(result.data); else setMessage(result.error);
  };
  const save = async (body) => {
    setSaving(true); setMessage('');
    const result = await attempt(() => modal?.id ? api.update(modal.id, body) : api.create(body));
    setSaving(false);
    if (!result.ok) { setMessage(result.error); return; }
    setModal(undefined); refresh();
  };
  const remove = async () => {
    const target = deleting; setDeleting(null);
    const result = await attempt(() => api.remove(target.id));
    if (!result.ok) { setMessage(result.error); return; }
    refresh();
  };
  const exportRows = async (format) => {
    setNotice(''); setMessage('');
    const result = await attempt(() => api.export({ ...params, format }));
    if (!result.ok && result.status === 501 && format !== 'csv') setNotice('PDF and XLS export are not available yet. Please use CSV.');
    else if (!result.ok) setMessage(result.error);
    else saveBlob(result.data.blob, result.data.filename || `${kind}s.csv`);
  };

  return <section className="panel staff-panel" style={{ marginBlock: 12 }}>
    <div className="staff-panel__top"><h3>{title}s</h3>
      <Dropdown value={staffId} placeholder="All staff" options={[{ value: '', label: 'All staff' }, ...(staffLoad.data?.data ?? []).map((person) => ({ value: String(person.id), label: `${person.name} (${person.code})` }))]} onChange={(value) => { setStaffId(value); setPage(1); }}/>
      <label className="field"><span className="field-label">Filter by date</span><input className="input" type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }}/></label>
      <AddButton label={`Add ${title}`} onClick={() => { setMessage(''); setModal(null); }}/>
      <Dropdown triangle value="" placeholder="Export" options={[{ value: 'csv', label: 'CSV' }, { value: 'pdf', label: 'PDF' }, { value: 'xls', label: 'XLS' }]} onChange={exportRows}/>
    </div>
    {message && <ErrorState message={message}/>}{notice && <p role="status">{notice}</p>}
    {load.loading && !load.data && <LoadingState/>}{load.error && <ErrorState message={load.error} onRetry={load.reload}/>}
    {load.data && (rows.length ? <div className="gtable staff-table" style={{ '--cols': '1.2fr 1fr 1.5fr 1fr 1fr' }}><div className="gtable__inner">
      <div className="gtable__row gtable__head">{['Staff', 'Date', 'Reason', kind === 'reward' ? 'Amount' : 'Total / Monthly', 'Actions'].map((label) => <span key={label}>{label}</span>)}</div>
      {rows.map((row) => <div className="gtable__row" key={row.id}><span>{row.staff.name}<small>{row.staff.code}</small></span><span>{row.date}</span><span>{row.specificReason || row.reason}</span><span>{kind === 'reward' ? money(row.amount) : `${money(row.totalAmount)} / ${money(row.monthlyAmount)}`}</span><span><button type="button" className="btn btn-outline-green" onClick={() => openEdit(row)}>Edit</button> <DeleteButton label={`Delete ${title.toLowerCase()} for ${row.staff.name}`} onClick={() => setDeleting(row)}/></span></div>)}
    </div></div> : <EmptyState message={`No ${title.toLowerCase()}s found`}/>)}
    {load.data?.meta && <Pagination page={load.data.meta.page} pageSize={load.data.meta.limit} total={load.data.meta.total} onChange={setPage} label={title.toLowerCase()}/>}
    {modal !== undefined && <PayrollEntryModal kind={kind} title={title} entry={modal} staff={staffLoad.data?.data ?? []} saving={saving} problem={message} onClose={() => { if (!saving) { setModal(undefined); setMessage(''); } }} onSave={save}/>}
    {deleting && <ConfirmationModal message={`Delete this ${title.toLowerCase()} for ${deleting.staff.name}?`} confirmLabel="Delete" onCancel={() => setDeleting(null)} onConfirm={remove}/>}
  </section>;
}
