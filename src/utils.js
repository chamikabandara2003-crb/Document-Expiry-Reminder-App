export const CATEGORIES = [
  'Passport',
  'ID Card',
  'Driving License',
  'Insurance',
  'Certificate',
  'Other',
];

export const STATUS = {
  VALID: 'Valid',
  EXPIRING: 'Expiring Soon',
  EXPIRED: 'Expired',
};

export const STATUS_COLORS = {
  [STATUS.VALID]: '#2e9e5b',
  [STATUS.EXPIRING]: '#e69a1c',
  [STATUS.EXPIRED]: '#d64545',
};

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function daysUntil(expiryStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = parseISODate(expiryStr);
  return Math.round((expiry - today) / (1000 * 60 * 60 * 24));
}

export function getStatus(expiryStr, warningDays = 30) {
  const days = daysUntil(expiryStr);
  if (days < 0) return STATUS.EXPIRED;
  if (days <= warningDays) return STATUS.EXPIRING;
  return STATUS.VALID;
}

export function describeDays(expiryStr) {
  const days = daysUntil(expiryStr);
  if (days < 0) return `Expired ${Math.abs(days)} day(s) ago`;
  if (days === 0) return 'Expires today';
  return `${days} day(s) left`;
}