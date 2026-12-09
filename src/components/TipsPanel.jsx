export function TipsPanel({ tips, title }) {
  return (
    <section className="panel tips-panel" aria-labelledby="tips-heading">
      <div className="panel-heading">
        <h2 id="tips-heading">{title}</h2>
        <span className="tips-spark" aria-hidden="true">✳</span>
      </div>
      <ol className="tips-list">
        {tips.map((tip, index) => (
          <li key={tip}><span className="tip-number">{String(index + 1).padStart(2, '0')}</span><span>{tip}</span></li>
        ))}
      </ol>
    </section>
  );
}
