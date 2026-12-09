const verdictDetails = {
  GOOD: { emoji: '🟢', label: 'GOOD', color: 'good' },
  OKAY: { emoji: '🟡', label: 'OKAY', color: 'okay' },
  RISKY: { emoji: '🔴', label: 'RISKY', color: 'risky' },
};

export function VerdictCard({ verdict, text, online, t, trendText }) {
  const detail = verdictDetails[verdict.status];

  return (
    <section className={`verdict-card verdict-${detail.color}`} aria-labelledby="verdict-heading">
      <div className="verdict-topline">
        <span className="live-indicator"><span className="live-dot" />{t.live}</span>
        <span className={`network-state ${online ? 'is-online' : 'is-offline'}`}>
          <span aria-hidden="true">{online ? '●' : '○'}</span> {online ? t.online : t.offline}
        </span>
      </div>
      <div className="verdict-content">
        <div className="verdict-icon" aria-hidden="true">{detail.emoji}</div>
        <div className="verdict-copy">
          <span className="eyebrow">{t[detail.label.toLowerCase()]}</span>
          <h2 id="verdict-heading">{text}</h2>
        </div>
        <div className="score" aria-label={`${verdict.score} ${t.scoreOutOf}`}>
          <strong>{verdict.score}</strong><span>/100</span>
        </div>
      </div>
      <div className="verdict-bottom">
        <span>{t.trend[verdict.trend]}</span>
        <span aria-hidden="true">·</span>
        <span>{trendText}</span>
      </div>
      {verdict.dropWarning && (
        <p className="drop-warning" role="status"><span aria-hidden="true">⚠</span> {t.dropWarning}</p>
      )}
    </section>
  );
}
