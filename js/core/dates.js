/**
 * Kalendertage als ISO-Strings ("2027-01-01").
 *
 * Ein Check-in gehört zu einem Kalendertag, nicht zu einem Zeitpunkt. Darum rechnet
 * die App nie mit Date-Objekten in Ortszeit, sonst verschieben Zeitumstellung oder
 * Urlaub in einer anderen Zeitzone Einträge um einen Tag. Nur `today()` liest die
 * lokale Uhr, alles andere rechnet intern in UTC.
 */

const MS_PER_DAY = 86_400_000;
const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

/** @param {string} iso */
function toUtc(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** @param {number} ms */
function fromUtc(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Heutiger Kalendertag in der Zeitzone des Geräts. */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** @param {unknown} value @returns {value is string} */
export function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtcSafe(value) === value;
}

/** @param {string} iso */
function fromUtcSafe(iso) {
  const ms = toUtc(iso);
  return Number.isNaN(ms) ? '' : fromUtc(ms);
}

/** @param {string} iso @param {number} days */
export const addDays = (iso, days) => fromUtc(toUtc(iso) + days * MS_PER_DAY);

/** Tage von `from` bis `to` (negativ, wenn `to` davor liegt). @param {string} from @param {string} to */
export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);

/** 0 = Sonntag … 6 = Samstag, wie bei Date#getDay. @param {string} iso */
export const weekdayOf = (iso) => new Date(toUtc(iso)).getUTCDay();

/** Montag der Woche, in der `iso` liegt. @param {string} iso */
export const startOfWeek = (iso) => addDays(iso, -((weekdayOf(iso) + 6) % 7));

/** "2027-01" @param {string} iso */
export const monthOf = (iso) => iso.slice(0, 7);

/** @param {string} month @param {number} count */
export function addMonths(month, count) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + count, 1)).toISOString().slice(0, 7);
}

/** Alle Tage eines Monats. @param {string} month */
export function daysOfMonth(month) {
  const first = `${month}-01`;
  const length = daysBetween(first, `${addMonths(month, 1)}-01`);
  return Array.from({ length }, (_, i) => addDays(first, i));
}

/** @param {number} year */
export const monthsOfYear = (year) => Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`);

/** @param {Intl.DateTimeFormatOptions} options */
const formatter = (options) => {
  const format = new Intl.DateTimeFormat('de-DE', { ...options, timeZone: 'UTC' });
  return (/** @type {string} */ iso) => format.format(toUtc(iso));
};

export const formatDayMonth = formatter({ day: 'numeric', month: 'long' });
export const formatWeekdayLong = formatter({ weekday: 'long' });
export const formatWeekdayShort = formatter({ weekday: 'short' });
const formatMonthName = formatter({ month: 'long' });

/** "Januar" @param {string} month */
export const monthName = (month) => formatMonthName(`${month}-01`);

/** "Heute", "Gestern" oder "Mittwoch". @param {string} iso @param {string} now */
export function relativeDay(iso, now) {
  const diff = daysBetween(iso, now);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  return formatWeekdayLong(iso);
}

/** Wochentage in der Reihenfolge Montag bis Sonntag. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map((value) => ({
  value,
  // Der 3. Januar 2027 ist ein Sonntag.
  label: formatWeekdayLong(addDays('2027-01-03', value)),
}));

/** @param {number} weekday */
export const weekdayName = (weekday) => formatWeekdayLong(addDays('2027-01-03', weekday));
