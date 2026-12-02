import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { HOURS_AHEAD, toForecastView } from '../../src/forecast.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/forecast-santiago.json', import.meta.url)));

describe('toForecastView', () => {
  const view = toForecastView(fixture);

  it('starts the hourly strip at the current local hour', () => {
    assert.equal(view.hours.length, HOURS_AHEAD);
    assert.equal(view.hours[0].time, '2026-12-02T15:00');
    assert.equal(view.hours[0].isNow, true);
    assert.equal(view.hours[1].isNow, false);
  });

  it('rounds a current time inside the hour down', () => {
    const data = structuredClone(fixture);
    data.current.time = '2026-12-02T15:45';
    assert.equal(toForecastView(data).hours[0].time, '2026-12-02T15:00');
  });

  it('describes each hour', () => {
    const hour = view.hours[0];
    assert.equal(typeof hour.temperature, 'number');
    assert.ok(hour.weather.label);
    assert.equal(typeof hour.isDay, 'boolean');
  });

  it('builds seven days sharing one temperature scale', () => {
    assert.equal(view.days.length, 7);
    assert.equal(view.days[0].isToday, true);
    assert.equal(view.weekMin, 0.4);
    assert.equal(view.weekMax, 15.6);
    for (const day of view.days) {
      assert.ok(day.rangeStart >= 0 && day.rangeStart <= day.rangeEnd && day.rangeEnd <= 1);
    }
    const coldest = view.days.find((d) => d.min === view.weekMin);
    assert.equal(coldest.rangeStart, 0);
  });

  it('exposes today for the high/low summary', () => {
    assert.equal(view.today.max, 13.2);
    assert.equal(view.today.min, 7.1);
  });
});
