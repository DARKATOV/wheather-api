import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { placeFromSearch, searchForPlace } from '../../src/share.js';

describe('share links', () => {
  it('round-trips a place', () => {
    const place = { name: 'Ames', region: 'Galicia, España', latitude: 42.9035, longitude: -8.6502 };
    assert.deepEqual(placeFromSearch(searchForPlace(place)), place);
  });

  it('rejects missing or out of range coordinates', () => {
    assert.equal(placeFromSearch(''), null);
    assert.equal(placeFromSearch('?lat=10'), null);
    assert.equal(placeFromSearch('?lat=abc&lon=1'), null);
    assert.equal(placeFromSearch('?lat=95&lon=1'), null);
  });

  it('names unnamed places and caps long names', () => {
    assert.equal(placeFromSearch('?lat=1&lon=2').name, 'Ubicación compartida');
    assert.equal(placeFromSearch(`?lat=1&lon=2&name=${'x'.repeat(200)}`).name.length, 80);
  });
});
