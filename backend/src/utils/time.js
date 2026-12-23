export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const SLOT_PATTERN = /^(0[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/;
export const ALL_STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'completed'];
export const ACTIVE_STATUSES = ['pending', 'approved'];

const pad = (n) => String(n).padStart(2, '0');

export function parseDateParts(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}

export function isValidDate(dateStr) {
  const { year, month, day } = parseDateParts(dateStr);
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export function weekdayOf(dateStr) {
  const { year, month, day } = parseDateParts(dateStr);
  return DAY_NAMES[new Date(year, month - 1, day).getDay()];
}

// "11:30 AM" on "2026-12-25" -> local Date for that moment.
export function slotToDate(dateStr, slot) {
  const { year, month, day } = parseDateParts(dateStr);
  const match = slot.match(/^(\d{2}):(\d{2}) (AM|PM)$/);
  if (!match) throw new Error(`Invalid time slot: ${slot}`);
  let hours = Number(match[1]) % 12;
  if (match[3] === 'PM') hours += 12;
  return new Date(year, month - 1, day, hours, Number(match[2]), 0, 0);
}

export function isPastSlot(dateStr, slot, now = new Date()) {
  return slotToDate(dateStr, slot) <= now;
}

export function todayString(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
