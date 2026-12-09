import { useEffect, useMemo, useRef, useState } from 'react';
import { LatencyGraph } from './components/LatencyGraph.jsx';
import { PreCallCheck } from './components/PreCallCheck.jsx';
import { StatsRow } from './components/StatsRow.jsx';
import { TipsPanel } from './components/TipsPanel.jsx';
import { VerdictCard } from './components/VerdictCard.jsx';
import { useConnectionInfo } from './hooks/useConnectionInfo.js';
import { useNetworkProbe } from './hooks/useNetworkProbe.js';
import { translations } from './lib/i18n.js';
import { calculateVerdict } from './lib/verdict.js';

const HISTORY_KEY = 'callsurvivor-history';

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(stored) ? stored.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function playAlert() {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 660;
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.25);
  oscillator.onended = () => context.close();
}

export default function App() {
  const { samples, stats } = useNetworkProbe();
  const connection = useConnectionInfo();
  const [language, setLanguage] = useState(() => localStorage.getItem('callsurvivor-language') || 'en');
  const [theme, setTheme] = useState(() => localStorage.getItem('callsurvivor-theme') || 'dark');
  const [muted, setMuted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(10);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  const previousWarning = useRef(false);
  const previousStatus = useRef(null);
  const samplesRef = useRef(samples);
  samplesRef.current = samples;
  const t = translations[language];

  const verdict = useMemo(() => {
    if (!connection.online) {
      return { score: 0, status: 'RISKY', trend: 'stable', dropWarning: false };
    }
    return calculateVerdict({
      ...stats,
      downlink: connection.downlink,
      samples,
    });
  }, [connection.downlink, connection.online, samples, stats]);

  const verdictText = verdict.status === 'GOOD'
    ? t.cameraSafe
    : verdict.status === 'OKAY'
      ? t.audioOnly
      : t.risky;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('callsurvivor-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('callsurvivor-language', language);
  }, [language]);

  useEffect(() => {
    const changedToRisky = previousStatus.current !== null &&
      verdict.status === 'RISKY' &&
      previousStatus.current !== 'RISKY';
    const changedToWarning = verdict.dropWarning && !previousWarning.current;
    if (changedToRisky && notificationPermission === 'granted' && 'Notification' in window) {
      new Notification('CallSurvivor', { body: t.risky, icon: '/icon.svg' });
    }
    if (changedToWarning) {
      if ('vibrate' in navigator) navigator.vibrate([180, 90, 180]);
      if (!muted) playAlert();
    }
    previousWarning.current = verdict.dropWarning;
    previousStatus.current = verdict.status;
  }, [muted, notificationPermission, t.risky, verdict.dropWarning, verdict.status]);

  const requestNotifications = async () => {
    if (!('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    setNotificationPermission(await Notification.requestPermission());
  };

  const runCheck = async () => {
    if (checking) return;
    setChecking(true);
    setResult(null);
    setSecondsRemaining(10);
    const started = Date.now();
    const timer = window.setInterval(() => {
      setSecondsRemaining(Math.max(0, 10 - Math.floor((Date.now() - started) / 1000)));
    }, 250);
    await new Promise((resolve) => window.setTimeout(resolve, 10000));
    window.clearInterval(timer);

    const currentSamples = samplesRef.current;
    const recent = currentSamples.filter((sample) => sample.timestamp >= started);
    const measured = recent.length
      ? recent
      : currentSamples.slice(-5);
    const testStats = measured.reduce(
      (aggregate, sample) => {
        if (!sample.failed && Number.isFinite(sample.latency) && sample.latency <= 3000) {
          aggregate.latencies.push(sample.latency);
        } else {
          aggregate.lost += 1;
        }
        return aggregate;
      },
      { latencies: [], lost: 0 },
    );
    const average = testStats.latencies.length
      ? testStats.latencies.reduce((sum, value) => sum + value, 0) / testStats.latencies.length
      : null;
    const jitter = testStats.latencies.length
      ? Math.sqrt(testStats.latencies.reduce((sum, value) => sum + (value - average) ** 2, 0) / testStats.latencies.length)
      : null;
    const checked = calculateVerdict({
      latency: average,
      jitter,
      loss: measured.length ? (testStats.lost / measured.length) * 100 : 100,
      downlink: connection.downlink,
      samples: measured,
    });
    const entry = {
      id: `${Date.now()}-${Math.random()}`,
      date: new Date().toISOString(),
      score: checked.score,
      ready: connection.online && checked.status !== 'RISKY',
    };
    setResult(entry);
    const updated = [entry, ...history].slice(0, 10);
    setHistory(updated);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    setChecking(false);
  };

  const statusLabel = { GOOD: t.good, OKAY: t.okay, RISKY: t.risk }[verdict.status];

  return (
    <main className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label={t.brandHome}>
          <span className="brand-mark" aria-hidden="true">⌁</span>
          <span>Call<span>Survivor</span></span>
        </a>
        <p className="tagline">{t.tagline}</p>
        <div className="header-controls">
          <button className="icon-button language-button" type="button" onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} aria-label={t.changeLanguage}>
            {t.language}
          </button>
          <button className="icon-button" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? t.themeLight : t.themeDark}>
            {theme === 'dark' ? '☼' : '☾'}
          </button>
        </div>
      </header>

      <div className="dashboard">
        <section className="hero-column">
          <div className="section-intro">
            <span className="section-kicker">{t.sectionKicker}</span>
            <h1>{t.heroFirst}<br /><span>{t.heroSecond}</span></h1>
          </div>

          <VerdictCard
            verdict={verdict}
            text={verdictText}
            online={connection.online}
            t={t}
            trendText={statusLabel}
          />

          <div className="alert-controls">
            <button type="button" className="text-button" onClick={() => setMuted(!muted)} aria-pressed={muted}>
              <span aria-hidden="true">{muted ? '◌' : '◖'}</span> {muted ? t.unmute : t.mute}
            </button>
            <button type="button" className="text-button" onClick={requestNotifications} disabled={notificationPermission === 'granted'}>
              <span aria-hidden="true">♧</span> {notificationPermission === 'granted' ? t.alertsEnabled : notificationPermission === 'unsupported' ? t.notificationsUnavailable : t.alerts}
            </button>
          </div>

          <StatsRow stats={stats} connection={connection} labels={t} title={t.networkStatistics} />

          <LatencyGraph samples={samples} title={t.stability} legend={t.latencyLegend} t={t} />
        </section>

        <aside className="side-column">
          <TipsPanel tips={t.tipsByStatus[verdict.status]} title={t.tips} />
          <PreCallCheck
            t={t}
            onRun={runCheck}
            checking={checking}
            secondsRemaining={secondsRemaining}
            result={result}
            history={history}
          />
          <div className="privacy-note"><span aria-hidden="true">◈</span> {t.footer}</div>
        </aside>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${t.live}: ${statusLabel}. ${verdictText}. ${t.score}: ${verdict.score} ${t.scoreOutOf}.`}
      </p>
    </main>
  );
}
