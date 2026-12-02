/**
 * Per-visitor preferences in localStorage. Storage can be unavailable
 * (private mode, blocked cookies), so every access is guarded and the app
 * works without it.
 */
const KEY = 'meteo:v1';
const DEFAULTS = { units: 'metric', last: null, recent: [] };
export const MAX_RECENT = 5;

export function createStore(storage = safeStorage()) {
  let state = read(storage);

  return {
    get: () => state,
    update(patch) {
      state = { ...state, ...patch };
      try {
        storage?.setItem(KEY, JSON.stringify(state));
      } catch {
        // quota exceeded or storage blocked: keep the in-memory state
      }
      return state;
    },
  };
}

/** Adds a place to the front of the recent list without duplicates. */
export function withRecent(recent, place) {
  const same = (p) => Math.abs(p.latitude - place.latitude) < 1e-3 && Math.abs(p.longitude - place.longitude) < 1e-3;
  return [place, ...recent.filter((p) => !same(p))].slice(0, MAX_RECENT);
}

function read(storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULTS };
    return {
      units: parsed.units === 'imperial' ? 'imperial' : 'metric',
      last: isPlace(parsed.last) ? parsed.last : null,
      recent: Array.isArray(parsed.recent) ? parsed.recent.filter(isPlace).slice(0, MAX_RECENT) : [],
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function isPlace(value) {
  return (
    value != null &&
    typeof value.name === 'string' &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude)
  );
}

function safeStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
