# Global Pulse — Interactive New Year's Eve 2027 Platform

[![Live Demo](https://img.shields.io/badge/Live_Demo-global--pulse--theta.vercel.app-00d4ff?style=for-the-badge&logo=vercel&logoColor=white)](https://global-pulse-theta.vercel.app)
[![Repository](https://img.shields.io/badge/GitHub-MONOMOY29%2Fglobal--pulse-181717?style=for-the-badge&logo=github)](https://github.com/MONOMOY29/global-pulse)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Tone.js](https://img.shields.io/badge/Audio-Tone.js_Web_Audio-ff2e93?style=for-the-badge)](https://tonejs.github.io)

**Global Pulse** is an interactive, timezone-synchronized New Year's Eve 2027 web experience that tracks midnight as it rolls across the globe—from **Auckland (`UTC+13`)** to **New York City (`UTC-5`)**. Built as a unified 3-column bento command stage, each destination hub pairs real-time local clocks, day-phase tracking, and live Open-Meteo weather overlays with continuous pre-celebration highlight reels, hover-reactive ambient aurora lighting, and uninterrupted synthesized mood music.

---

## Architecture & Stage Layout

| Stage Zone | Component | Role |
| :--- | :--- | :--- |
| **Left Wing** | **Midnight Wave Radar** | Unified vertical tracker for all 8 global hubs (`UTC+13` → `UTC-5`) with live local time, day-phase indicators (`Early Morning`, `Morning`, `Noon`, `Afternoon`, `Evening`, `Night`), and hover-preview triggers. |
| **Center Theater** | **Pre-Live Rewind & Stream Stage** | Multi-spot switcher per city, continuous pause-on-hover highlight filmstrip, **Live Status** fallback mode with alert notifications, and direct YouTube Live launch links. |
| **Right Wing** | **Telemetry & Lounge Panel** | Real-time city countdown (`Days / Hrs / Min / Sec`), local temperature and sky condition badge, and the **Host's Lounge Note**. |

---

## Key Features

- **Unified Midnight Wave Radar (`UTC+13` → `UTC-5`):** Navigate seamlessly across **Auckland**, **Sydney**, **Tokyo**, **Kolkata & New Delhi**, **Dubai**, **London**, **Rio de Janeiro**, and **New York City**, with per-timezone countdowns, local dates, and day-phase awareness.
- **Hover-Reactive Ambient Lighting:** Gliding across cities in the Midnight Wave Radar dynamically shifts the radial aurora palette, pointer light aura, animated SVG wave layers, and right-wing telemetry preview to match each destination's signature color profile.
- **Live Local Weather Overlays:** Queries **Open-Meteo** (keyless, refreshed every 10 minutes) to render real-time temperatures, sky conditions, and matching full-screen atmospheric particle overlays (`snow`, `rain`, `mist`, or `clear` ambient glow).
- **Pre-Live Rewind & Multi-Spot Theater:** Cycles continuous city highlight cards before live broadcasts start, supports multi-venue switching within a hub (e.g., *Kolkata • Park Street*, *Mumbai • Marine Drive*, *New Delhi • India Gate*), and includes a one-click **Live Status** toggle with live-start alert notifications.
- **Persistent Mood-Based Audio (`Tone.js`):** Client-side `MoodSynth` engine with four switchable presets—**Chill Jolly**, **Funk Party**, **Calm Energy**, and **Crazy NYE**—that modulates aurora and wave pulse cadence while continuing uninterrupted across city selections.
- **Celebration Bursts & Native Sharing:** Dual-corner `canvas-confetti` fireworks synced to the active city's color palette plus Web Share API / one-click clipboard link sharing.

---

## Tech Stack

- **Frontend & Styling:** React, Vite, Tailwind CSS
- **Motion & Celebration Effects:** Framer Motion, `canvas-confetti`
- **Procedural Audio Synthesis:** Tone.js (`PolySynth`, `MonoSynth`, `Reverb`, `Filter`, `Limiter`)
- **Icons & Weather Telemetry:** Lucide React, Open-Meteo Forecast API

---

## Project Structure

```text
global-pulse/
├── public/
├── src/
│   ├── data/
│   │   └── events.json          # City stops, timezones, landmarks & YouTube stream configs
│   ├── hooks/
│   │   ├── useCityWeather.js    # Keyless Open-Meteo weather fetcher & atmospheric overlay mapper
│   │   └── useCountdown.js      # Timezone-aware midnight countdown, local clock & day-phase hook
│   ├── utils/
│   │   └── moodAudio.js         # Persistent Tone.js MoodSynth engine & 4 mood presets
│   ├── App.jsx                  # 3-column bento stage, Midnight Wave Radar, theater & lighting
│   ├── index.css                # Tailwind configuration & keyframe animations (waves, marquee, weather)
│   └── main.jsx                 # React application entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## Local Development

1. **Clone the repository**
   ```bash
   git clone [https://github.com/MONOMOY29/global-pulse.git](https://github.com/MONOMOY29/global-pulse.git)
   cd global-pulse
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

4. **Build for production**
   ```bash
   npm run build
   ```

---

## Configuration & Event Reuse (`src/data/events.json`)

Global Pulse is data-driven and can be reconfigured for any global countdown or multi-city live event by editing `src/data/events.json`:

- **`targetIso` & `timezone`:** Set each stop's target midnight timestamp and IANA timezone identifier (e.g., `Asia/Kolkata`, `Pacific/Auckland`).
- **`streams`:** Add or swap verified `watchUrl` links for multi-venue switching inside each city hub.
- **Automatic Deployment:** Pushing updates to `main` triggers an automatic production build and deployment on Vercel.

---

## Author

**Monomoy Dikshit**
- **Live App:** [global-pulse-theta.vercel.app](https://global-pulse-theta.vercel.app)
- **GitHub:** [@MONOMOY29](https://github.com/MONOMOY29)
- **LinkedIn:** [linkedin.com/in/monomoy-dikshit-064391344](https://www.linkedin.com/in/monomoy-dikshit-064391344)
- **Email:** `tanushree.kht@gmail.com`