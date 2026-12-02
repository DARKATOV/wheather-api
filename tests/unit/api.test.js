import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError, buildForecastUrl, buildGeocodingUrl, fetchForecast, searchPlaces, toPlace } from '../../src/api.js';

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('buildForecastUrl', () => {
  it('asks for current, hourly and daily data in local time', () => {
    const url = new URL(buildForecastUrl({ latitude: 42.88047, longitude: -8.54569 }));
    assert.equal(url.origin + url.pathname, 'https://api.open-meteo.com/v1/forecast');
    assert.equal(url.searchParams.get('latitude'), '42.8805');
    assert.equal(url.searchParams.get('longitude'), '-8.5457');
    assert.equal(url.searchParams.get('timezone'), 'auto');
    assert.equal(url.searchParams.get('forecast_days'), '7');
    assert.match(url.searchParams.get('current'), /temperature_2m/);
    assert.match(url.searchParams.get('hourly'), /precipitation_probability/);
    assert.match(url.searchParams.get('daily'), /temperature_2m_max/);
    assert.equal(url.searchParams.get('temperature_unit'), null);
  });

  it('switches to imperial units', () => {
    const url = new URL(buildForecastUrl({ latitude: 0, longitude: 0 }, { units: 'imperial' }));
    assert.equal(url.searchParams.get('temperature_unit'), 'fahrenheit');
    assert.equal(url.searchParams.get('wind_speed_unit'), 'mph');
    assert.equal(url.searchParams.get('precipitation_unit'), 'inch');
  });

  it('never includes an API key', () => {
    assert.doesNotMatch(buildForecastUrl({ latitude: 1, longitude: 2 }), /key=/i);
  });
});

describe('buildGeocodingUrl', () => {
  it('trims the query and asks for Spanish names', () => {
    const url = new URL(buildGeocodingUrl('  Santiago '));
    assert.equal(url.searchParams.get('name'), 'Santiago');
    assert.equal(url.searchParams.get('language'), 'es');
    assert.equal(url.searchParams.get('count'), '6');
  });
});

describe('searchPlaces', () => {
  it('skips queries shorter than two characters', async () => {
    let called = false;
    const places = await searchPlaces('a', { fetchImpl: async () => { called = true; } });
    assert.deepEqual(places, []);
    assert.equal(called, false);
  });

  it('maps results to places', async () => {
    const fetchImpl = async () =>
      jsonResponse({
        results: [{ id: 1, name: 'Ames', latitude: 42.9, longitude: -8.65, admin1: 'Galicia', country: 'España', country_code: 'ES' }],
      });
    const places = await searchPlaces('Ames', { fetchImpl });
    assert.deepEqual(places, [
      { id: 1, name: 'Ames', region: 'Galicia, España', countryCode: 'ES', latitude: 42.9, longitude: -8.65 },
    ]);
  });

  it('returns an empty list when nothing matches', async () => {
    assert.deepEqual(await searchPlaces('Zzzzzz', { fetchImpl: async () => jsonResponse({}) }), []);
  });
});

describe('fetchForecast errors', () => {
  it('wraps network failures', async () => {
    const fetchImpl = async () => {
      throw new TypeError('Failed to fetch');
    };
    await assert.rejects(fetchForecast({ latitude: 1, longitude: 1 }, { fetchImpl }), (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 0);
      assert.match(error.message, /conexión/);
      return true;
    });
  });

  it('uses the reason sent by Open-Meteo', async () => {
    const fetchImpl = async () => jsonResponse({ error: true, reason: 'Latitude must be in range of -90 to 90°.' }, 400);
    await assert.rejects(fetchForecast({ latitude: 1, longitude: 1 }, { fetchImpl }), {
      name: 'ApiError',
      status: 400,
      message: 'Latitude must be in range of -90 to 90°.',
    });
  });

  it('falls back to the status code', async () => {
    const fetchImpl = async () => new Response('oops', { status: 503 });
    await assert.rejects(fetchForecast({ latitude: 1, longitude: 1 }, { fetchImpl }), { status: 503 });
  });

  it('lets aborts through untouched', async () => {
    const fetchImpl = async () => {
      throw new DOMException('Aborted', 'AbortError');
    };
    await assert.rejects(fetchForecast({ latitude: 1, longitude: 1 }, { fetchImpl }), { name: 'AbortError' });
  });
});

describe('toPlace', () => {
  it('builds the region from whatever is available', () => {
    assert.equal(toPlace({ id: 1, name: 'X', latitude: 0, longitude: 0, country: 'Perú' }).region, 'Perú');
  });
});
