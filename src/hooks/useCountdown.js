import { useState, useEffect } from 'react';

const formatterCache = new Map();

function getFormatters(timezone) {
  const key = timezone || 'UTC';
  if (formatterCache.has(key)) return formatterCache.get(key);

  const build = (tz) => ({
    time: new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }),
    date: new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
    hour: new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      hour12: false,
    }),
  });

  let bundle;
  try {
    bundle = build(key);
  } catch {
    bundle = build('UTC');
  }

  formatterCache.set(key, bundle);
  return bundle;
}

function getDayPhase(hour24) {
  if (hour24 >= 0 && hour24 < 5) return 'Late Night';
  if (hour24 >= 5 && hour24 < 12) return 'Morning';
  if (hour24 >= 12 && hour24 < 14) return 'Noon';
  if (hour24 >= 14 && hour24 < 17) return 'Afternoon';
  if (hour24 >= 17 && hour24 < 21) return 'Evening';
  return 'Night';
}

function computeCountdown(targetIso, timezone) {
  const now = new Date();
  const targetMs = new Date(targetIso).getTime();
  const formatters = getFormatters(timezone);

  let localTime = '--:--:--';
  let localDateDay = 'Dec 31';
  let dayPhase = 'Night';

  try {
    localTime = formatters.time.format(now);
    localDateDay = formatters.date.format(now);
    const parsedHour = parseInt(formatters.hour.format(now), 10);
    const hour24 = Number.isFinite(parsedHour) ? parsedHour % 24 : 0;
    dayPhase = getDayPhase(hour24);
  } catch {}

  if (!Number.isFinite(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isCelebrated: false,
      localTime,
      localDateDay,
      dayPhase,
    };
  }

  const diff = targetMs - now.getTime();
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isCelebrated: true,
      localTime,
      localDateDay,
      dayPhase,
    };
  }

  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    isCelebrated: false,
    localTime,
    localDateDay,
    dayPhase,
  };
}

export function useCountdown(targetIso, timezone) {
  const [state, setState] = useState(() => computeCountdown(targetIso, timezone));

  useEffect(() => {
    const sync = () => setState(computeCountdown(targetIso, timezone));
    sync();

    const id = setInterval(sync, 1000);
    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) sync();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }

    return () => {
      clearInterval(id);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [targetIso, timezone]);

  return state;
}