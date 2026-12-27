import { useState, useEffect } from 'react';

export function useCountdown(targetIso, timezone) {
  const calculate = () => {
    const now = new Date();
    const target = new Date(targetIso);
    const diff = target - now;

    const localTime = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);

    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isCelebrated: true, localTime };
    }

    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / 1000 / 60) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      isCelebrated: false,
      localTime,
    };
  };

  const [timeLeft, setTimeLeft] = useState(calculate);

  useEffect(() => {
    setTimeLeft(calculate());
    const timer = setInterval(() => setTimeLeft(calculate()), 1000);
    return () => clearInterval(timer);
  }, [targetIso, timezone]);

  return timeLeft;
}