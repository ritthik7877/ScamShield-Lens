export function PreCallCheck({ t, onRun, checking, secondsRemaining, result, history }) {
  return (
    <section className="panel pre-call-panel" aria-labelledby="pre-call-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{t.check}</p>
          <h2 id="pre-call-title">{t.checkDescription}</h2>
        </div>
        <span className="check-icon" aria-hidden="true">↗</span>
      </div>
      <button className="primary-button" type="button" onClick={onRun} disabled={checking}>
        {checking ? t.secondsRemaining(secondsRemaining) : t.startCheck}
      </button>
      {result && (
        <div className={`check-result ${result.ready ? 'result-ready' : 'result-risky'}`} role="status" aria-live="polite">
          <span aria-hidden="true">{result.ready ? '✓' : '!'}</span>
          <strong>{result.ready ? t.ready : t.notReady}</strong>
          <span>{result.score}/100</span>
        </div>
      )}
      <div className="history">
        <h3>{t.history}</h3>
        {history.length ? (
          <ul>
            {history.map((item) => (
              <li key={item.id}>
                <span className={`history-dot ${item.ready ? 'history-good' : 'history-risky'}`} aria-hidden="true" />
                <span>{new Date(item.date).toLocaleString()}</span>
                <strong>{item.ready ? t.ready : t.notReady}</strong>
                <span>{item.score}/100</span>
              </li>
            ))}
          </ul>
        ) : <p className="empty-history">{t.noHistory}</p>}
      </div>
    </section>
  );
}
