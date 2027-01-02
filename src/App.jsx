import { Component, useState, useEffect, useMemo, useRef } from 'react';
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
  Clapperboard,
  ChevronDown,
  Play,
  X,
  Maximize2,
  Minimize2,
  Users,
  Star,
  Send,
  Globe,
  RotateCcw,
  Layers,
  Compass,
} from 'lucide-react';
import eventsData from './data/events.json';
import { useCountdown } from './hooks/useCountdown';
import { useCityWeather } from './hooks/useCityWeather';
import { useLivePulse } from './hooks/useLivePulse';
import { MoodSynth, MOOD_OPTIONS } from './utils/moodAudio';

const PULSE_SECTIONS = [
  {
    id: 'new-year',
    label: 'New Year',
    badge: '2027',
    description: 'Global midnight radar, 2027 celebration rewinds & live weather',
  },
  {
    id: 'next-pulse',
    label: 'Next Pulse',
    badge: 'Soon',
    description: 'Reserved workspace for the next interactive Global Pulse experience',
  },
];

const CHRONOLOGICAL_ORDER = [
  'auckland',
  'sydney',
  'tokyo',
  'india',
  'dubai',
  'london',
  'rio',
  'nyc',
  'world',
];

const STOP_COUNTRY_CODES = {
  auckland: 'nz',
  sydney: 'au',
  tokyo: 'jp',
  india: 'in',
  dubai: 'ae',
  london: 'gb',
  rio: 'br',
  nyc: 'us',
};

const STOP_VIBES = {
  auckland: { primary: '#00d4ff', secondary: '#6366f1', deep: '#050b24' },
  sydney: { primary: '#ff7b00', secondary: '#ff2a85', deep: '#1b0818' },
  tokyo: { primary: '#ff2e93', secondary: '#7c3aed', deep: '#140624' },
  india: { primary: '#ff7a00', secondary: '#10b981', deep: '#061a14' },
  dubai: { primary: '#fbbf24', secondary: '#db2777', deep: '#1d0916' },
  london: { primary: '#3b82f6', secondary: '#e11d48', deep: '#091026' },
  rio: { primary: '#00e676', secondary: '#ffea00', deep: '#041d14' },
  nyc: { primary: '#c026d3', secondary: '#06b6d4', deep: '#120624' },
  world: { primary: '#38bdf8', secondary: '#a855f7', deep: '#070b1e' },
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

const STREAM_END_GRACE_MS = 45 * 60 * 1000;

const makeArchiveQueryUrl = (query) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

function extractYoutubeId(stream) {
  const direct = String(stream?.youtubeId || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(direct)) return direct;

  const url = String(stream?.watchUrl || '').trim();
  if (!url) return '';
  const match =
    url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtube\.com\/(?:live|embed)\/([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
}

function isStopStreamEnded(stop, stream) {
  if (!stop || stop.id === 'world' || stream?.isGlobal) return false;
  if (stream?.ended) return true;
  const targetMs = new Date(stop.targetIso).getTime();
  if (!Number.isFinite(targetMs)) return false;
  return Date.now() - targetMs > STREAM_END_GRACE_MS;
}

const CITY_HIGHLIGHTS = {
  india: [
    {
      id: 'in-2026-park-street',
      title: 'Park Street Winter Carnival',
      tag: 'Kolkata • 2026 Rewind',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Kolkata Park Street New Year fireworks celebration'),
    },
    {
      id: 'in-2025-marine-drive',
      title: 'Marine Drive Midnight Lights',
      tag: 'Mumbai • 2025 Short',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Mumbai Marine Drive New Year shorts fireworks'),
    },
    {
      id: 'in-2025-india-gate',
      title: 'India Gate New Year Glow',
      tag: 'New Delhi • 2025 Archive',
      year: '2025',
      format: 'Archive',
      image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('India Gate New Year celebration highlights'),
    },
  ],
  auckland: [
    {
      id: 'akl-2026-skytower',
      title: 'Sky Tower Laser & Pyrotechnics',
      tag: '2026 Midnight Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Auckland Sky Tower New Year fireworks'),
    },
    {
      id: 'akl-2025-harbour',
      title: 'Waitemata Harbour Sailboats',
      tag: '2025 Shorts Cut',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1578912996078-305d92249aa6?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Auckland New Year shorts harbour'),
    },
  ],
  sydney: [
    {
      id: 'syd-2026-bridge',
      title: 'Harbour Bridge Cascade Finale',
      tag: '2026 Full Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Sydney Harbour Bridge New Year fireworks'),
    },
    {
      id: 'syd-2025-opera',
      title: 'Opera House Sails Illumination',
      tag: '2025 Shorts Cut',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1523428096881-5bd79d043006?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Sydney Opera House New Year shorts'),
    },
  ],
  tokyo: [
    {
      id: 'tyo-2026-shibuya',
      title: 'Shibuya Crossing Neon Countdown',
      tag: '2026 Rewind',
      year: '2026',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Tokyo Shibuya New Year countdown shorts'),
    },
    {
      id: 'tyo-2025-tower',
      title: 'Tokyo Tower Midnight Horizon',
      tag: '2025 Archive',
      year: '2025',
      format: 'Archive',
      image: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Tokyo Tower New Year celebration'),
    },
  ],
  dubai: [
    {
      id: 'dxb-2026-burj',
      title: 'Burj Khalifa LED & Laser Symphony',
      tag: '2026 Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Burj Khalifa New Year fireworks 2027'),
    },
    {
      id: 'dxb-2025-fountain',
      title: 'Downtown Fountain Finale',
      tag: '2025 Shorts Cut',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Dubai New Year shorts fireworks'),
    },
  ],
  london: [
    {
      id: 'lon-2026-eye',
      title: 'London Eye & Thames Fireworks',
      tag: '2026 Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('London Eye New Year fireworks 2027'),
    },
    {
      id: 'lon-2025-bigben',
      title: 'Big Ben Midnight Chimes',
      tag: '2025 Archive',
      year: '2025',
      format: 'Archive',
      image: 'https://images.unsplash.com/photo-1529655683826-aba9b3e77383?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Big Ben New Year midnight chimes'),
    },
  ],
  rio: [
    {
      id: 'rio-2026-copacabana',
      title: 'Copacabana Beach White-Wave Party',
      tag: '2026 Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Copacabana New Year fireworks 2027'),
    },
    {
      id: 'rio-2025-sugarloaf',
      title: 'Sugarloaf & Guanabara Fireworks',
      tag: '2025 Shorts Cut',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1516306580123-e6e52b1b7b5f?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Rio de Janeiro New Year shorts'),
    },
  ],
  nyc: [
    {
      id: 'nyc-2026-ball',
      title: 'Times Square Waterford Ball Drop',
      tag: '2026 Replay',
      year: '2026',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Times Square Ball Drop 2027'),
    },
    {
      id: 'nyc-2025-confetti',
      title: 'Manhattan Confetti Blizzard',
      tag: '2025 Shorts Cut',
      year: '2025',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('NYC New Year shorts confetti'),
    },
  ],
  world: [
    {
      id: 'wd-hk',
      title: 'Hong Kong Victoria Harbour',
      tag: 'World Tour • Highlight',
      year: '2027',
      format: 'Replay',
      image: 'https://images.unsplash.com/photo-1536599018102-9f803c140fc1?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Hong Kong New Year fireworks 2027'),
    },
    {
      id: 'wd-berlin',
      title: 'Berlin Brandenburg Gate',
      tag: 'World Tour • Highlight',
      year: '2027',
      format: 'Archive',
      image: 'https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Berlin Brandenburg Gate New Year fireworks'),
    },
    {
      id: 'wd-bangkok',
      title: 'Bangkok Chao Phraya Fireworks',
      tag: 'World Tour • Shorts',
      year: '2027',
      format: 'Shorts',
      image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=900&q=80',
      url: makeArchiveQueryUrl('Bangkok New Year fireworks 2027'),
    },
  ],
};

class GlobalPulseErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {}

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-white/15 bg-white/[0.05] p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-white">Global Pulse</h1>
            <p className="text-sm text-slate-300">
              Something hiccuped while rendering the lounge. Tap below to reload cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Reload Global Pulse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

function CountryFlag({ stopId, fallback, className = 'w-6 h-4' }) {
  const code = STOP_COUNTRY_CODES[stopId];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [stopId]);

  if (stopId === 'world') {
    return (
      <span
        className={`${className} inline-flex items-center justify-center rounded-[3px] bg-sky-500/20 border border-sky-400/40 text-sky-300 shrink-0`}
      >
        <Globe className="w-3.5 h-3.5" />
      </span>
    );
  }

  if (!code || failed) {
    return (
      <span
        className={`${className} inline-flex items-center justify-center rounded-[3px] bg-white/15 border border-white/20 text-[9px] font-bold uppercase text-white shrink-0`}
      >
        {code ? code.toUpperCase() : fallback || 'GL'}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      srcSet={`https://flagcdn.com/w80/${code}.png 2x`}
      alt={code.toUpperCase()}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-[3px] object-cover shrink-0 shadow-sm border border-white/15`}
    />
  );
}

function SafeImage({ src, alt, className, primary = '#ff7a00', secondary = '#10b981' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={className}
        style={{
          background: `linear-gradient(135deg, ${primary}44, ${secondary}44, #090d1f)`,
        }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function AmbientParticles({ primary, secondary, durationScale = 1, compact = false }) {
  const count = compact ? 12 : 20;
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * (100 / count)) % 100}%`,
        size: 3 + (i % 4),
        duration: (8 + (i % 7) * 1.8) * durationScale,
        delay: (i % 6) * 1.1,
        color: i % 2 === 0 ? primary : secondary,
      })),
    [primary, secondary, durationScale, count]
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

function WeatherOverlay({ mode, primary, secondary, durationScale = 1, paused = false }) {
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 768;

  const snowFlakes = useMemo(
    () =>
      Array.from({ length: isCompact ? 12 : 18 }, (_, i) => ({
        id: i,
        left: `${(i * 5.2) % 100}%`,
        size: 4 + (i % 5),
        duration: (7 + (i % 6) * 1.5) * durationScale,
        delay: (i % 7) * 0.9,
      })),
    [durationScale, isCompact]
  );

  const rainDrops = useMemo(
    () =>
      Array.from({ length: isCompact ? 14 : 22 }, (_, i) => ({
        id: i,
        left: `${(i * 4.4) % 100}%`,
        height: 18 + (i % 4) * 8,
        duration: (0.75 + (i % 5) * 0.14) * durationScale,
        delay: (i % 8) * 0.18,
      })),
    [durationScale, isCompact]
  );

  if (paused) return null;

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
          className="absolute inset-x-[-10%] bottom-0 h-72 blur-2xl"
        />
        <div
          style={{
            background: `radial-gradient(ellipse at 78% 95%, ${secondary}36 0%, transparent 70%)`,
            animation: `mistDrift ${17 * durationScale}s ease-in-out 2s infinite reverse`,
          }}
          className="absolute inset-x-[-10%] bottom-0 h-80 blur-2xl"
        />
      </div>
    );
  }

  return (
    <AmbientParticles
      primary={primary}
      secondary={secondary}
      durationScale={durationScale}
      compact={isCompact}
    />
  );
}

function CountdownUnit({ value, label, primary, secondary }) {
  const safeVal = Number.isFinite(value) ? Math.max(0, value) : 0;
  return (
    <div
      className="relative overflow-hidden flex flex-col items-center justify-center rounded-2xl px-2 py-3.5 sm:py-4 border border-white/20 shadow-lg"
      style={{
        background: `linear-gradient(160deg, ${primary}33, rgba(8,12,26,0.85))`,
        boxShadow: `0 0 20px ${primary}22`,
      }}
    >
      <span
        className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight leading-none"
        style={{
          backgroundImage: `linear-gradient(135deg, #ffffff, ${primary}, ${secondary})`,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {String(safeVal).padStart(2, '0')}
      </span>
      <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-slate-300/85 mt-1.5">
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
  const primaryStream = (stop.streams || [])[0];
  const hasLiveEmbed = (stop.streams || []).some((s) => Boolean(extractYoutubeId(s)));
  const isWorld = stop.id === 'world';
  const streamEnded = isStopStreamEnded(stop, primaryStream);

  return (
    <button
      type="button"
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
        <CountryFlag stopId={stop.id} fallback={stop.flag} className="w-6 h-4" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-white truncate">{stop.city}</span>
            {hasLiveEmbed && !streamEnded && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"
                title="Live stream active"
              />
            )}
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            {isWorld ? 'HK • Bangkok • Taipei • India' : `${countdown.localDateDay} • ${countdown.dayPhase}`}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-[11px] font-mono text-slate-200">
          {isWorld ? 'MULTI-CAM' : countdown.localTime}
        </div>
        <div
          className="text-[10px] font-semibold"
          style={{
            color: streamEnded
              ? '#fbbf24'
              : hasLiveEmbed || countdown.isCelebrated
              ? '#34d399'
              : stopVibe.primary,
          }}
        >
          {isWorld
            ? 'ALL COUNTRIES'
            : streamEnded
            ? 'Stream Ended'
            : hasLiveEmbed
            ? 'LIVE NOW'
            : countdown.isCelebrated
            ? 'Celebrated'
            : `${countdown.days}d ${String(countdown.hours).padStart(2, '0')}h`}
        </div>
      </div>
    </button>
  );
}

