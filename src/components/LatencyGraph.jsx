import { useEffect, useRef } from 'react';

export function LatencyGraph({ samples, title, legend, t }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const parent = canvas.parentElement;
    const draw = () => {
      const width = parent.clientWidth;
      const height = 220;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      const left = 42;
      const right = width - 8;
      const top = 14;
      const bottom = height - 27;
      const graphHeight = bottom - top;
      const scale = (value) => bottom - (Math.min(value, 500) / 500) * graphHeight;
      context.fillStyle = 'rgba(77, 185, 111, 0.09)';
      context.fillRect(left, scale(150), right - left, bottom - scale(150));
      context.fillStyle = 'rgba(231, 183, 69, 0.10)';
      context.fillRect(left, scale(300), right - left, scale(150) - scale(300));
      context.fillStyle = 'rgba(230, 93, 82, 0.11)';
      context.fillRect(left, top, right - left, scale(300) - top);

      context.font = '11px system-ui, sans-serif';
      context.fillStyle = '#819085';
      context.textAlign = 'right';
      [0, 150, 300, 500].forEach((value) => {
        const y = scale(value);
        context.strokeStyle = 'rgba(140, 155, 143, 0.16)';
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(right, y);
        context.stroke();
        context.fillText(`${value}${t.axisMs}`, left - 8, y + 4);
      });

      const points = samples.slice(-30);
      if (points.length > 1) {
        context.beginPath();
        let started = false;
        points.forEach((sample, index) => {
          if (!Number.isFinite(sample.latency)) {
            started = false;
            return;
          }
          const x = left + (index / Math.max(points.length - 1, 1)) * (right - left);
          const y = scale(sample.latency);
          if (!started) {
            context.moveTo(x, y);
            started = true;
          } else {
            context.lineTo(x, y);
          }
        });
        context.strokeStyle = '#b9f36b';
        context.lineWidth = 2.5;
        context.lineJoin = 'round';
        context.lineCap = 'round';
        context.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [samples]);

  const latest = [...samples].reverse().find((sample) => Number.isFinite(sample.latency));

  return (
    <section className="panel graph-panel" aria-labelledby="graph-title">
      <div className="panel-heading">
        <h2 id="graph-title">{title}</h2>
        <span className="graph-legend"><i aria-hidden="true" /> {legend}</span>
      </div>
      <canvas ref={canvasRef} role="img" aria-label={`${title}. ${t.latency}: ${latest ? `${Math.round(latest.latency)} ${t.milliseconds}` : t.noSamples}.`} />
      <p className="sr-only">
        {samples.map((sample) => Number.isFinite(sample.latency) ? `${Math.round(sample.latency)} ${t.milliseconds}` : t.probeFailed).join(', ') || t.noSamples}.
      </p>
    </section>
  );
}
