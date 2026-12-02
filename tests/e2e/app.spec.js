import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

const forecast = JSON.parse(readFileSync(new URL('../fixtures/forecast-santiago.json', import.meta.url)));
const geocode = JSON.parse(readFileSync(new URL('../fixtures/geocode-madrid.json', import.meta.url)));

/** Mocks Open-Meteo; returns the list of forecast URLs requested. */
async function mockApi(page, { failForecast = false } = {}) {
  const requests = [];
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://api.open-meteo.com/**', (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    if (failForecast) return route.fulfill({ status: 500, json: { error: true, reason: 'Servicio no disponible' } });
    const body = structuredClone(forecast);
    if (url.searchParams.get('temperature_unit') === 'fahrenheit') body.current.temperature_2m = 52.9;
    if (Number(url.searchParams.get('latitude')) < 41) body.current.weather_code = 0;
    return route.fulfill({ json: body });
  });
  await page.route('https://geocoding-api.open-meteo.com/**', (route) => route.fulfill({ json: geocode }));
  return requests;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
});

test('shows Santiago de Compostela by default', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Santiago de Compostela');
  await expect(page.locator('#now-temp')).toHaveText('12°');
  await expect(page.locator('#now-desc')).toHaveText('Lluvia débil');
  await expect(page.locator('#m-wind')).toHaveText('18 km/h SO');
  await expect(page.locator('#hours-list li')).toHaveCount(24);
  await expect(page.locator('#hours-list li').first()).toContainText('Ahora');
  await expect(page.locator('#days-list li')).toHaveCount(7);
  await expect(page.locator('body')).toHaveAttribute('data-sky', 'rain-day');
});

test('searches a city with the keyboard', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'Buscar una ciudad' });
  await search.fill('Madrid');
  await expect(page.getByRole('option')).toHaveCount(3);
  await search.press('ArrowDown');
  await expect(search).toHaveAttribute('aria-activedescendant', 'suggestion-0');
  await search.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madrid');
  await expect(page.locator('#place-region')).toHaveText('Comunidad de Madrid, España');
  await expect(page).toHaveURL(/lat=40\.4165&lon=-3\.7026&name=Madrid/);
  await expect(page.locator('body')).toHaveAttribute('data-sky', 'clear-day');
});

test('remembers recent places', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await page.getByRole('combobox').fill('Madrid');
  await page.getByRole('option').nth(1).click();
  await expect(page.locator('#place-region')).toHaveText('Texas, Estados Unidos');
  await page.getByRole('combobox').fill('Madrid');
  await page.getByRole('option').first().click();
  const recent = page.getByRole('navigation', { name: 'Ubicaciones recientes' });
  await expect(recent.getByRole('button', { name: 'Madrid' })).toHaveCount(1);
  await recent.getByRole('button', { name: 'Madrid' }).click();
  await expect(page.locator('#place-region')).toHaveText('Texas, Estados Unidos');
});

test('switches to Fahrenheit', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/');
  await expect(page.locator('#now-temp')).toHaveText('12°');
  await page.getByRole('button', { name: '°F' }).click();
  await expect(page.locator('#now-temp')).toHaveText('53°');
  await expect(page.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true');
  expect(requests.at(-1).searchParams.get('temperature_unit')).toBe('fahrenheit');
});

test('validates coordinates before loading them', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await page.getByText('Coordenadas', { exact: true }).click();
  await page.getByLabel('Latitud').fill('100');
  await page.getByLabel('Longitud').fill('-8,54');
  await page.getByRole('button', { name: 'Ver el tiempo' }).click();
  await expect(page.getByRole('alert')).toHaveText('La latitud va de −90 a 90.');
  await expect(page.getByLabel('Latitud')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Latitud').fill('42,88');
  await page.getByRole('button', { name: 'Ver el tiempo' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coordenadas');
  await expect(page.locator('#place-region')).toHaveText('42,88° N · 8,54° O');
});

test('uses the browser location', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 42.9035, longitude: -8.6502 });
  await mockApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mi ubicación' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu ubicación');
  await expect(page.locator('#place-region')).toHaveText('42,9° N · 8,65° O');
});

test('opens a shared link', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lat=42.9035&lon=-8.6502&name=Ames&region=Galicia%2C%20Espa%C3%B1a');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ames');
  await expect(page.locator('#place-region')).toHaveText('Galicia, España');
});

test('explains when the forecast cannot be loaded', async ({ page }) => {
  await mockApi(page, { failForecast: true });
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Servicio no disponible');
  await expect(page.locator('#now')).toBeHidden();
});

test('never scrolls sideways', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.locator('#days-list li')).toHaveCount(7);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
