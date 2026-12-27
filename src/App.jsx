import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Clock,
  Share2,
  Check,
  Tv,
  MapPin,
  ExternalLink,
  Music,
  CloudSnow,
  CloudRain,
  CloudFog,
  Moon,
  Sun,
  Sunset,
  Bell,
  BellRing,
  Radio,
  Film,
} from 'lucide-react';
import eventsData from './data/events.json';
import { useCountdown } from './hooks/useCountdown';
import { useCityWeather } from './hooks/useCityWeather';
import { MoodSynth, MOOD_OPTIONS } from './utils/moodAudio';

const CHRONOLOGICAL_ORDER = ['auckland', 'sydney', 'tokyo', 'india', 'dubai', 'london', 'rio', 'nyc'];

const STOP_VIBES = {
  auckland: { primary: '#00d4ff', secondary: '#6366f1', deep: '#050b24' },
  sydney: { primary: '#ff7b00', secondary: '#ff2a85', deep: '#1b0818' },
  tokyo: { primary: '#ff2e93', secondary: '#7c3aed', deep: '#140624' },
  india: { primary: '#ff7a00', secondary: '#10b981', deep: '#061a14' },
  dubai: { primary: '#fbbf24', secondary: '#db2777', deep: '#1d0916' },
  london: { primary: '#3b82f6', secondary: '#e11d48', deep: '#091026' },
  rio: { primary: '#00e676', secondary: '#ffea00', deep: '#041d14' },
  nyc: { primary: '#c026d3', secondary: '#06b6d4', deep: '#120624' },
};

const MOOD_LIGHTING = {
  chill_jolly: {
    auroraDuration: 18,
    waveDuration: 14,
    pulseOpacity: [0.35, 0.58, 0.35],
    tint: 'rgba(253, 224, 71, 0.08)',
  },
  funk_party: {
    auroraDuration: 8.5,
    waveDuration: 6.5,
    pulseOpacity: [0.45, 0.88, 0.45],
    tint: 'rgba(236, 72, 153, 0.13)',
  },
  calm_energy: {
    auroraDuration: 12.5,
    waveDuration: 9.5,
    pulseOpacity: [0.38, 0.72, 0.38],
    tint: 'rgba(56, 189, 248, 0.1)',
  },
  crazy_nye: {
    auroraDuration: 5.5,
    waveDuration: 4.2,
    pulseOpacity: [0.5, 0.96, 0.5],
    tint: 'rgba(168, 85, 247, 0.16)',
  },
};

const CITY_HIGHLIGHTS = {
  india: [
    {
      title: 'Park Street Winter Carnival',
      tag: 'Kolkata Highlight',
      image: 'https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Marine Drive Midnight Lights',
      tag: 'Mumbai Highlight',
      image: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'India Gate New Year Glow',
      tag: 'New Delhi Highlight',
      image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80',
    },
  ],
  auckland: [
    {
      title: 'Sky Tower Laser & Pyrotechnics',
      tag: 'First Major Midnight',
      image: 'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Waitemata Harbour Sailboats',
      tag: 'Harbour Rewind',
      image: 'https://images.unsplash.com/photo-1578912996078-305d92249aa6?auto=format&fit=crop&w=900&q=80',
    },
  ],
  sydney: [
    {
      title: 'Harbour Bridge Cascade Finale',
      tag: 'Sydney Rewind',
      image: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Opera House Sails Illumination',
      tag: 'Iconic Moment',
      image: 'https://images.unsplash.com/photo-1523428096881-5bd79d043006?auto=format&fit=crop&w=900&q=80',
    },
  ],
  tokyo: [
    {
      title: 'Shibuya Crossing Neon Countdown',
      tag: 'Tokyo Rewind',
      image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Tokyo Tower Midnight Horizon',
      tag: 'Winter Lights',
      image: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=900&q=80',
    },
  ],
  dubai: [
    {
      title: 'Burj Khalifa LED & Laser Symphony',
      tag: 'Dubai Rewind',
      image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Downtown Fountain Finale',
      tag: 'Skyline Gold',
      image: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=900&q=80',
    },
  ],
  london: [
    {
      title: 'London Eye & Thames Fireworks',
      tag: 'London Rewind',
      image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Big Ben Midnight Chimes',
      tag: 'UTC+0 Heritage',
      image: 'https://images.unsplash.com/photo-1529655683826-aba9b3e77383?auto=format&fit=crop&w=900&q=80',
    },
  ],
  rio: [
    {
      title: 'Copacabana Beach White-Wave Party',
      tag: 'Rio Rewind',
      image: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Sugarloaf & Guanabara Fireworks',
      tag: 'Summer Midnight',
      image: 'https://images.unsplash.com/photo-1516306580123-e6e52b1b7b5f?auto=format&fit=crop&w=900&q=80',
    },
  ],
  nyc: [
    {
      title: 'Times Square Waterford Ball Drop',
      tag: 'NYC Rewind',
      image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?auto=format&fit=crop&w=900&q=80',
    },
    {
      title: 'Manhattan Confetti Blizzard',
      tag: 'Midnight Finale',
      image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80',
    },
  ],
};

