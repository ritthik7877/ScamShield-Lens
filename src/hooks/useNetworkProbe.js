import { useCallback, useEffect, useState } from 'react';
import { calculateStats } from '../lib/stats.js';

const SAMPLE_INTERVAL = 2000;
const REQUEST_TIMEOUT = 3000;
const MAX_SAMPLES = 30;

export function useNetworkProbe() {
  const [samples, setSamples] = useState([]);
  const [probing, setProbing] = useState(true);

  const probe = useCallback(async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    const started = performance.now();
    setProbing(true);

    try {
      const response = await fetch(`/ping.txt?t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Probe returned HTTP ${response.status}`);
      const latency = performance.now() - started;
      setSamples((current) => [...current, { latency, timestamp: Date.now() }].slice(-MAX_SAMPLES));
    } catch (error) {
      setSamples((current) =>
        [...current, { latency: null, failed: true, timestamp: Date.now() }].slice(-MAX_SAMPLES),
      );
    } finally {
      window.clearTimeout(timeout);
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    probe();
    const interval = window.setInterval(probe, SAMPLE_INTERVAL);
    return () => window.clearInterval(interval);
  }, [probe]);

  return { samples, stats: calculateStats(samples), probing };
}
