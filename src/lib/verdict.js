function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function quality(value, thresholds) {
  if (!Number.isFinite(value)) return 0;
  if (value <= thresholds[0]) return 100;
  if (value >= thresholds[3]) return 0;
  if (value <= thresholds[1]) {
    return 100 - ((value - thresholds[0]) / (thresholds[1] - thresholds[0])) * 20;
  }
  if (value <= thresholds[2]) {
    return 80 - ((value - thresholds[1]) / (thresholds[2] - thresholds[1])) * 40;
  }
  return 40 - ((value - thresholds[2]) / (thresholds[3] - thresholds[2])) * 40;
}

export function getTrend(samples = []) {
  const recent = samples.slice(-10);
  if (recent.length < 4) return 'stable';

  const midpoint = Math.floor(recent.length / 2);
  const averageLatency = (items) => {
    const values = items
      .filter((sample) => !sample.failed)
      .map((sample) => sample.latency)
      .filter((value) => Number.isFinite(value) && value <= 3000);
    if (!values.length) return Infinity;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  };

  const first = averageLatency(recent.slice(0, midpoint));
  const second = averageLatency(recent.slice(midpoint));
  if (!Number.isFinite(first) && !Number.isFinite(second)) return 'stable';
  if (!Number.isFinite(first)) return 'improving';
  if (!Number.isFinite(second)) return 'worsening';

  const change = second - first;
  const threshold = Math.max(12, first * 0.15);
  if (change > threshold) return 'worsening';
  if (change < -threshold) return 'improving';
  return 'stable';
}

export function calculateVerdict({ latency, jitter, loss, downlink, samples = [] }) {
  const latencyScore = quality(latency, [80, 150, 300, 1000]);
  const jitterScore = quality(jitter, [20, 50, 100, 300]);
  const lossScore = quality(loss, [0, 1, 5, 20]);
  const downlinkScore = quality(-downlink, [-10, -5, -2, -0.5]);
  const score = Math.round(
    clamp(
      latencyScore * 0.35 +
        jitterScore * 0.25 +
        lossScore * 0.25 +
        downlinkScore * 0.15,
      0,
      100,
    ),
  );
  const status = score >= 70 ? 'GOOD' : score >= 40 ? 'OKAY' : 'RISKY';
  const trend = getTrend(samples);

  return {
    score,
    status,
    trend,
    dropWarning: trend === 'worsening' && score < 50,
  };
}
