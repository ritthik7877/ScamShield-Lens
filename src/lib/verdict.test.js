import { describe, expect, it } from 'vitest';
import { calculateVerdict, getTrend } from './verdict.js';

const healthy = {
  latency: 45,
  jitter: 8,
  loss: 0,
  downlink: 20,
};

describe('calculateVerdict', () => {
  it('scores a strong connection GOOD', () => {
    const result = calculateVerdict(healthy);
    expect(result.status).toBe('GOOD');
    expect(result.score).toBe(100);
  });

  it('scores a usable but weaker connection OKAY', () => {
    expect(calculateVerdict({
      latency: 210,
      jitter: 70,
      loss: 3,
      downlink: 3,
    }).status).toBe('OKAY');
  });

  it('scores a poor connection RISKY', () => {
    expect(calculateVerdict({
      latency: 900,
      jitter: 250,
      loss: 18,
      downlink: 0.7,
    }).status).toBe('RISKY');
  });

  it('detects an improving trend', () => {
    const samples = [400, 390, 410, 405, 130, 120, 110, 100].map((latency) => ({ latency }));
    expect(getTrend(samples)).toBe('improving');
  });

  it('detects a worsening trend and warns only below 50', () => {
    const samples = [80, 90, 85, 100, 300, 350, 380, 420].map((latency) => ({ latency }));
    const result = calculateVerdict({
      latency: 550,
      jitter: 180,
      loss: 12,
      downlink: 1,
      samples,
    });
    expect(result.trend).toBe('worsening');
    expect(result.dropWarning).toBe(true);
  });

  it('treats a small change as stable', () => {
    expect(getTrend([100, 105, 98, 102, 106, 101].map((latency) => ({ latency }))))
      .toBe('stable');
  });
});
