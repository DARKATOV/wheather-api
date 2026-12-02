const LOCALE = 'es-ES';

const numberFormatters = new Map();
function numberFormatter(maximumFractionDigits) {
  if (!numberFormatters.has(maximumFractionDigits)) {
    numberFormatters.set(maximumFractionDigits, new Intl.NumberFormat(LOCALE, { maximumFractionDigits }));
  }
  return numberFormatters.get(maximumFractionDigits);
}

/** Spanish number with a typographic minus: `−3,5`. */
export function formatNumber(value, maximumFractionDigits = 0) {
  if (value == null || Number.isNaN(value)) return '–';
  const rounded = Number(value.toFixed(maximumFractionDigits));
  return numberFormatter(maximumFractionDigits).format(rounded === 0 ? 0 : rounded).replace('-', '−');
}

/** Rounded temperature with a degree sign: `18°`. */
export function formatTemperature(value) {
  return `${formatNumber(value)}°`;
}

export const UNITS = {
  metric: { temperature: '°C', wind: 'km/h', precipitation: 'mm' },
  imperial: { temperature: '°F', wind: 'mph', precipitation: 'in' },
};

const COMPASS = [
  ['N', 'norte'],
  ['NE', 'nordeste'],
  ['E', 'este'],
  ['SE', 'sudeste'],
  ['S', 'sur'],
  ['SO', 'suroeste'],
  ['O', 'oeste'],
  ['NO', 'noroeste'],
];

/** Wind direction (where it blows from) as a compass point. */
export function compassPoint(degrees) {
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  const [short, long] = COMPASS[index];
  return { short, long };
}

const UV_LEVELS = [
  [3, 'Bajo'],
  [6, 'Moderado'],
  [8, 'Alto'],
  [11, 'Muy alto'],
  [Infinity, 'Extremo'],
];

/** WHO UV index category. */
export function uvLevel(uv) {
  return UV_LEVELS.find(([limit]) => uv < limit)[1];
}

/** `42,88° N · 8,54° O` */
export function formatCoordinates(latitude, longitude) {
  const lat = `${formatNumber(Math.abs(latitude), 2)}° ${latitude >= 0 ? 'N' : 'S'}`;
  const lon = `${formatNumber(Math.abs(longitude), 2)}° ${longitude >= 0 ? 'E' : 'O'}`;
  return `${lat} · ${lon}`;
}

/**
 * Open-Meteo returns local times without offset (`2026-12-02T15:00`).
 * They are read as UTC and formatted as UTC so the browser's own time
 * zone never shifts them.
 */
export function parseLocalTime(text) {
  const [date, time = '00:00'] = text.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});
const hourFormatter = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', timeZone: 'UTC' });
const dayFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** `Miércoles, 2 de diciembre, 15:00` */
export const formatDateTime = (text) => capitalize(dateTimeFormatter.format(parseLocalTime(text)));

/** `15:00` */
export const formatHour = (text) => hourFormatter.format(parseLocalTime(text));

/** `Mié` */
export const formatWeekday = (text) => capitalize(weekdayFormatter.format(parseLocalTime(text)).replace('.', ''));

/** `Miércoles, 2 de diciembre` */
export const formatDay = (text) => capitalize(dayFormatter.format(parseLocalTime(text)));
