import { formatAttendanceDate, formatAttendanceTime, validateLeave } from './attendanceValidation.js';

export const validateStaffLeave = validateLeave;
export { formatAttendanceDate, formatAttendanceTime };

export function leaveDuration(leave) {
  if (leave.type === 'hour_permission') return `${formatAttendanceTime(leave.startTime)} – ${formatAttendanceTime(leave.endTime)}`;
  if (leave.type === 'half_day') return `${leave.half === 'first' ? 'First' : 'Second'} half day`;
  return 'Full day';
}
