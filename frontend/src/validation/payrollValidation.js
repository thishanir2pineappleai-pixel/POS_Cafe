const REQUIRED = 'This field is required';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const REWARD_REASONS = ['Performance Bonus', 'Perfect Attendance', 'Customer Appreciation', 'Extra Shift / Overtime', 'Sales Target Bonus', 'Special Bonus', 'Other'];
const DEDUCTION_REASONS = ['Cash Shortage', 'Late / Early Leave', 'Damaged Item / Equipment', 'Order / Billing Error', 'Unpaid Leave', 'Salary Advance', 'Other'];

const isDate = (value) => {
  if (!DATE.test(String(value ?? ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
const positiveAmount = (value) => /^\d+(?:\.\d{1,2})?$/.test(String(value ?? '').trim()) && Number.isFinite(Number(value)) && Number(value) > 0;

export function validatePayrollRecord(value) {
  const errors = {};
  if (!Number.isInteger(Number(value.staffId)) || Number(value.staffId) < 1) errors.staffId = REQUIRED;
  if (!isDate(value.payDate)) errors.payDate = 'Enter a real pay date';
  if (value.basicSalary !== undefined && value.basicSalary !== '' && !positiveAmount(value.basicSalary)) errors.basicSalary = 'Enter an amount greater than 0 with up to 2 decimals';
  return errors;
}

export function validatePayrollUpdate(value) {
  const errors = {};
  if (value.basicSalary === undefined && !value.payDate) errors.body = 'Change a salary or pay date';
  if (value.basicSalary !== undefined && !positiveAmount(value.basicSalary)) errors.basicSalary = 'Enter an amount greater than 0 with up to 2 decimals';
  if (value.payDate !== undefined && !isDate(value.payDate)) errors.payDate = 'Enter a real pay date';
  return errors;
}

export function validateReward(value) {
  return validateEntry(value, REWARD_REASONS, ['amount']);
}

export function validateDeduction(value) {
  const errors = validateEntry(value, DEDUCTION_REASONS, ['totalAmount', 'monthlyAmount']);
  if (positiveAmount(value.totalAmount) && positiveAmount(value.monthlyAmount) && Number(value.monthlyAmount) > Number(value.totalAmount)) errors.monthlyAmount = 'Must not be more than the total amount';
  return errors;
}

function validateEntry(value, reasons, amountFields) {
  const errors = {};
  if (!Number.isInteger(Number(value.staffId)) || Number(value.staffId) < 1) errors.staffId = REQUIRED;
  if (!isDate(value.date)) errors.date = 'Enter a real date';
  if (!reasons.includes(value.reason)) errors.reason = 'Choose a valid reason';
  if (value.reason === 'Other' && !String(value.specificReason ?? '').trim()) errors.specificReason = REQUIRED;
  if (String(value.specificReason ?? '').length > 255) errors.specificReason = 'Use 255 characters or fewer';
  for (const field of amountFields) if (!positiveAmount(value[field])) errors[field] = 'Enter an amount greater than 0 with up to 2 decimals';
  return errors;
}
