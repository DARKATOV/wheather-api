import { ApiError, fetchForecast, searchPlaces } from './api.js';
import { toForecastView } from './forecast.js';
import {
  compassPoint,
  formatCoordinates,
  formatDateTime,
  formatDay,
  formatHour,
  formatNumber,
  formatTemperature,
  formatWeekday,
  UNITS,
  uvLevel,
} from './format.js';
import { weatherIcon } from './icons.js';
import { placeFromSearch, searchForPlace } from './share.js';
import { createStore, withRecent } from './store.js';
import { validateCoordinates } from './validate.js';
import { describeWeather } from './weather-codes.js';

export const DEFAULT_PLACE = {
  name: 'Santiago de Compostela',
  region: 'Galicia, España',
  latitude: 42.8805,
  longitude: -8.5457,
};

const $ = (selector) => document.querySelector(selector);
const store = createStore();

const ui = {
  main: $('#main'),
  status: $('#status'),
  now: $('#now'),
  search: $('#search'),
  searchForm: $('#search-form'),
  suggestions: $('#suggestions'),
  locate: $('#locate'),
  coords: $('#coords'),
  coordsForm: $('#coords-form'),
  coordsError: $('#coords-error'),
  hours: $('#hours'),
  hoursList: $('#hours-list'),
  days: $('#days'),
  daysList: $('#days-list'),
  recent: $('#recent'),
  recentList: $('#recent-list'),
  share: $('#share'),
  units: document.querySelectorAll('[data-units]'),
};

let place = null;
let forecastRequest = null;

/* ---------- status ---------- */

function setStatus(message, { error = false } = {}) {
  ui.status.textContent = message;
  ui.status.classList.toggle('is-error', error);
}

/* ---------- forecast ---------- */

export async function showPlace(next, { remember = true } = {}) {
  place = next;
  forecastRequest?.abort();
  const request = new AbortController();
  forecastRequest = request;
  ui.main.setAttribute('aria-busy', 'true');
  setStatus(`Cargando el tiempo en ${next.name}…`);
  try {
    const data = await fetchForecast(next, { units: store.get().units, signal: request.signal });
    if (request.signal.aborted) return;
    render(next, data);
    setStatus('');
    history.replaceState(null, '', searchForPlace(next));
    if (remember) store.update({ last: next, recent: withRecent(store.get().recent, next) });
    renderRecent();
  } catch (error) {
    if (error?.name === 'AbortError') return;
    setStatus(error instanceof ApiError ? error.message : 'No se pudo cargar el tiempo.', { error: true });
  } finally {
    if (forecastRequest === request) ui.main.removeAttribute('aria-busy');
  }
}

function render(target, data) {
  const units = UNITS[store.get().units];
  const now = data.current;
  const weather = describeWeather(now.weather_code);
  const isDay = now.is_day === 1;

  document.body.dataset.sky = `${weather.kind}-${isDay ? 'day' : 'night'}`;
  document.title = `${formatTemperature(now.temperature_2m)} ${target.name} · Meteo`;

  $('#place-name').textContent = target.name;
  $('#place-region').textContent = target.region || formatCoordinates(target.latitude, target.longitude);
  $('#place-time').textContent = `${formatDateTime(now.time)} · hora local`;
  $('#now-icon').replaceChildren(weatherIcon(weather.kind, isDay, weather.label));
  $('#now-temp').textContent = formatTemperature(now.temperature_2m);
  $('#now-desc').textContent = weather.label;
  $('#now-feels').textContent = `Sensación térmica ${formatTemperature(now.apparent_temperature)}`;

  const wind = compassPoint(now.wind_direction_10m);
  $('#m-humidity').textContent = `${formatNumber(now.relative_humidity_2m)} %`;
  $('#m-wind').textContent = `${formatNumber(now.wind_speed_10m)} ${units.wind} ${wind.short}`;
  $('#m-wind').title = `Viento del ${wind.long}`;
  $('#m-uv').textContent = `${formatNumber(now.uv_index, 1)} · ${uvLevel(now.uv_index)}`;
  $('#m-clouds').textContent = `${formatNumber(now.cloud_cover)} %`;
  $('#m-pressure').textContent = `${formatNumber(now.pressure_msl)} hPa`;
  $('#m-precip').textContent = `${formatNumber(now.precipitation, 1)} ${units.precipitation}`;
  ui.now.hidden = false;

  const view = toForecastView(data);
  if (view.today) {
    $('#now-range').textContent = `Máx. ${formatTemperature(view.today.max)} · Mín. ${formatTemperature(view.today.min)}`;
  }
  renderHours(view.hours);
  renderDays(view.days);
}

