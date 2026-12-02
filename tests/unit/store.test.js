import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createStore, MAX_RECENT, withRecent } from '../../src/store.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), data };
}

const place = (name, latitude = 1, longitude = 1) => ({ name, region: '', latitude, longitude });

describe('createStore', () => {
  it('starts with defaults', () => {
    assert.deepEqual(createStore(memoryStorage()).get(), { units: 'metric', last: null, recent: [] });
  });

  it('persists updates', () => {
    const storage = memoryStorage();
    createStore(storage).update({ units: 'imperial' });
    assert.equal(createStore(storage).get().units, 'imperial');
  });

  it('ignores corrupt or unexpected data', () => {
    const storage = memoryStorage({ 'meteo:v1': '{"units":"kelvin","last":{"name":1},"recent":[null,{"name":"A","latitude":1,"longitude":2}]}' });
    assert.deepEqual(createStore(storage).get(), {
      units: 'metric',
      last: null,
      recent: [{ name: 'A', latitude: 1, longitude: 2 }],
    });
    assert.deepEqual(createStore(memoryStorage({ 'meteo:v1': 'not json' })).get().recent, []);
  });

  it('works without storage at all', () => {
    const store = createStore(null);
    assert.equal(store.update({ units: 'imperial' }).units, 'imperial');
  });

  it('survives a storage that throws', () => {
    const storage = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('quota');
      },
    };
    const store = createStore(storage);
    assert.equal(store.update({ units: 'imperial' }).units, 'imperial');
  });
});

describe('withRecent', () => {
  it('puts the newest first without duplicates', () => {
    const recent = withRecent([place('A', 1, 1), place('B', 2, 2)], place('A again', 1.0001, 1));
    assert.deepEqual(recent.map((p) => p.name), ['A again', 'B']);
  });

  it('keeps at most MAX_RECENT places', () => {
    let recent = [];
    for (let i = 0; i < 10; i++) recent = withRecent(recent, place(String(i), i, i));
    assert.equal(recent.length, MAX_RECENT);
    assert.equal(recent[0].name, '9');
  });
});
