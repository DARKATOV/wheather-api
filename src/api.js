/**
 * Open-Meteo client. No API key is needed:
 * https://open-meteo.com/en/docs and https://open-meteo.com/en/docs/geocoding-api
 */

export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export const CURRENT_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'is_day',
  'precipitation',
  'weather_code',
  'cloud_cover',
  'pressure_msl',
  'wind_speed_10m',
  'wind_direction_10m',
  'uv_index',
];

export const HOURLY_FIELDS = ['temperature_2m', 'precipitation_probability', 'weather_code', 'is_day'];

export const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'precipitation_sum',
  'uv_index_max',
  'sunrise',
  'sunset',
];

/** Error raised for network failures and non-2xx responses. */
export class ApiError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * @param {{latitude: number, longitude: number}} place
 * @param {{units?: 'metric' | 'imperial'}} [options]
 */
export function buildForecastUrl({ latitude, longitude }, { units = 'metric' } = {}) {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: CURRENT_FIELDS.join(','),
    hourly: HOURLY_FIELDS.join(','),
    daily: DAILY_FIELDS.join(','),
    timezone: 'auto',
    forecast_days: '7',
  });
  if (units === 'imperial') {
    params.set('temperature_unit', 'fahrenheit');
    params.set('wind_speed_unit', 'mph');
    params.set('precipitation_unit', 'inch');
  }
  return `${FORECAST_URL}?${params}`;
}

export function buildGeocodingUrl(query, { count = 6, language = 'es' } = {}) {
  const params = new URLSearchParams({
    name: query.trim(),
    count: String(count),
    language,
    format: 'json',
  });
  return `${GEOCODING_URL}?${params}`;
}

async function getJson(url, { fetchImpl = globalThis.fetch, signal } = {}) {
  let response;
  try {
    response = await fetchImpl(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError('No hay conexión con el servicio meteorológico.', { cause: error });
  }
  if (!response.ok) {
    let reason = '';
    try {
      reason = (await response.json())?.reason ?? '';
    } catch {
      // body is not JSON
    }
    throw new ApiError(reason || `El servicio respondió con el código ${response.status}.`, {
      status: response.status,
    });
  }
  return response.json();
}

/**
 * Searches places by name. Returns an empty list for queries shorter than
 * two characters or without matches.
 */
export async function searchPlaces(query, options = {}) {
  if (query.trim().length < 2) return [];
  const data = await getJson(buildGeocodingUrl(query), options);
  return (data.results ?? []).map(toPlace);
}

/** Maps a geocoding result to the place shape used by the app. */
export function toPlace(result) {
  return {
    id: result.id,
    name: result.name,
    region: [result.admin1, result.country].filter(Boolean).join(', '),
    countryCode: result.country_code ?? '',
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

/** Fetches current conditions, the next hours and the next 7 days. */
export async function fetchForecast(place, { units, ...options } = {}) {
  return getJson(buildForecastUrl(place, { units }), options);
}
