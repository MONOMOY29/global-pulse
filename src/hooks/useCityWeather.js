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

const CACHE_PREFIX = 'gp_weather_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4500;
const HOVER_DEBOUNCE_MS = 220;

const memoryCache = new Map();
const pendingRequests = new Map();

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

function readCache(cityKey) {
  const inMem = memoryCache.get(cityKey);
  if (inMem) return inMem;

  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${cityKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && typeof parsed.ts === 'number') {
      memoryCache.set(cityKey, parsed);
      return parsed;
    }
  } catch {}
  return null;
}

function writeCache(cityKey, data) {
  const entry = { data, ts: Date.now() };
  memoryCache.set(cityKey, entry);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`${CACHE_PREFIX}${cityKey}`, JSON.stringify(entry));
    }
  } catch {}
  return entry;
}

async function fetchCityWeather(cityKey) {
  if (pendingRequests.has(cityKey)) {
    return pendingRequests.get(cityKey);
  }

  const coords = CITY_COORDS[cityKey] || CITY_COORDS.india;
  const promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}` +
        `&longitude=${coords.lon}&current=temperature_2m,weather_code`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      const current = json?.current;
      const rawTemp = current?.temperature_2m;
      if (!current || !Number.isFinite(rawTemp)) {
        throw new Error('Invalid weather payload');
      }

      const mapped = mapWeatherCode(current.weather_code);
      const nextWeather = {
        temp: Math.round(rawTemp),
        mode: mapped.mode,
        label: mapped.label,
      };
      writeCache(cityKey, nextWeather);
      return nextWeather;
    } finally {
      clearTimeout(timer);
      pendingRequests.delete(cityKey);
    }
  })();

  pendingRequests.set(cityKey, promise);
  return promise;
}

export function useCityWeather(cityId) {
  const cityKey = CITY_COORDS[cityId] ? cityId : 'india';

  const [weather, setWeather] = useState(() => {
    const cached = readCache(cityKey);
    return cached?.data || { temp: null, mode: 'clear', label: 'Live Sky' };
  });

  useEffect(() => {
    let cancelled = false;
    const cached = readCache(cityKey);

    if (cached?.data) {
      setWeather(cached.data);
      if (Date.now() - cached.ts < CACHE_TTL_MS) {
        return () => {
          cancelled = true;
        };
      }
    }

    const load = async () => {
      try {
        const fresh = await fetchCityWeather(cityKey);
        if (!cancelled && fresh) {
          setWeather(fresh);
        }
      } catch {
        if (!cancelled) {
          const fallback = readCache(cityKey)?.data;
          setWeather(fallback || { temp: null, mode: 'clear', label: 'Live Sky' });
        }
      }
    };

    const debounceId = setTimeout(load, cached?.data ? 0 : HOVER_DEBOUNCE_MS);
    const intervalId = setInterval(load, CACHE_TTL_MS);

    return () => {
      cancelled = true;
      clearTimeout(debounceId);
      clearInterval(intervalId);
    };
  }, [cityKey]);

  return weather;
}