function AmbientParticles({ primary, secondary, durationScale = 1 }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.7) % 100}%`,
        size: 3 + (i % 4),
        duration: (8 + (i % 7) * 1.8) * durationScale,
        delay: (i % 6) * 1.1,
        color: i % 2 === 0 ? primary : secondary,
      })),
    [primary, secondary, durationScale]
  );

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: '105vh', opacity: 0 }}
          animate={{
            y: '-10vh',
            opacity: [0, 0.85, 0.45, 0],
            x: [0, p.id % 2 === 0 ? 22 : -22, 0],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'linear',
          }}
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 14px ${p.color}`,
          }}
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
}

function WeatherOverlay({ mode, primary, secondary, durationScale = 1 }) {
  const snowFlakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 4.2) % 100}%`,
        size: 4 + (i % 5),
        duration: (7 + (i % 6) * 1.5) * durationScale,
        delay: (i % 7) * 0.9,
      })),
    [durationScale]
  );

  const rainDrops = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.6) % 100}%`,
        height: 18 + (i % 4) * 8,
        duration: (0.75 + (i % 5) * 0.14) * durationScale,
        delay: (i % 8) * 0.18,
      })),
    [durationScale]
  );

  if (mode === 'snow') {
    return (
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-[1]">
        {snowFlakes.map((f) => (
          <span
            key={f.id}
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              animation: `snowDrift ${f.duration}s linear ${f.delay}s infinite`,
              boxShadow: '0 0 10px rgba(224,242,254,0.8)',
            }}
            className="absolute top-0 rounded-full bg-sky-100/80"
          />
        ))}
      </div>
    );
  }

  if (mode === 'rain') {
    return (
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-[1]">
        {rainDrops.map((d) => (
          <span
            key={d.id}
            style={{
              left: d.left,
              height: d.height,
              animation: `rainFall ${d.duration}s linear ${d.delay}s infinite`,
              background: `linear-gradient(to bottom, transparent, ${primary}aa)`,
            }}
            className="absolute top-0 w-[1.5px] rotate-[12deg] rounded-full"
          />
        ))}
      </div>
    );
  }

  if (mode === 'mist') {
    return (
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-[1]">
        <div
          style={{
            background: `radial-gradient(ellipse at 25% 88%, ${primary}33 0%, transparent 65%)`,
            animation: `mistDrift ${13 * durationScale}s ease-in-out infinite`,
          }}
          className="absolute inset-x-[-10%] bottom-0 h-72 blur-3xl"
        />
        <div
          style={{
            background: `radial-gradient(ellipse at 78% 95%, ${secondary}36 0%, transparent 70%)`,
            animation: `mistDrift ${17 * durationScale}s ease-in-out 2s infinite reverse`,
          }}
          className="absolute inset-x-[-10%] bottom-0 h-80 blur-3xl"
        />
      </div>
    );
  }

  return <AmbientParticles primary={primary} secondary={secondary} durationScale={durationScale} />;
}

