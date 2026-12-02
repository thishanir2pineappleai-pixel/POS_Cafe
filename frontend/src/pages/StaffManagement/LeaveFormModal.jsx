import { useEffect, useState } from 'react';
import { ModalHeader, ModalShell } from '../../components/modals/ConfirmationModal.jsx';
import { validateLeave } from '../../validation/attendanceValidation.js';

const empty = { staffId: '', date: '', type: 'full_day', half: 'first', startTime: '09:00', endTime: '10:00', reason: '' };

export default function LeaveFormModal({ leave, staff = [], saving, problem, onClose, onSave }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    setForm(leave ? { ...empty, ...leave, staffId: String(leave.staff.id) } : empty);
    setErrors({});
  }, [leave]);
  const set = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };
  const submit = (event) => {
    event.preventDefault();
    const next = validateLeave(form);
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({ staffId: Number(form.staffId), date: form.date, type: form.type, reason: form.reason.trim(), ...(form.type === 'half_day' ? { half: form.half } : {}), ...(form.type === 'hour_permission' ? { startTime: form.startTime, endTime: form.endTime } : {}) });
  };
  const field = (key, child) => <label className="field"><span className="field-label">{key === 'staffId' ? 'Staff member' : key === 'date' ? 'Leave date' : key === 'type' ? 'Leave type' : key === 'half' ? 'Half day' : key === 'startTime' ? 'Start time' : key === 'endTime' ? 'End time' : 'Reason'}</span>{child}{errors[key] && <small role="alert">{errors[key]}</small>}</label>;
  return <ModalShell className="modal--staff-form" onClose={onClose}>
    <ModalHeader title={leave ? 'Edit leave' : 'Add leave'} onClose={onClose}/>
    <form onSubmit={submit}>
      <div className="staff-form-grid">
        {field('staffId', <select className="input" required value={form.staffId} onChange={(event) => set('staffId', event.target.value)}><option value="">Select staff</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name} ({person.code})</option>)}</select>)}
        {field('date', <input className="input" type="date" required value={form.date} onChange={(event) => set('date', event.target.value)}/>)}
        {field('type', <select className="input" value={form.type} onChange={(event) => set('type', event.target.value)}><option value="full_day">Full day</option><option value="half_day">Half day</option><option value="hour_permission">Hour permission</option></select>)}
        {form.type === 'half_day' && field('half', <select className="input" value={form.half} onChange={(event) => set('half', event.target.value)}><option value="first">First half</option><option value="second">Second half</option></select>)}
        {form.type === 'hour_permission' && <>{field('startTime', <input className="input" type="time" required value={form.startTime} onChange={(event) => set('startTime', event.target.value)}/>)}{field('endTime', <input className="input" type="time" required value={form.endTime} onChange={(event) => set('endTime', event.target.value)}/>)}</>}
        {field('reason', <textarea className="input input--area" maxLength={255} value={form.reason ?? ''} onChange={(event) => set('reason', event.target.value)}/>)}
      </div>
      {problem && <p role="alert">{problem}</p>}
      <div className="modal__actions"><button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Cancel</button><button className="btn btn-green" disabled={saving}>{saving ? 'Saving…' : leave ? 'Save changes' : 'Add leave'}</button></div>
    </form>
  </ModalShell>;
}
