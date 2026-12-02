import { useEffect, useState } from 'react';
import { ModalHeader, ModalShell } from '../../components/modals/ConfirmationModal.jsx';
import { validatePayrollUpdate } from '../../validation/payrollValidation.js';

export default function EditPayrollModal({ record, saving, problem, onClose, onSave }) {
  const [basicSalary, setBasicSalary] = useState('');
  const [payDate, setPayDate] = useState('');
  const [errors, setErrors] = useState({});
  useEffect(() => { setBasicSalary(String(record.basicSalary ?? '')); setPayDate(record.payDate ?? ''); setErrors({}); }, [record]);
  const submit = (event) => {
    event.preventDefault();
    const body = { basicSalary: Number(basicSalary), payDate };
    const next = validatePayrollUpdate(body); setErrors(next);
    if (!Object.keys(next).length) onSave(body);
  };
  return <ModalShell className="modal--staff-form" onClose={onClose}>
    <ModalHeader title="Edit staff payroll" onClose={onClose}/>
    <p>{record.staff?.name} · {record.staff?.code}</p>
    <form onSubmit={submit}>
      <label className="field"><span className="field-label">Basic salary (LKR)</span><input className="input" type="number" min="0.01" step="0.01" required value={basicSalary} onChange={(event) => setBasicSalary(event.target.value)}/>{errors.basicSalary && <small role="alert">{errors.basicSalary}</small>}</label>
      <label className="field"><span className="field-label">Pay date</span><input className="input" type="date" required value={payDate} onChange={(event) => setPayDate(event.target.value)}/>{errors.payDate && <small role="alert">{errors.payDate}</small>}</label>
      {problem && <p role="alert">{problem}</p>}
      <div className="modal__actions"><button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Cancel</button><button className="btn btn-green" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  </ModalShell>;
}
