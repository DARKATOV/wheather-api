/** Parses a coordinate typed with either `.` or `,` as decimal separator. */
export function parseCoordinate(text) {
  const normalized = String(text).trim().replace(',', '.');
  if (!/^[-+−]?\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized.replace('−', '-'));
}

/**
 * Validates latitude and longitude typed by the user.
 * @returns {{ok: true, latitude: number, longitude: number} | {ok: false, field: 'latitude' | 'longitude', message: string}}
 */
export function validateCoordinates(latitudeText, longitudeText) {
  const latitude = parseCoordinate(latitudeText);
  if (Number.isNaN(latitude)) {
    return { ok: false, field: 'latitude', message: 'Escribe la latitud como número, por ejemplo 42,88.' };
  }
  if (latitude < -90 || latitude > 90) {
    return { ok: false, field: 'latitude', message: 'La latitud va de −90 a 90.' };
  }
  const longitude = parseCoordinate(longitudeText);
  if (Number.isNaN(longitude)) {
    return { ok: false, field: 'longitude', message: 'Escribe la longitud como número, por ejemplo −8,54.' };
  }
  if (longitude < -180 || longitude > 180) {
    return { ok: false, field: 'longitude', message: 'La longitud va de −180 a 180.' };
  }
  return { ok: true, latitude, longitude };
}
