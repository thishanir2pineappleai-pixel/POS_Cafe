const REQUIRED = 'This field is required';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LEAVE_TYPES = ['full_day', 'half_day', 'hour_permission'];
export const ATTENDANCE_STATUSES = ['On Time', 'Late', 'Absent', 'Hour Permission', 'Half Day Leave', 'Full Day Leave'];

const isDate = (value) => {
  if (!DATE.test(String(value ?? ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

export function validateLeave(value) {
  const errors = {};
  if (!Number.isInteger(Number(value.staffId)) || Number(value.staffId) < 1) errors.staffId = REQUIRED;
  if (!isDate(value.date)) errors.date = 'Enter a real date';
  if (!LEAVE_TYPES.includes(value.type)) errors.type = 'Choose a leave type';
  if (value.type === 'half_day' && !['first', 'second'].includes(value.half)) errors.half = 'Choose first or second half';
  if (value.type === 'hour_permission') {
    if (!TIME.test(value.startTime ?? '')) errors.startTime = 'Enter a valid start time';
    if (!TIME.test(value.endTime ?? '')) errors.endTime = 'Enter a valid end time';
    else if (TIME.test(value.startTime ?? '') && value.endTime <= value.startTime) errors.endTime = 'Must be later than the start time';
  }
  if (!String(value.reason ?? '').trim()) errors.reason = REQUIRED;
  else if (String(value.reason).length > 255) errors.reason = 'Use 255 characters or fewer';
  return errors;
}

export function validateAttendanceQuery(value) {
  const errors = {};
  if (value.date && !isDate(value.date)) errors.date = 'Enter a real date';
  if (value.page !== undefined && (!Number.isInteger(Number(value.page)) || Number(value.page) < 1)) errors.page = 'Page must be a positive whole number';
  if (value.limit !== undefined && (!Number.isInteger(Number(value.limit)) || Number(value.limit) < 1 || Number(value.limit) > 100)) errors.limit = 'Limit must be from 1 to 100';
  return errors;
}

export function formatAttendanceDate(value) {
  if (!isDate(value)) return value || '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatAttendanceTime(value) {
  if (!value) return '—';
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value));
  if (!match) return value;
  const hour = Number(match[1]);
  return `${String(hour % 12 || 12).padStart(2, '0')}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}