function MoodDropdown({ value, onChange, vibe, disabled }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDocClick);
    return () => window.removeEventListener('pointerdown', onDocClick);
  }, []);

  const current = MOOD_OPTIONS.find((o) => o.id === value) || MOOD_OPTIONS[0];

  return (
    <div ref={wrapRef} className="relative z-[999]" data-music-control="true">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-white border-l border-white/15 hover:bg-white/10 transition cursor-pointer"
        style={{ backgroundColor: 'rgba(6, 10, 22, 0.85)' }}
      >
        <span>{current.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          style={{ color: vibe.primary }}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="fixed sm:absolute right-4 sm:right-0 mt-2 w-48 rounded-2xl border border-white/25 bg-slate-950 shadow-2xl p-1.5 z-[999]"
          >
            {MOOD_OPTIONS.map((opt) => {
              const active = opt.id === value;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm text-left transition cursor-pointer"
                  style={{
                    backgroundColor: active ? `${vibe.primary}2e` : 'transparent',
                    color: active ? '#ffffff' : '#cbd5e1',
                  }}
                >
                  <span className="font-medium">{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5" style={{ color: vibe.primary }} />}
                </button>
              );
            })}
            {disabled && (
              <div className="px-3 py-1.5 text-[10px] text-slate-400 border-t border-white/10 mt-1">
                Selecting starts audio
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GlobalPulseApp() {
  const reducedMotion = usePrefersReducedMotion();
  const livePulse = useLivePulse();

  const [activeSection, setActiveSection] = useState('new-year');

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
  const [copied, setCopied] = useState(false);

  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicMood, setMusicMood] = useState('chill_jolly');
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [stageMode, setStageMode] = useState('live');
  const [theaterExpanded, setTheaterExpanded] = useState(false);
  const [archiveFilter, setArchiveFilter] = useState('All');
  const [selectedArchiveItem, setSelectedArchiveItem] = useState(null);
  const [notifyArmed, setNotifyArmed] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackSending, setFeedbackSending] = useState(false);

  const synthRef = useRef(null);
  if (!synthRef.current) synthRef.current = new MoodSynth();
  const lastConfettiMsRef = useRef(0);
  const confettiTimerRef = useRef(null);

  const activeStop = useMemo(
    () => orderedStops.find((s) => s.id === activeStopId) || orderedStops[0],
    [orderedStops, activeStopId]
  );

  const streams = activeStop.streams || [];
  const activeStream = streams[streamIndex] || streams[0] || {};
  const watchUrl = activeStream.watchUrl || activeStop.channelUrl || 'https://www.youtube.com/live';
  const liveEmbedId = useMemo(() => extractYoutubeId(activeStream), [activeStream]);
  const isCurrentStreamEnded = isStopStreamEnded(activeStop, activeStream);
  const isWatchingVideo =
    activeSection === 'new-year' && stageMode === 'live' && Boolean(liveEmbedId);

  const hasActiveLiveCity = useMemo(
    () =>
      orderedStops.some(
        (s) =>
          s.id !== 'world' &&
          (s.streams || []).some((st) => Boolean(extractYoutubeId(st)) && !isStopStreamEnded(s, st))
      ),
    [orderedStops]
  );

  const vibeStopId = hoveredStopId || activeStop.id;
  const previewStop = useMemo(
    () => orderedStops.find((s) => s.id === vibeStopId) || activeStop,
    [orderedStops, vibeStopId, activeStop]
  );

  const countdown = useCountdown(previewStop.targetIso, previewStop.timezone);
  const weather = useCityWeather(vibeStopId === 'world' ? 'india' : vibeStopId);

  const vibe =
    activeSection === 'next-pulse'
      ? { primary: '#38bdf8', secondary: '#a855f7', deep: '#070b1e' }
      : STOP_VIBES[vibeStopId] || {
          primary: '#f5c542',
          secondary: '#a855f7',
          deep: '#050712',
        };

  const lighting = MOOD_LIGHTING[musicMood] || MOOD_LIGHTING.chill_jolly;
  const speedScale = musicEnabled ? lighting.auroraDuration / 14 : 1;

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3500);
  };

  useEffect(() => {
    setStreamIndex(0);
    setSelectedArchiveItem(null);
  }, [activeStop.id]);

  useEffect(() => {
    if (liveEmbedId) {
      setStageMode('live');
    } else if (stageMode === 'live') {
      setStageMode('highlights');
    }
  }, [liveEmbedId, activeStop.id, streamIndex]);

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
  }, [musicEnabled, musicMood]);

  useEffect(() => () => synthRef.current?.stop(), []);

  const toggleMusic = async () => {
    if (musicEnabled && audioUnlocked) {
      synthRef.current.stop();
      setMusicEnabled(false);
      setAudioUnlocked(false);
    } else {
      setMusicEnabled(true);
      const ok = await synthRef.current.start(musicMood);
      setAudioUnlocked(Boolean(ok));
    }
  };

  const handleMoodChange = async (nextMood) => {
    setMusicMood(nextMood);
    if (!musicEnabled || !audioUnlocked) {
      setMusicEnabled(true);
      const ok = await synthRef.current.start(nextMood);
      setAudioUnlocked(Boolean(ok));
    } else {
      await synthRef.current.setMood(nextMood);
    }
  };

  const handleCitySelect = (stopId) => {
    if (stopId !== activeStopId) {
      synthRef.current?.playPulse();
    }
    setActiveStopId(stopId);
  };

  const handleSectionSelect = (sectionId) => {
    if (sectionId !== activeSection) {
      synthRef.current?.playPulse();
    }
    setActiveSection(sectionId);
    setTheaterExpanded(false);
  };

  const toggleNotify = () => {
    const next = !notifyArmed;
    setNotifyArmed(next);
    showToast(
      next
        ? `Live alert armed for ${activeStop.city}! We will ping you the moment the stream goes live.`
        : 'Live alert turned off.'
    );
  };

  const triggerFireworks = () => {
    synthRef.current?.playFireworks();
    if (reducedMotion) return;

    const nowMs = performance.now();
    if (nowMs - lastConfettiMsRef.current < 550) return;
    lastConfettiMsRef.current = nowMs;

    const colors = [vibe.primary, vibe.secondary, '#ffffff', '#fde047', '#38bdf8'];
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const cornerCount = isMobile ? 20 : 35;
    const topCenterCount = isMobile ? 18 : 30;

    try {
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
      confetti.reset();

      confetti({
        particleCount: cornerCount,
        angle: 58,
        spread: 100,
        startVelocity: 68,
        gravity: 0.95,
        decay: 0.92,
        ticks: 145,
        scalar: 1,
        zIndex: 50,
        origin: { x: 0.0, y: 0.98 },
        colors,
      });
      confetti({
        particleCount: cornerCount,
        angle: 122,
        spread: 100,
        startVelocity: 68,
        gravity: 0.95,
        decay: 0.92,
        ticks: 145,
        scalar: 1,
        zIndex: 50,
        origin: { x: 1.0, y: 0.98 },
        colors,
      });

      confettiTimerRef.current = setTimeout(() => {
        confetti({
          particleCount: cornerCount,
          angle: 330,
          spread: 95,
          startVelocity: 48,
          gravity: 0.9,
          drift: 0.3,
          decay: 0.92,
          ticks: 150,
          scalar: 1,
          zIndex: 50,
          origin: { x: 0.0, y: 0.02 },
          colors,
        });
        confetti({
          particleCount: cornerCount,
          angle: 210,
          spread: 95,
          startVelocity: 48,
          gravity: 0.9,
          drift: -0.3,
          decay: 0.92,
          ticks: 150,
          scalar: 1,
          zIndex: 50,
          origin: { x: 1.0, y: 0.02 },
          colors,
        });
        confetti({
          particleCount: topCenterCount,
          angle: 270,
          spread: 160,
          startVelocity: 36,
          gravity: 0.9,
          decay: 0.92,
          ticks: 150,
          scalar: 1,
          zIndex: 50,
          origin: { x: 0.5, y: 0.0 },
          colors,
        });
      }, 120);
    } catch {}
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Global Pulse',
          text: `${currentEvent.subtitle} — Explore Global Pulse!`,
          url: window.location.href,
        });
        return;
      }
    } catch {}

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch {}

    showToast('Copy the page URL from your browser address bar to share!');
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (feedbackSending) return;
    setFeedbackSending(true);
    try {
      const ok = await livePulse.submitFeedback({
        rating: feedbackRating,
        message: feedbackText,
        city: activeSection === 'new-year' ? activeStop.city : 'Global Pulse Hub',
      });
      if (!ok) throw new Error('Feedback API failed');
      setFeedbackSent(true);
      setFeedbackText('');
      setFeedbackOpen(false);
      showToast('Thanks for celebrating with us! Your feedback was saved.');
    } catch {
      showToast('Could not save feedback right now — try again on the live link.');
    } finally {
      setFeedbackSending(false);
    }
  };

  const highlights = CITY_HIGHLIGHTS[activeStop.id] || CITY_HIGHLIGHTS.india;
  const filteredHighlights =
    archiveFilter === 'All'
      ? highlights
      : highlights.filter((item) => item.format === archiveFilter);

  const musicLabel = !musicEnabled
    ? 'Music: OFF'
    : audioUnlocked
    ? 'Music: ON'
    : 'Tap for Audio';

  return (
    <div
      className="min-h-screen flex flex-col justify-between text-slate-100 relative overflow-x-clip transition-colors duration-700"
      style={{
        backgroundColor: vibe.deep,
        backgroundImage: `radial-gradient(circle at 18% 18%, ${vibe.primary}38 0%, transparent 48%), radial-gradient(circle at 84% 24%, ${vibe.secondary}36 0%, transparent 50%)`,
      }}
    >
      {!isWatchingVideo && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 transition-colors duration-700"
            style={{ backgroundColor: musicEnabled && audioUnlocked ? lighting.tint : 'transparent' }}
          />
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            style={{ animationDuration: `${lighting.waveDuration}s` }}
            className={`absolute inset-x-0 bottom-0 h-[44vh] w-full opacity-40 ${reducedMotion ? '' : 'animate-wave'}`}
          >
            <path
              d="M0,192 C240,96 420,288 720,192 C1020,96 1220,280 1440,176 L1440,420 L0,420 Z"
              fill={`${vibe.primary}35`}
            />
            <path
              d="M0,256 C300,170 540,340 840,232 C1120,130 1280,260 1440,218 L1440,420 L0,420 Z"
              fill={`${vibe.secondary}3d`}
            />
          </svg>
        </div>
      )}

      <WeatherOverlay
        mode={activeSection === 'new-year' ? weather.mode : 'clear'}
        primary={vibe.primary}
        secondary={vibe.secondary}
        durationScale={speedScale}
        paused={reducedMotion || isWatchingVideo}
      />

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[999] px-4 py-2.5 rounded-2xl bg-slate-950/95 border border-white/20 text-xs sm:text-sm text-white shadow-2xl flex items-center gap-2"
          >
            <BellRing className="w-4 h-4 shrink-0" style={{ color: vibe.primary }} />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 w-full max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-500"
              style={{
                background: `linear-gradient(135deg, ${vibe.primary}38, ${vibe.secondary}38)`,
                border: `1px solid ${vibe.primary}77`,
                boxShadow: `0 0 24px ${vibe.primary}45`,
              }}
              title={activeSection === 'new-year' ? `${previewStop.city}, ${previewStop.country}` : 'Global Pulse'}
            >
              {activeSection === 'new-year' ? (
                <CountryFlag stopId={previewStop.id} fallback={previewStop.flag} className="w-7 h-5" />
              ) : (
                <Compass className="w-5 h-5 text-sky-300" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className="text-lg sm:text-2xl font-extrabold tracking-tight"
                  style={{
                    backgroundImage: `linear-gradient(90deg, #ffffff, ${vibe.primary}, ${vibe.secondary})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Global Pulse
                </h1>

                {activeSection === 'new-year' && (
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      hasActiveLiveCity
                        ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        hasActiveLiveCity ? 'bg-rose-400 animate-pulse' : 'bg-amber-400'
                      }`}
                    />
                    {hasActiveLiveCity ? 'LIVE STREAMS ON' : 'NEW YEAR • 2027 REWIND'}
                  </span>
                )}

                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-200 border border-emerald-400/30"
                  title={`Total unique visitors: ${livePulse.totalVisitors} • Peak live: ${livePulse.peakOnline}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <Users className="w-3 h-3" />
                  <span>{livePulse.online} live</span>
                  {livePulse.totalVisitors > livePulse.online && (
                    <span className="text-emerald-300/75 hidden sm:inline">
                      • {livePulse.totalVisitors} visited
                    </span>
                  )}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300/85">
                {musicEnabled && !audioUnlocked
                  ? 'Browser autoplay is locked until your first click — tap anywhere to start MoodSynth'
                  : activeSection === 'new-year'
                  ? currentEvent.subtitle
                  : 'Modular live-experience hub — new interactive pulses coming soon'}
              </p>
            </div>
          </div>

          <div className="relative z-50 flex flex-wrap items-center gap-2.5">
            <div className="relative z-50 inline-flex items-center rounded-xl border border-white/15 bg-slate-950/75">
              <button
                type="button"
                data-music-control="true"
                onClick={toggleMusic}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-l-xl text-xs sm:text-sm font-semibold text-white cursor-pointer transition"
                style={{
                  backgroundColor:
                    musicEnabled && audioUnlocked ? `${vibe.primary}38` : 'rgba(255,255,255,0.06)',
                }}
              >
                <Music
                  className="w-4 h-4"
                  style={{ color: musicEnabled && audioUnlocked ? vibe.primary : '#fbbf24' }}
                />
                {musicLabel}
              </button>
              <MoodDropdown
                value={musicMood}
                onChange={handleMoodChange}
                vibe={vibe}
                disabled={!audioUnlocked}
              />
            </div>

            <button
              type="button"
              onClick={triggerFireworks}
              className="group relative overflow-hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-950 cursor-pointer transition-transform active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${vibe.primary}, ${vibe.secondary})`,
                boxShadow: `0 0 22px ${vibe.primary}60`,
              }}
            >
              <Sparkles className="w-4 h-4" />
              Celebrate
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Share'}
            </button>
          </div>
        </header>

        {/* Top-Level Global Pulse Sections Navigation */}
        <nav
          aria-label="Global Pulse Sections"
          className="relative z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-2 bg-slate-950/55 border border-white/12"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-bold text-slate-400 px-1.5">
              <Layers className="w-3.5 h-3.5" style={{ color: vibe.primary }} />
              Sections
            </span>
            {PULSE_SECTIONS.map((sec) => {
              const isCurrent = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSectionSelect(sec.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer"
                  style={{
                    backgroundColor: isCurrent ? `${vibe.primary}2b` : 'rgba(255,255,255,0.04)',
                    borderColor: isCurrent ? `${vibe.primary}aa` : 'rgba(255,255,255,0.1)',
                    color: isCurrent ? '#ffffff' : '#cbd5e1',
                    boxShadow: isCurrent ? `0 0 18px ${vibe.primary}30` : undefined,
                  }}
                >
                  <span>{sec.label}</span>
                  <span
                    className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md"
                    style={{
                      backgroundColor: isCurrent ? `${vibe.primary}35` : 'rgba(255,255,255,0.08)',
                      color: isCurrent ? '#ffffff' : '#94a3b8',
                    }}
                  >
                    {sec.badge}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-400 hidden md:inline">
            {PULSE_SECTIONS.find((s) => s.id === activeSection)?.description}
          </span>
        </nav>

        {/* SECTION 1: NEW YEAR */}
        {activeSection === 'new-year' && (
          <section aria-label="New Year Section">
            {streams.length > 0 && (
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">
                    Streams in {activeStop.city}:
                  </span>
                  {streams.map((st, idx) => (
                    <button
                      type="button"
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
                  New Year Section • Hover or tap any city to preview vibe, clock &amp; weather
                </span>
              </div>
            )}

            <main className="relative z-10 mt-4 grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
              {!theaterExpanded && (
                <section className="xl:col-span-3 rounded-3xl p-4 bg-slate-950/55 border border-white/12 flex flex-col justify-between space-y-2.5">
                  <div className="flex items-center justify-between px-1 pb-1">
                    <h2 className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                      Midnight Wave Radar
                    </h2>
                    <span className="text-[10px] text-slate-400">UTC+13 → World</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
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
              )}

              <div className={`${theaterExpanded ? 'xl:col-span-12' : 'xl:col-span-6'} relative flex flex-col`}>
                {!isWatchingVideo && (
                  <div
                    className="pointer-events-none absolute -inset-2 rounded-[2rem] blur-2xl opacity-55 transition-all duration-700"
                    style={{
                      background: `linear-gradient(120deg, ${vibe.primary}66, ${vibe.secondary}66)`,
                    }}
                  />
                )}

                <div className="relative flex-1 flex flex-col rounded-3xl overflow-hidden bg-slate-950/95 border border-white/15 shadow-2xl">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-4 sm:px-5 py-3 bg-white/[0.05] border-b border-white/10">
                    <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                      <Tv className="w-4 h-4 shrink-0" style={{ color: vibe.primary }} />
                      <CountryFlag stopId={activeStop.id} fallback={activeStop.flag} className="w-5 h-3.5" />
                      <span className="font-semibold text-white truncate">
                        {activeStream.label || activeStop.city}
                      </span>
                      <span className="text-slate-500 hidden sm:inline">•</span>
                      <span className="text-slate-300 hidden 2xl:inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {activeStop.landmark}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setStageMode('live')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border cursor-pointer transition"
                        style={{
                          backgroundColor:
                            stageMode === 'live'
                              ? isCurrentStreamEnded
                                ? 'rgba(245, 158, 11, 0.28)'
                                : liveEmbedId
                                ? 'rgba(225, 29, 72, 0.35)'
                                : `${vibe.primary}2b`
                              : 'rgba(255,255,255,0.08)',
                          borderColor:
                            stageMode === 'live'
                              ? isCurrentStreamEnded
                                ? 'rgba(251, 191, 36, 0.8)'
                                : liveEmbedId
                                ? 'rgba(244, 63, 94, 0.85)'
                                : `${vibe.primary}99`
                              : 'transparent',
                        }}
                      >
                        {isCurrentStreamEnded ? (
                          <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                        ) : (
                          <Radio
                            className={`w-3.5 h-3.5 ${liveEmbedId ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`}
                          />
                        )}
                        {isCurrentStreamEnded ? '2027 Rewind' : liveEmbedId ? 'Watch Live' : 'Live Status'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setStageMode('highlights')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border cursor-pointer transition"
                        style={{
                          backgroundColor:
                            stageMode === 'highlights' ? `${vibe.primary}2b` : 'rgba(255,255,255,0.08)',
                          borderColor:
                            stageMode === 'highlights' ? `${vibe.primary}99` : 'transparent',
                        }}
                      >
                        <Film className="w-3.5 h-3.5" style={{ color: vibe.primary }} />
                        Past Rewind
                      </button>

                      <button
                        type="button"
                        onClick={() => setStageMode('shorts')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border cursor-pointer transition"
                        style={{
                          backgroundColor:
                            stageMode === 'shorts' ? `${vibe.primary}2b` : 'rgba(255,255,255,0.08)',
                          borderColor: stageMode === 'shorts' ? `${vibe.primary}99` : 'transparent',
                        }}
                      >
                        <Clapperboard className="w-3.5 h-3.5 text-sky-300" />
                        Shorts &amp; Archive
                      </button>

                      <button
                        type="button"
                        onClick={() => setTheaterExpanded((v) => !v)}
                        title={theaterExpanded ? 'Exit stretched view' : 'Stretch player'}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white/10 hover:bg-white/15 text-slate-100 cursor-pointer transition"
                      >
                        {theaterExpanded ? (
                          <>
                            <Minimize2 className="w-3.5 h-3.5" />
                            Shrink
                          </>
                        ) : (
                          <>
                            <Maximize2 className="w-3.5 h-3.5" />
                            Stretch
                          </>
                        )}
                      </button>

                      <a
                        href={watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600/85 hover:bg-rose-600 text-xs font-semibold text-white transition"
                      >
                        YouTube
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div
                    className={`relative flex-1 ${
                      theaterExpanded ? 'min-h-[68vh]' : 'min-h-[340px] sm:min-h-[380px]'
                    } w-full bg-slate-950 flex flex-col justify-between overflow-hidden`}
                  >
                    {isWatchingVideo ? (
                      <div className="relative flex-1 flex flex-col w-full h-full bg-black">
                        {isCurrentStreamEnded && (
                          <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-400/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                              Live stream ended • Playing 2027 Celebration Rewind ({activeStop.city})
                            </span>
                            <span className="text-[11px] text-amber-100/80">
                              Explore other cities in Midnight Wave Radar
                            </span>
                          </div>
                        )}
                        <iframe
                          key={liveEmbedId}
                          src={`https://www.youtube.com/embed/${liveEmbedId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                          title={`${activeStop.city} New Year 2027 Stream`}
                          className="w-full flex-1 min-h-[300px] sm:min-h-[360px]"
                          style={{ transform: 'translateZ(0)' }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                        <div className="px-4 py-2 bg-slate-950 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isCurrentStreamEnded ? 'bg-amber-400' : 'bg-rose-500 animate-pulse'
                              }`}
                            />
                            {isCurrentStreamEnded
                              ? `Live stream ended • Replaying 2027 stream (${activeStop.city})`
                              : `Watching live inside Global Pulse • ${activeStop.city}`}
                          </span>
                          <a
                            href={watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-semibold"
                          >
                            Stream blocked or buffering? Open on YouTube
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <>
                        <SafeImage
                          src={(selectedArchiveItem || highlights[0]).image}
                          alt={activeStop.city}
                          primary={vibe.primary}
                          secondary={vibe.secondary}
                          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 transition-all duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/35" />

                        {stageMode === 'highlights' && (
                          <>
                            <div className="relative z-10 px-5 pt-5 flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <span
                                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/15"
                                  style={{ backgroundColor: `${vibe.primary}25` }}
                                >
                                  Clickable Rewind &amp; Past NYE Clips • {activeStop.city}
                                </span>
                                <h2 className="text-lg sm:text-xl font-bold text-white mt-2">
                                  Relive {activeStop.city}&apos;s Midnight Magic
                                </h2>
                              </div>
                              {selectedArchiveItem && (
                                <div className="flex items-center gap-2 bg-slate-950/85 border border-white/15 rounded-xl px-3 py-2 text-xs">
                                  <span className="text-slate-300 truncate max-w-[180px]">
                                    {selectedArchiveItem.title}
                                  </span>
                                  <a
                                    href={selectedArchiveItem.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-rose-300 hover:text-rose-200"
                                  >
                                    Watch <ExternalLink className="w-3 h-3" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedArchiveItem(null)}
                                    aria-label="Clear selected clip"
                                    className="text-slate-400 hover:text-white cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="relative z-10 pb-5 overflow-hidden">
                              <div className={`${reducedMotion ? 'flex overflow-x-auto' : 'animate-filmstrip'} gap-3 px-4`}>
                                {[...highlights, ...highlights].map((item, i) => (
                                  <button
                                    type="button"
                                    key={`${item.id}-${i}`}
                                    onClick={() => {
                                      setSelectedArchiveItem(item);
                                      window.open(item.url, '_blank', 'noopener,noreferrer');
                                    }}
                                    className="group w-56 sm:w-64 shrink-0 rounded-2xl overflow-hidden border border-white/15 hover:border-white/40 bg-slate-900/85 shadow-lg text-left transition cursor-pointer"
                                  >
                                    <div className="relative h-28 sm:h-32 w-full overflow-hidden">
                                      <SafeImage
                                        src={item.image}
                                        alt={item.title}
                                        primary={vibe.primary}
                                        secondary={vibe.secondary}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/85 text-[10px] font-semibold text-white border border-white/15">
                                        <Play className="w-2.5 h-2.5" style={{ color: vibe.primary }} />
                                        {item.format}
                                      </span>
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
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}

                        {stageMode === 'shorts' && (
                          <div className="relative z-10 p-5 flex flex-col justify-between h-full">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h2 className="text-base sm:text-lg font-bold text-white">
                                  {activeStop.city} Shorts &amp; Past Celebrations
                                </h2>
                                <p className="text-xs text-slate-300">
                                  Open recorded fireworks, Shorts cuts, and prior-year countdowns on YouTube.
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {['All', 'Shorts', 'Replay', 'Archive'].map((tab) => (
                                  <button
                                    type="button"
                                    key={tab}
                                    onClick={() => setArchiveFilter(tab)}
                                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                                    style={{
                                      backgroundColor:
                                        archiveFilter === tab ? `${vibe.primary}30` : 'rgba(255,255,255,0.06)',
                                      borderColor:
                                        archiveFilter === tab ? `${vibe.primary}aa` : 'rgba(255,255,255,0.14)',
                                    }}
                                  >
                                    {tab}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                              {filteredHighlights.map((item) => (
                                <a
                                  key={item.id}
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group rounded-2xl overflow-hidden border border-white/15 hover:border-white/40 bg-slate-900/85 transition"
                                >
                                  <div className="h-24 w-full overflow-hidden">
                                    <SafeImage
                                      src={item.image}
                                      alt={item.title}
                                      primary={vibe.primary}
                                      secondary={vibe.secondary}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                  </div>
                                  <div className="p-2.5">
                                    <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                                      <span style={{ color: vibe.primary }}>
                                        {item.year} • {item.format}
                                      </span>
                                      <ExternalLink className="w-3 h-3 text-slate-400" />
                                    </div>
                                    <div className="text-xs font-semibold text-white truncate mt-0.5">
                                      {item.title}
                                    </div>
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {stageMode === 'live' && (
                          <div className="relative z-10 my-auto text-center px-6 max-w-md mx-auto space-y-3">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30">
                              {isCurrentStreamEnded
                                ? 'Live stream ended'
                                : "Live Stream Didn't Start Yet • Coming Soon"}
                            </span>
                            <h2 className="text-lg sm:text-xl font-bold text-white inline-flex items-center justify-center gap-2">
                              <CountryFlag stopId={activeStop.id} fallback={activeStop.flag} className="w-6 h-4" />
                              <span>{activeStream.label || activeStop.city}</span>
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-300">
                              {isCurrentStreamEnded
                                ? 'This city already welcomed 2027! Watch highlights on YouTube or switch cities in the radar.'
                                : `As soon as the broadcast goes live (${activeStop.utcLabel}), the stream will embed right inside this screen.`}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                              {!isCurrentStreamEnded && (
                                <button
                                  type="button"
                                  onClick={toggleNotify}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 cursor-pointer"
                                  style={{ backgroundColor: vibe.primary }}
                                >
                                  <Bell className="w-3.5 h-3.5" />
                                  {notifyArmed ? 'Alert Armed' : 'Notify When Live Starts'}
                                </button>
                              )}
                              <a
                                href={watchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-white"
                              >
                                Open on YouTube
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {!theaterExpanded && (
                <aside className="xl:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4">
                  <div className="rounded-3xl p-5 bg-slate-950/60 border border-white/15 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 font-semibold text-white">
                          <Clock className="w-3.5 h-3.5" style={{ color: vibe.primary }} />
                          {previewStop.city}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {previewStop.id === 'world'
                            ? 'Global Multi-Timezone Coverage'
                            : `${countdown.localDateDay} • ${countdown.dayPhase}`}
                        </div>
                      </div>
                      {previewStop.id !== 'world' && (
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 whitespace-nowrap">
                            <WeatherIcon mode={weather.mode} dayPhase={countdown.dayPhase} color={vibe.primary} />
                            {weather.temp !== null ? `${weather.temp}°C • ${weather.label}` : weather.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/10 font-mono whitespace-nowrap">
                            {countdown.localTime}
                          </span>
                        </div>
                      )}
                    </div>

                    {previewStop.id === 'world' ? (
                      <div className="py-4 px-3 text-center rounded-2xl bg-white/5 border border-white/15 space-y-1">
                        <p className="text-sm font-bold text-white">🌍 Live Around The World</p>
                        <p className="text-xs text-slate-300">
                          Hong Kong, Bangkok, Taipei, Seoul &amp; India highlights in one global feed.
                        </p>
                      </div>
                    ) : countdown.isCelebrated ? (
                      <div className="py-5 px-3 text-center rounded-2xl bg-white/10 border border-white/20 space-y-1">
                        <p className="text-lg font-bold text-white">🎉 Happy New Year, {previewStop.city}!</p>
                        {isStopStreamEnded(previewStop, (previewStop.streams || [])[0]) && (
                          <p className="text-xs text-amber-300 font-semibold">
                            Live stream ended • 2027 Rewind available
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <p className="text-xs uppercase tracking-widest text-slate-400 mb-3">
                          Countdown ({previewStop.utcLabel})
                        </p>
                        <div className="grid grid-cols-4 gap-2">
                          <CountdownUnit value={countdown.days} label="Days" primary={vibe.primary} secondary={vibe.secondary} />
                          <CountdownUnit value={countdown.hours} label="Hrs" primary={vibe.primary} secondary={vibe.secondary} />
                          <CountdownUnit value={countdown.minutes} label="Min" primary={vibe.primary} secondary={vibe.secondary} />
                          <CountdownUnit value={countdown.seconds} label="Sec" primary={vibe.primary} secondary={vibe.secondary} />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="rounded-3xl p-5 bg-slate-950/55 border border-white/12 flex flex-col justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-white mb-1.5">✨ Host&apos;s Lounge Note</h2>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{currentEvent.hostNote}</p>
                    </div>

                    {!feedbackSent ? (
                      <div className="pt-2 border-t border-white/10">
                        {!feedbackOpen ? (
                          <button
                            type="button"
                            onClick={() => setFeedbackOpen(true)}
                            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 transition cursor-pointer"
                          >
                            ★ Leave a Quick Vibe / Feedback
                          </button>
                        ) : (
                          <form onSubmit={handleFeedbackSubmit} className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-slate-300">Rate the lounge:</span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setFeedbackRating(star)}
                                    className="p-1 cursor-pointer"
                                    aria-label={`Rate ${star} stars`}
                                  >
                                    <Star
                                      className="w-5 h-5"
                                      fill={star <= feedbackRating ? '#fbbf24' : 'none'}
                                      color={star <= feedbackRating ? '#fbbf24' : '#64748b'}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input
                              type="text"
                              value={feedbackText}
                              onChange={(e) => setFeedbackText(e.target.value)}
                              maxLength={200}
                              placeholder="Drop a wish or quick feedback..."
                              className="w-full px-3 py-2 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-white/45"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setFeedbackOpen(false)}
                                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={feedbackSending}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-slate-950 cursor-pointer disabled:opacity-60"
                                style={{ backgroundColor: vibe.primary }}
                              >
                                <Send className="w-3.5 h-3.5" />
                                {feedbackSending ? 'Sending...' : 'Send'}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-white/10 text-xs text-emerald-300 font-medium">
                        ✓ Feedback recorded — Happy New Year 2027!
                      </div>
                    )}

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{livePulse.online} online • {livePulse.totalVisitors} total</span>
                      <span style={{ color: vibe.primary }}>{previewStop.utcLabel}</span>
                    </div>
                  </div>
                </aside>
              )}
            </main>
          </section>
        )}

        {/* SECTION 2: NEXT PULSE (FUTURE MODULAR SLOT) */}
        {activeSection === 'next-pulse' && (
          <section
            aria-label="Next Pulse Section"
            className="relative z-10 mt-6 rounded-3xl p-8 sm:p-12 bg-slate-950/65 border border-white/15 shadow-2xl text-center max-w-3xl mx-auto space-y-5"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-200 border border-sky-400/30">
              <Compass className="w-3.5 h-3.5 text-sky-300" />
              Next Global Pulse Module • In Progress
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Something New Is Brewing Here
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto">
              Global Pulse is evolving beyond New Year into a multi-section platform. This
              dedicated section is ready for our next purpose-built experience—whether it&apos;s a
              live global event tracker, interactive generator, or real-time community space.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSectionSelect('new-year')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 cursor-pointer transition-transform active:scale-95"
                style={{
                  background: `linear-gradient(135deg, ${vibe.primary}, ${vibe.secondary})`,
                }}
              >
                <Sparkles className="w-4 h-4" />
                Back to New Year 2027
              </button>
            </div>
          </section>
        )}
      </div>

      <footer className="relative z-10 w-full max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Global Pulse • {activeSection === 'new-year' ? 'New Year 2027 Section' : 'Next Pulse Lab'}</span>
        <span>Built by Monomoy Dikshit</span>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <GlobalPulseErrorBoundary>
      <GlobalPulseApp />
    </GlobalPulseErrorBoundary>
  );
}