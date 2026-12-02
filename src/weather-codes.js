/**
 * WMO weather interpretation codes used by Open-Meteo.
 * kind drives the icon and the page background.
 */
const CODES = {
  0: ['Despejado', 'clear'],
  1: ['Mayormente despejado', 'partly'],
  2: ['Parcialmente nublado', 'partly'],
  3: ['Nublado', 'cloudy'],
  45: ['Niebla', 'fog'],
  48: ['Niebla con escarcha', 'fog'],
  51: ['Llovizna débil', 'drizzle'],
  53: ['Llovizna', 'drizzle'],
  55: ['Llovizna intensa', 'drizzle'],
  56: ['Llovizna helada débil', 'drizzle'],
  57: ['Llovizna helada intensa', 'drizzle'],
  61: ['Lluvia débil', 'rain'],
  63: ['Lluvia', 'rain'],
  65: ['Lluvia intensa', 'rain'],
  66: ['Lluvia helada débil', 'rain'],
  67: ['Lluvia helada intensa', 'rain'],
  71: ['Nevada débil', 'snow'],
  73: ['Nevada', 'snow'],
  75: ['Nevada intensa', 'snow'],
  77: ['Granos de nieve', 'snow'],
  80: ['Chubascos débiles', 'rain'],
  81: ['Chubascos', 'rain'],
  82: ['Chubascos violentos', 'storm'],
  85: ['Chubascos de nieve', 'snow'],
  86: ['Chubascos de nieve intensos', 'snow'],
  95: ['Tormenta', 'storm'],
  96: ['Tormenta con granizo', 'storm'],
  99: ['Tormenta con granizo fuerte', 'storm'],
};

export const KINDS = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'snow', 'storm'];

/** @returns {{code: number, label: string, kind: string}} */
export function describeWeather(code) {
  const entry = CODES[code];
  if (!entry) return { code, label: 'Desconocido', kind: 'cloudy' };
  return { code, label: entry[0], kind: entry[1] };
}

export const KNOWN_CODES = Object.keys(CODES).map(Number);
