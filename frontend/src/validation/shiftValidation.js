const REQUIRED = 'This field is required';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateShift(value) {
  const errors = {};
  const name = String(value.name ?? '').trim();
  if (!name) errors.name = REQUIRED;
  else if (name.length > 50) errors.name = 'Use 50 characters or fewer';
  if (!TIME.test(value.startTime ?? '')) errors.startTime = 'Enter a valid start time';
  if (!TIME.test(value.endTime ?? '')) errors.endTime = 'Enter a valid end time';
  else if (TIME.test(value.startTime ?? '') && value.startTime === value.endTime) errors.endTime = 'Start and end times must differ';
  return errors;
}