function renderHours(hours) {
  const items = hours.map((hour) => {
    const li = document.createElement('li');
    li.className = hour.isNow ? 'hour is-now' : 'hour';
    const time = document.createElement('span');
    time.className = 'muted';
    time.textContent = hour.isNow ? 'Ahora' : formatHour(hour.time);
    const temp = document.createElement('strong');
    temp.textContent = formatTemperature(hour.temperature);
    const rain = document.createElement('span');
    rain.className = 'rain';
    rain.textContent = hour.precipitationProbability >= 10 ? `${hour.precipitationProbability} %` : '';
    li.setAttribute(
      'aria-label',
      `${time.textContent}: ${hour.weather.label}, ${temp.textContent}, ${hour.precipitationProbability} % de lluvia`,
    );
    li.append(time, weatherIcon(hour.weather.kind, hour.isDay), temp, rain);
    return li;
  });
  ui.hoursList.replaceChildren(...items);
  ui.hoursList.scrollLeft = 0;
  ui.hours.hidden = items.length === 0;
}

function renderDays(days) {
  const items = days.map((day) => {
    const li = document.createElement('li');
    li.className = 'day';
    const name = document.createElement('span');
    name.className = 'day-name';
    name.textContent = day.isToday ? 'Hoy' : formatWeekday(day.time);
    name.title = formatDay(day.time);
    const rain = document.createElement('span');
    rain.className = 'rain';
    rain.textContent = day.precipitationProbability >= 10 ? `${day.precipitationProbability} %` : '';
    const min = document.createElement('span');
    min.className = 'muted day-min';
    min.textContent = formatTemperature(day.min);
    const bar = document.createElement('span');
    bar.className = 'range';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.style.left = `${(day.rangeStart * 100).toFixed(1)}%`;
    fill.style.right = `${(100 - day.rangeEnd * 100).toFixed(1)}%`;
    bar.append(fill);
    const max = document.createElement('span');
    max.className = 'day-max';
    max.textContent = formatTemperature(day.max);
    li.setAttribute(
      'aria-label',
      `${formatDay(day.time)}: ${day.weather.label}, mínima ${min.textContent}, máxima ${max.textContent}, ${day.precipitationProbability} % de lluvia`,
    );
    li.append(name, weatherIcon(day.weather.kind, true), rain, min, bar, max);
    return li;
  });
  ui.daysList.replaceChildren(...items);
  ui.days.hidden = items.length === 0;
}

/* ---------- recent places ---------- */

function renderRecent() {
  const isCurrent = (p) => place && Math.abs(p.latitude - place.latitude) < 1e-3 && Math.abs(p.longitude - place.longitude) < 1e-3;
  const recent = store.get().recent.filter((p) => !isCurrent(p));
  const items = recent.slice(0, 4).map((p) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip chip-small';
    button.textContent = p.name;
    button.title = p.region;
    button.addEventListener('click', () => showPlace(p));
    li.append(button);
    return li;
  });
  ui.recentList.replaceChildren(...items);
  ui.recent.hidden = items.length === 0;
}

/* ---------- units ---------- */

function syncUnits() {
  for (const button of ui.units) {
    button.setAttribute('aria-pressed', String(button.dataset.units === store.get().units));
  }
}

for (const button of ui.units) {
  button.addEventListener('click', () => {
    if (store.get().units === button.dataset.units) return;
    store.update({ units: button.dataset.units });
    syncUnits();
    if (place) showPlace(place, { remember: false });
  });
}

/* ---------- share ---------- */

ui.share.addEventListener('click', async () => {
  const url = location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setStatus('Enlace copiado al portapapeles.');
  } catch (error) {
    if (error?.name !== 'AbortError') setStatus('No se pudo compartir el enlace.', { error: true });
  }
});

/* ---------- search combobox ---------- */

let suggestions = [];
let activeIndex = -1;
let searchTimer = 0;
let searchRequest = null;

function closeSuggestions() {
  ui.suggestions.hidden = true;
  ui.search.setAttribute('aria-expanded', 'false');
  ui.search.removeAttribute('aria-activedescendant');
  activeIndex = -1;
}

