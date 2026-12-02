<h1 align="center">Meteo</h1>

<p align="center">
  Weather for any city, your location or a pair of coordinates, built with vanilla JavaScript modules and the free <a href="https://open-meteo.com">Open-Meteo</a> API.<br>
  <a href="https://darkatov.github.io/wheather-api/"><strong>Live demo »</strong></a>
</p>

<p align="center">
  <a href="https://github.com/DARKATOV/wheather-api/actions/workflows/ci.yml"><img src="https://github.com/DARKATOV/wheather-api/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/JavaScript-ES2024%20modules-F7DF1E?logo=javascript&logoColor=000" alt="JavaScript modules">
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f" alt="No runtime dependencies">
  <img src="https://img.shields.io/badge/tests-node%3Atest%20%2B%20Playwright-45ba4b?logo=playwright" alt="Tests">
</p>

| Now | Desktop | Next 7 days |
|:---:|:---:|:---:|
| <img src="docs/screenshots/mobile-now.webp" width="220" alt="Current conditions on a phone"> | <img src="docs/screenshots/desktop-forecast.webp" width="420" alt="Desktop view with the hourly and daily forecast"> | <img src="docs/screenshots/mobile-week.webp" width="220" alt="Hourly strip and 7-day forecast on a phone"> |

## Features

- **Three ways to search**, as in the first version: city search with suggestions, *Mi ubicación* (Geolocation API) and latitude/longitude.
- **Current conditions**: temperature, feels-like, humidity, wind speed and direction, UV index and level, clouds, pressure and precipitation.
- **Forecast**: the next 24 hours and 7 days with rain probability and min/max range bars on a shared weekly scale.
- **°C / °F**, recent places and the last place remembered per visitor.
- **Shareable links**: the URL always reopens the place on screen (`?lat=…&lon=…&name=…`).
- **Sky that follows the weather**: the background changes with conditions and day or night; icons are inline SVG.
- **Accessible**: WAI-ARIA combobox with keyboard navigation, labelled forecast rows, live status messages, visible focus, reduced motion.
- **No API keys and no runtime dependencies**: plain ES modules served as static files.

## Architecture

```text
index.html            Page shell and templates
styles.css            Glass UI, sky gradients, responsive layout
src/
├── main.js           UI wiring: search combobox, location, coordinates, rendering
├── api.js            Open-Meteo forecast and geocoding client (ApiError, AbortSignal)
├── forecast.js       Response → view model (next 24 h, 7 days, shared range scale)
├── weather-codes.js  WMO weather codes → Spanish label and icon kind
├── icons.js          Inline SVG icons built with DOM APIs
├── format.js         es-ES numbers, local times, compass points, UV levels
├── validate.js       Coordinate parsing and validation
├── share.js          Shareable URL ⇄ place
└── store.js          Preferences in localStorage, safe when storage is blocked
```

Open-Meteo returns times in the place's own time zone without an offset, so `format.js` reads and prints them as UTC: Tokyo shows Tokyo time even when you browse from Galicia.

## Getting started

```bash
npm install
npm start               # http://localhost:8080
```

There is no build step: `index.html` loads `src/main.js` as an ES module, so any static server works.

## Tests

```bash
npm run lint            # ESLint 10
npm test                # 43 unit tests (node:test)
npm run test:e2e        # Playwright on desktop and mobile, Open-Meteo mocked
```

CI runs all three on every pull request.

## History

First written in 2021 while learning to consume APIs: one script with a Weatherbit key in the code, `alert()` validation and a longitude check that rejected every place west of Greenwich. Rewritten in 2026 as a tested, accessible, key-free app.

Weather data by [Open-Meteo.com](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

---

Made by **Ato Pérez** · [atoperez.dev](https://atoperez.dev) · [Ato Labs](https://atolabsofficial.com)
