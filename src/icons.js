/**
 * Inline SVG weather icons drawn in a 64×64 box. Built with DOM APIs from
 * constant shapes, so no external text ever reaches innerHTML.
 */
const NS = 'http://www.w3.org/2000/svg';

const SUN = '#FFC53D';
const MOON = '#E9E4FF';
const CLOUD = '#E6EBF2';
const CLOUD_DARK = '#8E99AB';
const RAIN = '#5AB0FF';
const BOLT = '#FFD43B';

const cloudPath = 'M20 46h26a11 11 0 0 0 0-22 15 15 0 0 0-28.6 4.6A9 9 0 0 0 20 46z';

function el(name, attrs) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function sun(cx, cy, r) {
  const g = el('g', { class: 'icon-sun' });
  g.append(el('circle', { cx, cy, r, fill: SUN }));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.append(
      el('line', {
        x1: cx + Math.cos(a) * (r + 4),
        y1: cy + Math.sin(a) * (r + 4),
        x2: cx + Math.cos(a) * (r + 9),
        y2: cy + Math.sin(a) * (r + 9),
        stroke: SUN,
        'stroke-width': 3.5,
        'stroke-linecap': 'round',
      }),
    );
  }
  return g;
}

function moon(cx, cy, r) {
  return el('path', {
    d: `M${cx + r * 0.35} ${cy - r} a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.55} a${r * 0.8} ${r * 0.8} 0 0 1 -${r * 0.65} -${r * 1.55}z`,
    fill: MOON,
  });
}

function cloud(color = CLOUD, dx = 0, dy = 0) {
  return el('path', { d: cloudPath, fill: color, transform: `translate(${dx} ${dy})` });
}

function drops(color, count, length) {
  const g = el('g', { stroke: color, 'stroke-width': 3.5, 'stroke-linecap': 'round' });
  for (let i = 0; i < count; i++) {
    const x = 22 + i * (24 / Math.max(count - 1, 1));
    g.append(el('line', { x1: x, y1: 51, x2: x - 3, y2: 51 + length }));
  }
  return g;
}

function flakes() {
  const g = el('g', { fill: '#FFFFFF' });
  for (const [x, y] of [[22, 54], [32, 58], [42, 54]]) g.append(el('circle', { cx: x, cy: y, r: 3 }));
  return g;
}

function fog() {
  const g = el('g', { stroke: CLOUD, 'stroke-width': 4, 'stroke-linecap': 'round' });
  for (const [y, x1, x2] of [[24, 14, 50], [34, 10, 54], [44, 16, 48]]) g.append(el('line', { x1, y1: y, x2, y2: y }));
  return g;
}

/**
 * @param {string} kind one of weather-codes KINDS
 * @param {boolean} isDay
 * @param {string} label accessible name; pass '' for decorative icons
 */
export function weatherIcon(kind, isDay = true, label = '') {
  const svg = el('svg', { viewBox: '0 0 64 64', class: `weather-icon is-${kind}` });
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  const celestial = (cx, cy, r) => (isDay ? sun(cx, cy, r) : moon(cx, cy, r));
  switch (kind) {
    case 'clear':
      svg.append(celestial(32, 32, 13));
      break;
    case 'partly':
      svg.append(celestial(24, 22, 10), cloud(CLOUD, 4, 4));
      break;
    case 'cloudy':
      svg.append(cloud(CLOUD_DARK, -6, -6), cloud(CLOUD, 2, 2));
      break;
    case 'fog':
      svg.append(fog());
      break;
    case 'drizzle':
      svg.append(cloud(CLOUD, 0, -4), drops(RAIN, 3, 4));
      break;
    case 'rain':
      svg.append(cloud(CLOUD, 0, -4), drops(RAIN, 3, 9));
      break;
    case 'snow':
      svg.append(cloud(CLOUD, 0, -4), flakes());
      break;
    case 'storm':
      svg.append(
        cloud(CLOUD_DARK, 0, -4),
        el('path', { d: 'M34 40l-8 12h7l-3 10 11-14h-7l4-8z', fill: BOLT }),
      );
      break;
    default:
      svg.append(cloud());
  }
  return svg;
}