function renderSuggestions(items, emptyMessage = 'Sin resultados') {
  suggestions = items;
  activeIndex = -1;
  const nodes = items.map((item, index) => {
    const li = document.createElement('li');
    li.id = `suggestion-${index}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    const name = document.createElement('span');
    name.textContent = item.name;
    const region = document.createElement('small');
    region.textContent = item.region;
    li.append(name, region);
    li.addEventListener('mousedown', (event) => event.preventDefault());
    li.addEventListener('click', () => choose(index));
    return li;
  });
  if (nodes.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = emptyMessage;
    nodes.push(li);
  }
  ui.suggestions.replaceChildren(...nodes);
  ui.suggestions.hidden = false;
  ui.search.setAttribute('aria-expanded', 'true');
}

function setActive(index) {
  if (suggestions.length === 0) return;
  activeIndex = (index + suggestions.length) % suggestions.length;
  for (const [i, li] of [...ui.suggestions.children].entries()) {
    li.setAttribute('aria-selected', String(i === activeIndex));
  }
  const active = ui.suggestions.children[activeIndex];
  ui.search.setAttribute('aria-activedescendant', active.id);
  active.scrollIntoView({ block: 'nearest' });
}

function choose(index) {
  const chosen = suggestions[index];
  if (!chosen) return;
  ui.search.value = '';
  closeSuggestions();
  showPlace(chosen);
}

async function runSearch(query) {
  searchRequest?.abort();
  const request = new AbortController();
  searchRequest = request;
  try {
    const results = await searchPlaces(query, { signal: request.signal });
    if (!request.signal.aborted && ui.search.value.trim() === query.trim()) renderSuggestions(results);
  } catch (error) {
    if (error?.name !== 'AbortError') renderSuggestions([], 'No se pudo buscar. Revisa tu conexión.');
  }
}

ui.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const query = ui.search.value;
  if (query.trim().length < 2) {
    searchRequest?.abort();
    closeSuggestions();
    return;
  }
  searchTimer = setTimeout(() => runSearch(query), 250);
});

ui.search.addEventListener('keydown', (event) => {
  const open = !ui.suggestions.hidden;
  if (event.key === 'ArrowDown' && open) {
    event.preventDefault();
    setActive(activeIndex + 1);
  } else if (event.key === 'ArrowUp' && open) {
    event.preventDefault();
    setActive(activeIndex - 1);
  } else if (event.key === 'Escape') {
    closeSuggestions();
  }
});

ui.searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (activeIndex >= 0) return choose(activeIndex);
  const query = ui.search.value.trim();
  if (query.length < 2) return;
  clearTimeout(searchTimer);
  if (suggestions.length > 0 && !ui.suggestions.hidden) return choose(0);
  await runSearch(query);
  if (suggestions.length > 0) choose(0);
});

ui.search.addEventListener('blur', () => setTimeout(closeSuggestions, 120));

/* ---------- my location ---------- */

ui.locate.addEventListener('click', () => {
  if (!('geolocation' in navigator)) {
    setStatus('Tu navegador no permite obtener la ubicación.', { error: true });
    return;
  }
  setStatus('Buscando tu ubicación…');
  navigator.geolocation.getCurrentPosition(
    ({ coords }) =>
      showPlace({
        name: 'Tu ubicación',
        region: formatCoordinates(coords.latitude, coords.longitude),
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
    (error) => {
      const denied = error.code === error.PERMISSION_DENIED;
      setStatus(
        denied ? 'Has denegado el permiso de ubicación. Busca una ciudad o usa coordenadas.' : 'No se pudo obtener tu ubicación.',
        { error: true },
      );
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
  );
});

/* ---------- coordinates ---------- */

ui.coordsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const lat = ui.coordsForm.elements.lat;
  const lon = ui.coordsForm.elements.lon;
  lat.removeAttribute('aria-invalid');
  lon.removeAttribute('aria-invalid');
  const result = validateCoordinates(lat.value, lon.value);
  if (!result.ok) {
    ui.coordsError.textContent = result.message;
    const field = result.field === 'latitude' ? lat : lon;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    return;
  }
  ui.coordsError.textContent = '';
  ui.coords.open = false;
  showPlace({
    name: 'Coordenadas',
    region: formatCoordinates(result.latitude, result.longitude),
    latitude: result.latitude,
    longitude: result.longitude,
  });
});

/* ---------- start ---------- */

syncUnits();
renderRecent();
const shared = placeFromSearch(location.search);
showPlace(shared ?? store.get().last ?? DEFAULT_PLACE, { remember: Boolean(shared) });
