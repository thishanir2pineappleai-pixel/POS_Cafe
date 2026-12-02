const REQUIRED = 'This field is required';
const MAX_LENGTH = 'Use 50 characters or fewer';

export function validateRoleName(value) {
  const name = String(value ?? '').trim();
  if (!name) return REQUIRED;
  if (name.length > 50) return MAX_LENGTH;
  return '';
}

export const validateTeamName = validateRoleName;
