export function calculateStats(samples) {
  const recent = samples.slice(-30);
  const successful = recent
    .filter((sample) => !sample.failed && Number.isFinite(sample.latency) && sample.latency <= 3000)
    .map((sample) => sample.latency);
  const average = successful.length
    ? successful.reduce((total, latency) => total + latency, 0) / successful.length
    : null;
  const jitter = successful.length
    ? Math.sqrt(
        successful.reduce((total, latency) => total + (latency - average) ** 2, 0) /
          successful.length,
      )
    : null;
  const lost = recent.filter(
    (sample) => sample.failed || !Number.isFinite(sample.latency) || sample.latency > 3000,
  ).length;

  return {
    latency: average,
    jitter,
    loss: recent.length ? (lost / recent.length) * 100 : null,
    samples: recent,
  };
}
