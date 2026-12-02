import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  compassPoint,
  formatCoordinates,
  formatDateTime,
  formatDay,
  formatHour,
  formatNumber,
  formatTemperature,
  formatWeekday,
  parseLocalTime,
  uvLevel,
} from '../../src/format.js';

describe('numbers', () => {
  it('uses Spanish separators and a typographic minus', () => {
    assert.equal(formatNumber(1012.6), '1013');
    assert.equal(formatNumber(10126.4), '10.126');
    assert.equal(formatNumber(-3.25, 1), '−3,3');
    assert.equal(formatNumber(null), '–');
  });

  it('never shows negative zero', () => {
    assert.equal(formatTemperature(-0.3), '0°');
  });

  it('rounds temperatures', () => {
    assert.equal(formatTemperature(11.6), '12°');
  });
});

describe('compassPoint', () => {
  it('maps degrees to the nearest of 8 points', () => {
    assert.deepEqual(compassPoint(0), { short: 'N', long: 'norte' });
    assert.equal(compassPoint(235).short, 'SO');
    assert.equal(compassPoint(270).short, 'O');
    assert.equal(compassPoint(359).short, 'N');
    assert.equal(compassPoint(-45).short, 'NO');
  });
});

describe('uvLevel', () => {
  it('follows the WHO scale', () => {
    assert.equal(uvLevel(0.8), 'Bajo');
    assert.equal(uvLevel(3), 'Moderado');
    assert.equal(uvLevel(7), 'Alto');
    assert.equal(uvLevel(10), 'Muy alto');
    assert.equal(uvLevel(11), 'Extremo');
  });
});

describe('formatCoordinates', () => {
  it('uses hemispheres instead of signs', () => {
    assert.equal(formatCoordinates(42.8805, -8.5457), '42,88° N · 8,55° O');
    assert.equal(formatCoordinates(-33.45, 151.2), '33,45° S · 151,2° E');
  });
});

describe('local times', () => {
  it('keeps the place local time whatever the browser time zone is', () => {
    assert.equal(parseLocalTime('2026-12-02T15:00').toISOString(), '2026-12-02T15:00:00.000Z');
    assert.equal(formatHour('2026-12-02T07:00'), '07:00');
  });

  it('formats dates in Spanish', () => {
    assert.equal(formatDateTime('2026-12-02T15:00'), 'Miércoles, 2 de diciembre, 15:00');
    assert.equal(formatWeekday('2026-12-05'), 'Sáb');
    assert.equal(formatDay('2026-12-06'), 'Domingo, 6 de diciembre');
  });
});
