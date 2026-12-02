import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeWeather, KINDS, KNOWN_CODES } from '../../src/weather-codes.js';

describe('describeWeather', () => {
  it('covers every WMO code used by Open-Meteo', () => {
    assert.equal(KNOWN_CODES.length, 28);
    for (const code of KNOWN_CODES) {
      const weather = describeWeather(code);
      assert.ok(weather.label.length > 0);
      assert.ok(KINDS.includes(weather.kind), `${code} → ${weather.kind}`);
    }
  });

  it('describes common codes in Spanish', () => {
    assert.deepEqual(describeWeather(0), { code: 0, label: 'Despejado', kind: 'clear' });
    assert.equal(describeWeather(61).label, 'Lluvia débil');
    assert.equal(describeWeather(95).kind, 'storm');
  });

  it('falls back for unknown codes', () => {
    assert.deepEqual(describeWeather(42), { code: 42, label: 'Desconocido', kind: 'cloudy' });
  });
});
