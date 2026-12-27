import { useState, useEffect } from 'react';

function getDayPhase(hour24) {
  if (hour24 >= 0 && hour24 < 5) return 'Late Night';
  if (hour24 >= 5 && hour24 < 12) return 'Morning';
  if (hour24 >= 12 && hour24 < 14) return 'Noon';
  if (hour24 >= 14 && hour24 < 17) return 'Afternoon';
  if (hour24 >= 17 && hour24 < 21) return 'Evening';
  return 'Night';
}

export function useCountdown(targetIso, timezone) {
  const compute = () => {
    const now = new Date();
    const target = new Date(targetIso);
    const diff = target.getTime() - now.getTime();

    const localTime = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);

    const localDateDay = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(now);

    const hour24 = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        hour12: false,
      }).format(now)
    );

    const dayPhase = getDayPhase(hour24 % 24);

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
  };

  const [state, setState] = useState(compute);

  useEffect(() => {
    setState(compute());
    const id = setInterval(() => setState(compute()), 1000);
    return () => clearInterval(id);
  }, [targetIso, timezone]);

  return state;
}