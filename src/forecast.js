import { describeWeather } from './weather-codes.js';

/** Number of hourly slots shown after the current hour. */
export const HOURS_AHEAD = 24;

/**
 * Turns an Open-Meteo response into what the page renders.
 * Hours start at the current local hour; days include the week's
 * minimum and maximum so every range bar shares the same scale.
 */
export function toForecastView(data) {
  const { current, hourly, daily } = data;
  const currentHour = `${current.time.slice(0, 13)}:00`;
  let start = hourly.time.findIndex((time) => time >= currentHour);
  if (start === -1) start = 0;

  const hours = hourly.time.slice(start, start + HOURS_AHEAD).map((time, offset) => {
    const i = start + offset;
    const isDay = hourly.is_day[i] === 1;
    return {
      time,
      isNow: offset === 0,
      temperature: hourly.temperature_2m[i],
      precipitationProbability: hourly.precipitation_probability[i] ?? 0,
      isDay,
      weather: describeWeather(hourly.weather_code[i]),
    };
  });

  const days = daily.time.map((time, i) => ({
    time,
    isToday: i === 0,
    min: daily.temperature_2m_min[i],
    max: daily.temperature_2m_max[i],
    precipitationProbability: daily.precipitation_probability_max[i] ?? 0,
    precipitationSum: daily.precipitation_sum[i] ?? 0,
    uvMax: daily.uv_index_max[i],
    sunrise: daily.sunrise[i],
    sunset: daily.sunset[i],
    weather: describeWeather(daily.weather_code[i]),
  }));

  const weekMin = Math.min(...days.map((d) => d.min));
  const weekMax = Math.max(...days.map((d) => d.max));
  const span = weekMax - weekMin || 1;
  for (const day of days) {
    day.rangeStart = (day.min - weekMin) / span;
    day.rangeEnd = (day.max - weekMin) / span;
  }

  return { hours, days, weekMin, weekMax, today: days[0] ?? null };
}
