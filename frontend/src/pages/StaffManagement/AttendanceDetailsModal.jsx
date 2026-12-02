import { useResource } from '../../hooks/useResource.js';
import * as attendanceApi from '../../api/attendanceApi.js';
import ErrorState from '../../components/common/ErrorState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { ModalHeader, ModalShell } from '../../components/modals/ConfirmationModal.jsx';

const displayTime = (value) => value ? value.slice(0, 5) : '—';

export default function AttendanceDetailsModal({ row, onClose }) {
  const detail = useResource((signal) => attendanceApi.staffAttendance(row.staff.id, { date: row.date }, signal), [row.staff.id, row.date]);
  const timelineLabels = { check_in: 'Checked in', hour_permission: 'Permission started', returned: 'Returned', half_day_leave: 'Half day leave', check_out: 'Checked out' };
  return <ModalShell className="modal--staff-details" onClose={onClose}>
    <ModalHeader title="Attendance details" onClose={onClose}/>
    <p><strong>{row.staff.name}</strong> · {row.staff.code} · {row.date}</p>
    {detail.loading && !detail.data && <LoadingState message="Loading attendance details…"/>}
    {detail.error && <ErrorState message={detail.error} onRetry={detail.reload}/>}
    {detail.data && <>
      <p>Status: <strong>{detail.data.status}</strong></p>
      <dl className="staff-filters"><div><dt>Check in</dt><dd>{displayTime(detail.data.checkIn)}</dd></div><div><dt>Check out</dt><dd>{displayTime(detail.data.checkOut)}</dd></div></dl>
      <h3>Daily timeline</h3>
      {detail.data.timeline?.length ? <ol>{detail.data.timeline.map((event, index) => <li key={`${event.type}-${index}`}>{timelineLabels[event.type] ?? event.type}: {displayTime(event.time)}{event.half ? ` (${event.half} half)` : ''}</li>)}</ol> : <p>No attendance events were recorded for this day.</p>}
      {detail.data.leave && <p>Leave reason: {detail.data.leave.reason || '—'}</p>}
    </>}
  </ModalShell>;
}
