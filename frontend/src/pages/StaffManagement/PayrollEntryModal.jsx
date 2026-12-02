import { useEffect, useState } from 'react';
import { ModalHeader, ModalShell } from '../../components/modals/ConfirmationModal.jsx';
import { validateDeduction, validateReward } from '../../validation/payrollValidation.js';

const REWARD_REASONS = ['Performance Bonus', 'Perfect Attendance', 'Customer Appreciation', 'Extra Shift / Overtime', 'Sales Target Bonus', 'Special Bonus', 'Other'];
const DEDUCTION_REASONS = ['Cash Shortage', 'Late / Early Leave', 'Damaged Item / Equipment', 'Order / Billing Error', 'Unpaid Leave', 'Salary Advance', 'Other'];
const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };

export default function PayrollEntryModal({ kind, title, entry, staff, saving, problem, onClose, onSave }) {
  const [form, setForm] = useState({ staffId: '', date: today(), reason: kind === 'reward' ? REWARD_REASONS[0] : DEDUCTION_REASONS[0], specificReason: '', amount: '', totalAmount: '', monthlyAmount: '' });
  const [errors, setErrors] = useState({});
  const reasons = kind === 'reward' ? REWARD_REASONS : DEDUCTION_REASONS;
  useEffect(() => {
    setForm(entry ? { ...entry, staffId: String(entry.staff.id), date: entry.date, amount: String(entry.amount ?? ''), totalAmount: String(entry.totalAmount ?? ''), monthlyAmount: String(entry.monthlyAmount ?? '') } : { staffId: '', date: today(), reason: reasons[0], specificReason: '', amount: '', totalAmount: '', monthlyAmount: '' });
    setErrors({});
  }, [entry, kind]);
  const set = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setErrors((current) => ({ ...current, [field]: '' })); };
  const submit = (event) => {
    event.preventDefault();
    const body = { staffId: Number(form.staffId), date: form.date, reason: form.reason, ...(form.reason === 'Other' ? { specificReason: form.specificReason.trim() } : {}), ...(kind === 'reward' ? { amount: Number(form.amount) } : { totalAmount: Number(form.totalAmount), monthlyAmount: Number(form.monthlyAmount) }) };
    const validation = (kind === 'reward' ? validateReward : validateDeduction)(body);
    setErrors(validation);
    if (!Object.keys(validation).length) onSave(body);
  };
  return <ModalShell className="modal--staff-form" onClose={onClose}>
    <ModalHeader title={`${entry ? 'Edit' : 'Add'} ${title}`} onClose={onClose}/>
    <form onSubmit={submit}>
      <div className="staff-form-grid">
        <label className="field"><span className="field-label">Staff member</span><select className="input" required value={form.staffId} onChange={(event) => set('staffId', event.target.value)}><option value="">Select staff</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name} ({person.code})</option>)}</select>{errors.staffId && <small role="alert">{errors.staffId}</small>}</label>
        <label className="field"><span className="field-label">Date</span><input className="input" type="date" required value={form.date} onChange={(event) => set('date', event.target.value)}/>{errors.date && <small role="alert">{errors.date}</small>}</label>
        <label className="field"><span className="field-label">Reason</span><select className="input" value={form.reason} onChange={(event) => set('reason', event.target.value)}>{reasons.map((reason) => <option key={reason}>{reason}</option>)}</select>{errors.reason && <small role="alert">{errors.reason}</small>}</label>
        {form.reason === 'Other' && <label className="field"><span className="field-label">Specify reason</span><input className="input" maxLength={255} required value={form.specificReason} onChange={(event) => set('specificReason', event.target.value)}/>{errors.specificReason && <small role="alert">{errors.specificReason}</small>}</label>}
        {kind === 'reward' ? <label className="field"><span className="field-label">Reward amount (LKR)</span><input className="input" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => set('amount', event.target.value)}/>{errors.amount && <small role="alert">{errors.amount}</small>}</label> : <>
          <label className="field"><span className="field-label">Total deduction (LKR)</span><input className="input" type="number" min="0.01" step="0.01" required value={form.totalAmount} onChange={(event) => set('totalAmount', event.target.value)}/>{errors.totalAmount && <small role="alert">{errors.totalAmount}</small>}</label>
          <label className="field"><span className="field-label">Monthly deduction (LKR)</span><input className="input" type="number" min="0.01" step="0.01" required value={form.monthlyAmount} onChange={(event) => set('monthlyAmount', event.target.value)}/>{errors.monthlyAmount && <small role="alert">{errors.monthlyAmount}</small>}</label>
        </>}
      </div>
      {problem && <p role="alert">{problem}</p>}
      <div className="modal__actions"><button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Cancel</button><button className="btn btn-green" disabled={saving}>{saving ? 'Saving…' : entry ? 'Save changes' : `Add ${title.toLowerCase()}`}</button></div>
    </form>
  </ModalShell>;
}
