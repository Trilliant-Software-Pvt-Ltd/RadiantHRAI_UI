const pad = (value) => String(value).padStart(2, '0');

export function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(0);
  date.setHours(12, 0, 0, 0);
  date.setFullYear(Number(year), Number(month) - 1, Number(day));
  return date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day)
    ? date
    : null;
}

export function dateValue(date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function addMonths(date, amount) {
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + amount);
  return result;
}

export function displayDate(value) {
  const date = parseDate(value);
  return date ? `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}` : '';
}

export function parseDisplayDate(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return parseDate(iso) ? iso : null;
}

export function parseTime(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || '');
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTime(value, format) {
  const minutes = parseTime(value);
  if (minutes === null) return '';
  if (format === 24) return value;
  const hour = Math.floor(minutes / 60);
  return `${pad(hour % 12 || 12)}:${pad(minutes % 60)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function parseDisplayTime(value, format) {
  const text = value.trim().toUpperCase();
  if (format === 24) return parseTime(text) === null ? null : text;
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/.exec(text);
  if (!match || Number(match[1]) < 1 || Number(match[1]) > 12 || Number(match[2]) > 59) {
    return null;
  }
  const hour = (Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0);
  return `${pad(hour)}:${match[2]}`;
}

export function dayCount(start, end) {
  const a = parseDate(start);
  const b = parseDate(end);
  if (!a || !b || start > end) return 0;
  const utc = (date) => {
    const result = new Date(0);
    result.setUTCHours(0, 0, 0, 0);
    result.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    return result.getTime();
  };
  return Math.round((utc(b) - utc(a)) / 86400000) + 1;
}

export function shiftLength(start, end) {
  const from = parseTime(start);
  const to = parseTime(end);
  if (from === null || to === null || from === to) return null;
  const minutes = (to - from + 1440) % 1440;
  return { minutes, overnight: to < from };
}

export function timeValue(hour, minute) {
  return `${pad(hour)}:${pad(minute)}`;
}
