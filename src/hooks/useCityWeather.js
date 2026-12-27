import { useState, useEffect } from 'react';

const CITY_COORDS = {
  auckland: { lat: -36.8485, lon: 174.7633 },
  sydney: { lat: -33.8688, lon: 151.2093 },
  tokyo: { lat: 35.6762, lon: 139.6503 },
  india: { lat: 22.5726, lon: 88.3639 }, // Kolkata hub
  dubai: { lat: 25.2048, lon: 55.2708 },
  london: { lat: 51.5072, lon: -0.1276 },
  rio: { lat: -22.9068, lon: -43.1729 },
  nyc: { lat: 40.7128, lon: -74.006 },
};

function mapWeatherCode(code = 0) {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', mode: 'snow' };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { label: 'Rain', mode: 'rain' };
  if ([95, 96, 99].includes(code)) return { label: 'Storm', mode: 'rain' };
  if ([45, 48].includes(code)) return { label: 'Mist', mode: 'mist' };
  return { label: 'Clear Night', mode: 'clear' };
}

export function useCityWeather(stopId) {
  const [weather, setWeather] = useState({
    temp: null,
    label: 'Clear Night',
    mode: 'clear',
    loading: true,
  });

  useEffect(() => {
    const coords = CITY_COORDS[stopId] || CITY_COORDS.india;
    const controller = new AbortController();

    async function load() {
      setWeather((w) => ({ ...w, loading: true }));
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code`;
        const res = await fetch(url, { signal: controller.signal });
        const data = await res.json();
        const temp = Math.round(data?.current?.temperature_2m ?? 22);
        const mapped = mapWeatherCode(data?.current?.weather_code);
        setWeather({ temp, ...mapped, loading: false });
      } catch {
        if (!controller.signal.aborted) {
          setWeather({ temp: null, label: 'Clear Night', mode: 'clear', loading: false });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [stopId]);

  return weather;
}