function CountdownUnit({ value, label, primary, secondary }) {
  return (
    <div
      className="relative overflow-hidden flex flex-col items-center rounded-2xl px-2.5 py-2.5 border border-white/15 backdrop-blur-xl"
      style={{
        background: `linear-gradient(160deg, ${primary}26, rgba(8,12,26,0.78))`,
      }}
    >
      <span
        className="text-lg sm:text-xl font-extrabold tabular-nums tracking-tight"
        style={{
          backgroundImage: `linear-gradient(135deg, #ffffff, ${primary}, ${secondary})`,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[10px] uppercase tracking-widest text-slate-300/80 mt-0.5">
        {label}
      </span>
    </div>
  );
}

function WeatherIcon({ mode, dayPhase, color }) {
  if (mode === 'snow') return <CloudSnow className="w-3.5 h-3.5" style={{ color }} />;
  if (mode === 'rain') return <CloudRain className="w-3.5 h-3.5" style={{ color }} />;
  if (mode === 'mist') return <CloudFog className="w-3.5 h-3.5" style={{ color }} />;
  if (dayPhase === 'Evening') return <Sunset className="w-3.5 h-3.5" style={{ color }} />;
  if (dayPhase === 'Morning' || dayPhase === 'Noon' || dayPhase === 'Afternoon') {
    return <Sun className="w-3.5 h-3.5" style={{ color }} />;
  }
  return <Moon className="w-3.5 h-3.5" style={{ color }} />;
}

function RadarCityRow({ stop, isActive, isPreviewed, onSelect, onHoverStart, onHoverEnd }) {
  const countdown = useCountdown(stop.targetIso, stop.timezone);
  const stopVibe = STOP_VIBES[stop.id] || { primary: '#f5c542', secondary: '#a855f7' };

  return (
    <button
      onClick={() => onSelect(stop.id)}
      onMouseEnter={() => onHoverStart(stop.id)}
      onMouseLeave={onHoverEnd}
      className="group relative overflow-hidden w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer"
      style={{
        backgroundColor: isActive
          ? `${stopVibe.primary}22`
          : isPreviewed
          ? 'rgba(255,255,255,0.09)'
          : 'rgba(255,255,255,0.04)',
        borderColor: isActive
          ? `${stopVibe.primary}99`
          : isPreviewed
          ? 'rgba(255,255,255,0.25)'
          : 'rgba(255,255,255,0.1)',
        boxShadow: isActive ? `0 0 22px ${stopVibe.primary}35` : undefined,
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-lg shrink-0">{stop.flag}</span>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white truncate">{stop.city}</div>
          <div className="text-[10px] text-slate-400">
            {countdown.localDateDay} • {countdown.dayPhase}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-[11px] font-mono text-slate-200">{countdown.localTime}</div>
        <div
          className="text-[10px] font-semibold"
          style={{ color: countdown.isCelebrated ? '#34d399' : stopVibe.primary }}
        >
          {countdown.isCelebrated
            ? 'Live / Done'
            : `${countdown.days}d ${String(countdown.hours).padStart(2, '0')}h`}
        </div>
      </div>
    </button>
  );
}

export default function App() {
  const [selectedEventId] = useState(eventsData.activeEventId);
  const currentEvent = useMemo(
    () => eventsData.events.find((e) => e.id === selectedEventId) || eventsData.events[0],
    [selectedEventId]
  );

  const orderedStops = useMemo(() => {
    const map = new Map(currentEvent.stops.map((s) => [s.id, s]));
    const sorted = CHRONOLOGICAL_ORDER.map((id) => map.get(id)).filter(Boolean);
    currentEvent.stops.forEach((s) => {
      if (!CHRONOLOGICAL_ORDER.includes(s.id)) sorted.push(s);
    });
    return sorted;
  }, [currentEvent]);

  const [activeStopId, setActiveStopId] = useState('india');
  const [streamIndex, setStreamIndex] = useState(0);
  const [hoveredStopId, setHoveredStopId] = useState(null);
  const [pointer, setPointer] = useState({ x: 50, y: 30 });
  const [copied, setCopied] = useState(false);

  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicMood, setMusicMood] = useState('chill_jolly');
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [stageMode, setStageMode] = useState('highlights');
  const [notifyArmed, setNotifyArmed] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const synthRef = useRef(null);
  if (!synthRef.current) synthRef.current = new MoodSynth();

  const activeStop = useMemo(
    () => orderedStops.find((s) => s.id === activeStopId) || orderedStops[0],
    [orderedStops, activeStopId]
  );

  const streams = activeStop.streams || [];
  const activeStream = streams[streamIndex] || streams[0] || {};
  const watchUrl = activeStream.watchUrl || activeStop.channelUrl;

  const vibeStopId = hoveredStopId || activeStop.id;
  const previewStop = useMemo(
    () => orderedStops.find((s) => s.id === vibeStopId) || activeStop,
    [orderedStops, vibeStopId, activeStop]
  );

  const countdown = useCountdown(previewStop.targetIso, previewStop.timezone);
  const weather = useCityWeather(vibeStopId);

  const vibe = STOP_VIBES[vibeStopId] || {
    primary: '#f5c542',
    secondary: '#a855f7',
    deep: '#050712',
  };

  const lighting = MOOD_LIGHTING[musicMood] || MOOD_LIGHTING.chill_jolly;
  const speedScale = musicEnabled ? lighting.auroraDuration / 14 : 1;

  useEffect(() => {
    setStreamIndex(0);
  }, [activeStop.id]);

  useEffect(() => {
    if (!musicEnabled) return;

    const unlock = async (e) => {
      if (e?.target?.closest?.('[data-music-control="true"]')) return;
      const ok = await synthRef.current.start(musicMood);
      if (ok) setAudioUnlocked(true);
    };

    synthRef.current.start(musicMood).then((ok) => {
      if (ok) setAudioUnlocked(true);
    });

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [musicEnabled]);

  useEffect(() => () => synthRef.current?.stop(), []);

  const toggleMusic = async () => {
    if (musicEnabled) {
      synthRef.current.stop();
      setMusicEnabled(false);
    } else {
      setMusicEnabled(true);
      const ok = await synthRef.current.start(musicMood);
      if (ok) setAudioUnlocked(true);
    }
  };

  const handleMoodChange = async (nextMood) => {
    setMusicMood(nextMood);
    if (!musicEnabled) {
      setMusicEnabled(true);
      const ok = await synthRef.current.start(nextMood);
      if (ok) setAudioUnlocked(true);
    } else {
      await synthRef.current.setMood(nextMood);
    }
  };

  const handleCitySelect = (stopId) => {
    setActiveStopId(stopId);
  };

  const toggleNotify = () => {
    const next = !notifyArmed;
    setNotifyArmed(next);
    setToastMsg(
      next
        ? `Live alert armed for ${activeStop.city}! We will ping you the moment the stream goes live.`
        : 'Live alert turned off.'
    );
    setTimeout(() => setToastMsg(''), 3500);
  };

  const triggerFireworks = () => {
    const colors = [vibe.primary, vibe.secondary, '#ffffff', '#fde047', '#38bdf8'];
    confetti({ particleCount: 75, angle: 60, spread: 75, origin: { x: 0.02, y: 0.98 }, colors });
    confetti({ particleCount: 75, angle: 120, spread: 75, origin: { x: 0.98, y: 0.98 }, colors });
    setTimeout(() => {
      confetti({ particleCount: 65, angle: 55, spread: 85, origin: { x: 0.05, y: 0.92 }, colors });
      confetti({ particleCount: 65, angle: 125, spread: 85, origin: { x: 0.95, y: 0.92 }, colors });
    }, 220);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentEvent.title,
          text: `${currentEvent.subtitle} — Watching ${activeStop.city}!`,
          url: window.location.href,
        });
        return;
      }
    } catch {}
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const highlights = CITY_HIGHLIGHTS[activeStop.id] || CITY_HIGHLIGHTS.india;

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen text-slate-100 relative overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: vibe.deep }}
    >
      <div className="pointer-events-none fixed inset-0 z-0">
        <motion.div
          animate={{
            opacity: musicEnabled ? lighting.pulseOpacity : 0.45,
            background: `radial-gradient(circle at ${pointer.x}% ${pointer.y}%, ${vibe.primary}58 0%, transparent 38%), radial-gradient(circle at 18% 18%, ${vibe.primary}50 0%, transparent 56%), radial-gradient(circle at 84% 24%, ${vibe.secondary}4d 0%, transparent 58%)`,
          }}
          transition={{
            opacity: {
              duration: lighting.auroraDuration / 3,
              repeat: Infinity,
              repeatType: 'mirror',
              ease: 'easeInOut',
            },
            background: { duration: 0.4, ease: 'easeOut' },
          }}
          className="absolute -inset-24 blur-3xl"
        />
        <div
          className="absolute inset-0 transition-colors duration-700"
          style={{ backgroundColor: musicEnabled ? lighting.tint : 'transparent' }}
        />
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          style={{ animationDuration: `${lighting.waveDuration}s` }}
          className="absolute inset-x-0 bottom-0 h-[44vh] w-full opacity-45 animate-wave"
        >
          <path
            d="M0,192 C240,96 420,288 720,192 C1020,96 1220,280 1440,176 L1440,420 L0,420 Z"
            fill={`${vibe.primary}38`}
          />
          <path
            d="M0,256 C300,170 540,340 840,232 C1120,130 1280,260 1440,218 L1440,420 L0,420 Z"
            fill={`${vibe.secondary}42`}
          />
        </svg>
      </div>

      <WeatherOverlay
        mode={weather.mode}
        primary={vibe.primary}
        secondary={vibe.secondary}
        durationScale={speedScale}
      />

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-950/90 border border-white/20 text-xs sm:text-sm text-white shadow-2xl backdrop-blur-xl flex items-center gap-2"
          >
            <BellRing className="w-4 h-4" style={{ color: vibe.primary }} />
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl transition-all duration-500"
              style={{
                background: `linear-gradient(135deg, ${vibe.primary}38, ${vibe.secondary}38)`,
                border: `1px solid ${vibe.primary}77`,
                boxShadow: `0 0 30px ${vibe.primary}55`,
              }}
              title={`${previewStop.city}, ${previewStop.country}`}
            >
              {previewStop.flag}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1
                  className="text-lg sm:text-2xl font-extrabold tracking-tight"
                  style={{
                    backgroundImage: `linear-gradient(90deg, #ffffff, ${vibe.primary}, ${vibe.secondary})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {currentEvent.title}
                </h1>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  PRE-LIVE REWIND
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300/85">
                {musicEnabled && !audioUnlocked
                  ? 'Warm winter audio armed — click anywhere to listen'
                  : currentEvent.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-md overflow-hidden">
              <button
                data-music-control="true"
                onClick={toggleMusic}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: musicEnabled ? `${vibe.primary}2e` : 'transparent',
                }}
              >
                <Music className="w-4 h-4" style={{ color: musicEnabled ? vibe.primary : '#cbd5e1' }} />
                {musicEnabled ? 'Music: ON' : 'Music: OFF'}
              </button>
              <select
                data-music-control="true"
                value={musicMood}
                onChange={(e) => handleMoodChange(e.target.value)}
                aria-label="Music mood"
                className="bg-slate-950/90 text-xs sm:text-sm text-slate-100 px-2.5 py-2 border-l border-white/15 focus:outline-none cursor-pointer"
              >
                {MOOD_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={triggerFireworks}
              className="group relative overflow-hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-950 cursor-pointer transition-transform active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${vibe.primary}, ${vibe.secondary})`,
                boxShadow: `0 0 26px ${vibe.primary}70`,
              }}
            >
              <Sparkles className="w-4 h-4" />
              Celebrate
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Share'}
            </button>
          </div>
        </header>

        {/* Sub-spots bar for the selected city */}
        {streams.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">
                Spots in {activeStop.city}:
              </span>
              {streams.map((st, idx) => (
                <button
                  key={st.id || idx}
                  onClick={() => setStreamIndex(idx)}
                  className="px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer"
                  style={{
                    backgroundColor: idx === streamIndex ? `${vibe.primary}2b` : 'rgba(255,255,255,0.05)',
                    borderColor: idx === streamIndex ? `${vibe.primary}aa` : 'rgba(255,255,255,0.12)',
                    color: idx === streamIndex ? '#ffffff' : '#cbd5e1',
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Hover any city in Midnight Wave Radar to preview vibe, clock &amp; weather
            </span>
          </div>
        )}

        {/* 3-Column Bento Stage */}
        <main className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Wing (3 cols): Single Unified Midnight Wave Radar */}
          <section className="lg:col-span-3 rounded-3xl p-4 bg-white/[0.05] border border-white/12 backdrop-blur-xl space-y-2.5">
            <div className="flex items-center justify-between px-1 pb-1">
              <h2 className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                Midnight Wave Radar
              </h2>
              <span className="text-[10px] text-slate-400">UTC+13 → UTC-5</span>
            </div>
            <div className="space-y-2">
              {orderedStops.map((stop) => (
                <RadarCityRow
                  key={stop.id}
                  stop={stop}
                  isActive={stop.id === activeStop.id}
                  isPreviewed={stop.id === vibeStopId && stop.id !== activeStop.id}
                  onSelect={handleCitySelect}
                  onHoverStart={setHoveredStopId}
                  onHoverEnd={() => setHoveredStopId(null)}
                />
              ))}
            </div>
          </section>

          {/* Center Stage (6 cols): Main Theater */}
          <div className="lg:col-span-6 relative">
            <div
              className="pointer-events-none absolute -inset-2 rounded-[2rem] blur-2xl opacity-65 transition-all duration-700"
              style={{
                background: `linear-gradient(120deg, ${vibe.primary}77, ${vibe.secondary}77)`,
              }}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeStop.id}-${streamIndex}`}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.25 }}
                className="relative rounded-3xl overflow-hidden bg-slate-950/90 border border-white/15 shadow-2xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-white/[0.05] border-b border-white/10">
                  <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                    <Tv className="w-4 h-4 shrink-0" style={{ color: vibe.primary }} />
                    <span className="font-semibold text-white truncate">
                      {activeStop.flag} {activeStream.label || activeStop.city}
                    </span>
                    <span className="text-slate-500 hidden sm:inline">•</span>
                    <span className="text-slate-300 hidden xl:inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {activeStop.landmark}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        setStageMode((m) => (m === 'highlights' ? 'live' : 'highlights'))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer"
                    >
                      {stageMode === 'highlights' ? (
                        <>
                          <Radio className="w-3.5 h-3.5 text-amber-300" />
                          Live Status
                        </>
                      ) : (
                        <>
                          <Film className="w-3.5 h-3.5" style={{ color: vibe.primary }} />
                          Highlights Reel
                        </>
                      )}
                    </button>

                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600/85 hover:bg-rose-600 text-xs font-semibold text-white transition"
                    >
                      YouTube Live
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="relative aspect-video w-full bg-slate-950 flex flex-col justify-between overflow-hidden">
                  <img
                    src={highlights[0].image}
                    alt={activeStop.city}
                    className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 transition-all duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/35" />

                  {stageMode === 'highlights' ? (
                    <>
                      <div className="relative z-10 px-5 pt-5">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/15 backdrop-blur-md"
                          style={{ backgroundColor: `${vibe.primary}25` }}
                        >
                          Continuous Pre-Celebration Highlights • {activeStop.city}
                        </span>
                        <h2 className="text-lg sm:text-xl font-bold text-white mt-2">
                          Relive {activeStop.city}&apos;s Midnight Magic Until 2027 Goes Live
                        </h2>
                      </div>

                      <div className="relative z-10 pb-5 overflow-hidden">
                        <div className="animate-filmstrip gap-3 px-4">
                          {[...highlights, ...highlights].map((item, i) => (
                            <div
                              key={`${item.title}-${i}`}
                              className="w-56 sm:w-64 shrink-0 rounded-2xl overflow-hidden border border-white/15 bg-slate-900/80 backdrop-blur-md shadow-lg"
                            >
                              <div className="h-28 sm:h-32 w-full overflow-hidden">
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="p-2.5">
                                <div
                                  className="text-[10px] font-bold uppercase tracking-wider"
                                  style={{ color: vibe.primary }}
                                >
                                  {item.tag}
                                </div>
                                <div className="text-xs font-semibold text-white truncate mt-0.5">
                                  {item.title}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="relative z-10 my-auto text-center px-6 max-w-md mx-auto space-y-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30">
                        Live Stream Didn&apos;t Start Yet • Coming Soon
                      </span>
                      <h2 className="text-lg sm:text-xl font-bold text-white">
                        {activeStop.flag} {activeStream.label || activeStop.city}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300">
                        Broadcasters go live closer to midnight ({activeStop.utcLabel}). Arm a live
                        alert below or enjoy the continuous highlights reel while you wait.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button
                          onClick={toggleNotify}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 cursor-pointer"
                          style={{ backgroundColor: vibe.primary }}
                        >
                          <Bell className="w-3.5 h-3.5" />
                          {notifyArmed ? 'Alert Armed' : 'Notify When Live Starts'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Wing (3 cols): Clock, Weather, Countdown & Host Note */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="rounded-3xl p-5 bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Clock className="w-3.5 h-3.5" style={{ color: vibe.primary }} />
                    {previewStop.city}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {countdown.localDateDay} • {countdown.dayPhase}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 whitespace-nowrap">
                    <WeatherIcon mode={weather.mode} dayPhase={countdown.dayPhase} color={vibe.primary} />
                    {weather.temp !== null ? `${weather.temp}°C • ${weather.label}` : weather.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 font-mono whitespace-nowrap">
                    {countdown.localTime}
                  </span>
                </div>
              </div>

              {countdown.isCelebrated ? (
                <div className="py-5 text-center rounded-2xl bg-white/10 border border-white/20">
                  <p className="text-lg font-bold text-white">🎉 Happy New Year, {previewStop.city}!</p>
                </div>
              ) : (
                <>
                  <p className="text-xs uppercase tracking-widest text-slate-400 mb-3">
                    Countdown ({previewStop.utcLabel})
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    <CountdownUnit value={countdown.days} label="Days" primary={vibe.primary} secondary={vibe.secondary} />
                    <CountdownUnit value={countdown.hours} label="Hrs" primary={vibe.primary} secondary={vibe.secondary} />
                    <CountdownUnit value={countdown.minutes} label="Min" primary={vibe.primary} secondary={vibe.secondary} />
                    <CountdownUnit value={countdown.seconds} label="Sec" primary={vibe.primary} secondary={vibe.secondary} />
                  </div>
                </>
              )}
            </div>

            <div className="rounded-3xl p-5 bg-white/[0.05] border border-white/12 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-white mb-1.5">✨ Host&apos;s Lounge Note</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{currentEvent.hostNote}</p>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}