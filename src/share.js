/** Reads a place from `?lat=&lon=&name=&region=`, or null if invalid. */
export function placeFromSearch(search) {
  const params = new URLSearchParams(search);
  const latitude = Number(params.get('lat'));
  const longitude = Number(params.get('lon'));
  if (!params.has('lat') || !params.has('lon')) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return {
    name: (params.get('name') || 'Ubicación compartida').slice(0, 80),
    region: (params.get('region') || '').slice(0, 120),
    latitude,
    longitude,
  };
}

/** Query string that reopens the page on a place. */
export function searchForPlace(place) {
  const params = new URLSearchParams({
    lat: place.latitude.toFixed(4),
    lon: place.longitude.toFixed(4),
    name: place.name,
  });
  if (place.region) params.set('region', place.region);
  return `?${params}`;
}
