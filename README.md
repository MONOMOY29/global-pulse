# Global Pulse — Interactive New Year's Eve 2027 Platform

**Live Demo:** [global-pulse-theta.vercel.app](https://global-pulse-theta.vercel.app)  
**Repository:** [github.com/MONOMOY29/global-pulse](https://github.com/MONOMOY29/global-pulse)

Global Pulse is an interactive, timezone-synchronized New Year's Eve web experience that follows midnight around the world—from Auckland (`UTC+13`) to New York City (`UTC-5`). Before live broadcasts kick off, each city hub acts as a pre-celebration lounge with continuous highlight reels, live local weather overlays, hover-reactive ambient lighting, and persistent synthesized mood music.

---

## Key Features

- **Chronological Midnight Route (`UTC+13` → `UTC-5`):** Switch seamlessly across **Auckland**, **Sydney**, **Tokyo**, **Kolkata & New Delhi**, **Dubai**, **London**, **Rio de Janeiro**, and **New York City**, with real-time per-timezone countdowns and local clocks.
- **Hover-Reactive Ambient Stage:** Gliding across city tabs dynamically shifts the radial aurora palette, cursor light aura, and animated SVG wave layers to match each destination's signature vibe.
- **Live Local Weather Overlays:** Fetches current conditions via **Open-Meteo** (keyless) and renders matching atmospheric overlays (`snow`, `rain`, `mist`, or `clear` ambient particles).
- **Pre-Live Rewind & Highlights Filmstrip:** Displays a continuous, pause-on-hover highlight carousel for each city before broadcasts begin, paired with a clean **Live Status** view, live alert toggle, and direct YouTube Live launch link.
- **Persistent Mood-Based Audio (`Tone.js`):** Client-side `MoodSynth` engine with four switchable presets—**Chill Jolly**, **Funk Party**, **Calm Energy**, and **Crazy NYE**—that modulates aurora/wave pulse cadence and keeps playing uninterrupted across city tab switches.
- **Celebration Effects & Sharing:** Dual-corner `canvas-confetti` bursts synced to the active city palette and native Web Share / clipboard link sharing.

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Motion & Effects:** Framer Motion, `canvas-confetti`
- **Audio Synthesis:** Tone.js (`PolySynth`, `MonoSynth`, `Reverb`, `Filter`, `Limiter`)
- **Icons & Data:** Lucide React, Open-Meteo Weather API

---

## Project Structure

```text
global-pulse/
├── public/
├── src/
│   ├── data/
│   │   └── events.json          # City stops, timezones, landmarks & YouTube stream configs
│   ├── hooks/
│   │   ├── useCityWeather.js    # Keyless Open-Meteo weather fetcher & overlay mode mapper
│   │   └── useCountdown.js      # Timezone-aware midnight countdown & local clock hook
│   ├── utils/
│   │   └── moodAudio.js         # Persistent Tone.js MoodSynth engine & mood presets
│   ├── App.jsx                  # Main stage, chronological tabs, highlights & lighting
│   ├── index.css                # Tailwind setup & keyframe animations (aurora, waves, marquee)
│   └── main.jsx                 # React entry point
├── index.html
├── package.json
└── vite.config.js
```
Local Setup


Clone the repository

Bash
git clone [https://github.com/MONOMOY29/global-pulse.git](https://github.com/MONOMOY29/global-pulse.git)
cd global-pulse
Install dependencies

Bash
npm install
Start the development server

Bash
npm run dev
Open http://localhost:5173 in your browser.

Build for production

Bash
npm run build
