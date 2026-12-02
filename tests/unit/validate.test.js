import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseCoordinate, validateCoordinates } from '../../src/validate.js';

describe('parseCoordinate', () => {
  it('accepts dots, commas and minus signs', () => {
    assert.equal(parseCoordinate('42.88'), 42.88);
    assert.equal(parseCoordinate(' 42,88 '), 42.88);
    assert.equal(parseCoordinate('-8,54'), -8.54);
    assert.equal(parseCoordinate('−8.54'), -8.54);
    assert.equal(parseCoordinate('+10'), 10);
  });

  it('rejects anything else', () => {
    for (const value of ['', 'abc', '1e5', '4..2', '12,3,4']) {
      assert.ok(Number.isNaN(parseCoordinate(value)), value);
    }
  });
});

describe('validateCoordinates', () => {
  it('accepts negative longitudes (v1 rejected all of Galicia)', () => {
    assert.deepEqual(validateCoordinates('42,88', '-8,54'), { ok: true, latitude: 42.88, longitude: -8.54 });
  });

  it('checks ranges', () => {
    assert.equal(validateCoordinates('91', '0').field, 'latitude');
    assert.equal(validateCoordinates('0', '-181').field, 'longitude');
    assert.equal(validateCoordinates('90', '180').ok, true);
  });

  it('reports which field is not a number', () => {
    assert.deepEqual(validateCoordinates('x', '1'), {
      ok: false,
      field: 'latitude',
      message: 'Escribe la latitud como número, por ejemplo 42,88.',
    });
    assert.equal(validateCoordinates('1', '').field, 'longitude');
  });
});
