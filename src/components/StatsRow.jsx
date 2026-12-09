function format(value, unit, decimals = 0) {
  return Number.isFinite(value) ? `${value.toFixed(decimals)}${unit}` : '—';
}

export function StatsRow({ stats, connection, labels, title }) {
  const items = [
    { label: labels.latency, value: format(stats.latency, ' ms') },
    { label: labels.jitter, value: format(stats.jitter, ' ms') },
    { label: labels.loss, value: format(stats.loss, '%', 1) },
    { label: labels.downlink, value: format(connection.downlink, ' Mbps', 1) },
    { label: labels.connection, value: connection.effectiveType || '—' },
  ];

  return (
    <section className="stats-row" aria-label={title}>
      {items.map((item) => (
        <div className="stat" key={item.label}>
          <span className="stat-label">{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </section>
  );
}
