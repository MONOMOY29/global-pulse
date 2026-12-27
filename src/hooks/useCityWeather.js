import { useState, useEffect } from 'react';

const CITY_COORDS = {
  auckland: { lat: -36.8485, lon: 174.7633 },
  sydney: { lat: -33.8688, lon: 151.2093 },
  tokyo: { lat: 35.6762, lon: 139.6503 },
  india: { lat: 22.5726, lon: 88.3639 },
  dubai: { lat: 25.2048, lon: 55.2708 },
  london: { lat: 51.5072, lon: -0.1276 },
  rio: { lat: -22.9068, lon: -43.1729 },
  nyc: { lat: 40.7128, lon: -74.006 },
};

function mapWeatherCode(code) {
  if (code === 0) return { mode: 'clear', label: 'Clear' };
  if ([1, 2, 3].includes(code)) return { mode: 'mist', label: 'Partly Cloudy' };
  if ([45, 48].includes(code)) return { mode: 'mist', label: 'Foggy' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { mode: 'rain', label: 'Rainy' };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { mode: 'snow', label: 'Snowy' };
  if ([95, 96, 99].includes(code)) return { mode: 'rain', label: 'Stormy' };
  return { mode: 'clear', label: 'Clear' };
}

export function useCityWeather(cityId) {
  const [weather, setWeather] = useState({
    temp: null,
    mode: 'clear',
    label: 'Loading',
  });

  useEffect(() => {
    const coords = CITY_COORDS[cityId] || CITY_COORDS.india;
    let cancelled = false;

    async function load() {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}` +
          `&longitude=${coords.lon}&current=temperature_2m,weather_code`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();
        const current = data?.current;
        if (!current || cancelled) return;

        const mapped = mapWeatherCode(current.weather_code);
        setWeather({
          temp: Math.round(current.temperature_2m),
          mode: mapped.mode,
          label: mapped.label,
        });
      } catch {
        if (!cancelled) {
          setWeather((prev) => ({
            temp: prev.temp,
            mode: prev.mode || 'clear',
            label: prev.temp !== null ? prev.label : 'Live Sky',
          }));
        }
      }
    }

    load();
    const interval = setInterval(load, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [cityId]);

  return weather;
}