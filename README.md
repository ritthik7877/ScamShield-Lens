# CallSurvivor

CallSurvivor is a frontend-only, installable web app that estimates whether your current network is ready for a video call and recommends practical next steps. It uses no backend, API keys, analytics, or tracking.

## Problem

Video calls can fail or become frustrating when latency, jitter, packet loss, or available bandwidth changes. CallSurvivor samples the browser's connection to help users spot trouble before joining and while preparing for a call.

## Run locally

```sh
npm install
npm run dev
```

Run the production build with `npm run build`, preview it with `npm run preview`, and run the verdict unit tests with `npm test`.

## System architecture

```mermaid
flowchart TD
  Browser[Browser APIs]
  Probe[useNetworkProbe<br/>2-second /ping.txt probes]
  Info[useConnectionInfo<br/>Network + online status]
  Stats[stats.js<br/>30-sample metrics]
  Verdict[verdict.js<br/>Score + trend]
  App[App.jsx<br/>State + alerts + pre-call checks]
  UI[React components<br/>Verdict, graph, stats, tips, history]
  Storage[localStorage<br/>Preferences + last 10 checks]
  PWA[Service worker<br/>App-shell cache]

  Browser --> Probe
  Browser --> Info
  Probe --> Stats
  Stats --> Verdict
  Info --> App
  Verdict --> App
  App --> UI
  App <--> Storage
  PWA -. caches app assets .-> UI
  Probe -. bypasses cache .-> Ping[/public/ping.txt]
```

The app is a Vite + React single-page application with plain CSS and no charting or UI library. The latency graph is drawn directly on a `<canvas>`. The verdict engine and metric calculations are plain JavaScript modules; the verdict engine is covered by Vitest unit tests. The service worker caches the app shell for offline reopening and deliberately excludes the probe endpoint from caching.

### Project layout

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Composes the dashboard and coordinates language, theme, alerts, pre-call checks, and saved history. |
| `src/hooks/useNetworkProbe.js` | Samples `/ping.txt` every two seconds with a three-second timeout and keeps the latest 30 samples. |
| `src/hooks/useConnectionInfo.js` | Reads supported Network Information API fields and observes online/offline and connection changes. |
| `src/lib/stats.js` | Calculates average latency, jitter, and a packet-loss proxy. |
| `src/lib/verdict.js` | Pure score, verdict, trend, and drop-warning calculation. |
| `src/lib/i18n.js` | English and Tamil UI strings. |
| `src/components/` | Verdict card, canvas latency graph, network stats, tips, and pre-call check/history. |
| `src/styles.css` | Responsive mobile-first layout and dark/light themes. |
| `public/manifest.json`, `public/sw.js`, `public/icon.svg` | Install metadata, offline app-shell caching, and app icon. |
| `public/ping.txt` | Tiny same-origin file used for latency probes. |

## How the score works

1. Every two seconds the browser fetches `/ping.txt?t=<timestamp>` with `cache: "no-store"` and aborts a probe after three seconds.
2. The latest 30 probes provide average successful round-trip latency, population-standard-deviation jitter, and a packet-loss proxy (failed or over-three-second samples divided by all samples).
3. Latency (35%), jitter (25%), loss (25%), and browser-reported downlink (15%) are each mapped to a 0–100 quality value and combined into a rounded score.
4. Scores of 70 or higher are **GOOD** (“Camera ON is safe”), 40–69 are **OKAY** (“Switch to audio only”), and below 40 are **RISKY** (“Call may drop. Turn off camera, move closer to router”).
5. Trend compares average latency in the first and second halves of the most recent ten samples. If the trend is worsening and the score is below 50, the app shows a drop warning and can vibrate/beep. With permission, the browser can notify when the verdict changes to RISKY.

The 10-second pre-call check summarizes probes gathered during the test, shows “Ready to join” for a non-RISKY online result, and saves the latest ten outcomes in localStorage.

## Screenshots

_Screenshot placeholder — add a screenshot of the live dashboard here._

## System workflow

```mermaid
sequenceDiagram
  participant U as User
  participant A as CallSurvivor UI
  participant P as Probe hook
  participant N as Network APIs
  participant V as Verdict engine
  participant L as localStorage

  A->>P: Start probe on page load
  loop Every 2 seconds
    P->>N: Fetch cache-busted /ping.txt (3s timeout)
    N-->>P: Response time or failed sample
    P->>V: Latest rolling samples + network info
    V-->>A: Score, verdict, trend, warning
    A-->>U: Update live card, graph, stats, and tips
  end
  U->>A: Start 10-second pre-call check
  A->>P: Collect samples while countdown runs
  P->>V: Summarize check samples
  V-->>A: Final score and readiness
  A->>L: Save result (keep latest 10)
  A-->>U: Show readiness result and history
```

## Limitations

- `navigator.connection` is not available in every browser. When absent, downlink and connection type are shown as unavailable; the active latency probes still run.
- Browser notification support and permission require a supported browser and a secure context (usually HTTPS or localhost). Sound and vibration also depend on device/browser support and user settings.
- The probe measures access to a tiny same-origin file, not the route, server, or media quality of a future video call. Results can vary with Wi-Fi conditions, VPNs, other traffic, and the call provider.
- Service worker installation requires a secure context. Once installed and loaded at least once, the app shell is available offline; network probes cannot produce meaningful live results while offline.
- The network information API is browser-reported and may be approximate. A pre-call check is a short indicator, not a guarantee of call quality.
