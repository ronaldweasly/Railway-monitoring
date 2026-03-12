import React from 'react';

export function pad(v: number): string {
  return String(v).padStart(2, '0');
}

export function formatUTC(now: Date): string {
  return `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
}

export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function statusClass(level: string): string {
  if (level === 'critical' || level === 'emergency' || level === 'Sensor Fault Detected') {
    return 'status-critical';
  }
  if (level === 'warning' || level === 'Calibration Required') {
    return 'status-warning';
  }
  return 'status-healthy';
}

export function sparkline(values: number[]): string {
  if (!values.length) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1 || 1)) * 100;
      const y = 100 - ((v - min) / range) * 100;
      return `${x},${y}`;
    })
    .join(' ');
}

export function lineOption(labels: string[], values: number[], color: string, suffix: string) {
  return {
    animationDuration: 700,
    animationEasing: 'cubicOut',
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#11161D',
      borderColor: '#1E2A38',
      borderWidth: 1,
      textStyle: { color: '#E6EDF3', fontFamily: 'Plus Jakarta Sans' },
      valueFormatter: (v: number) => `${v}${suffix}`,
    },
    grid: { left: 12, right: 8, top: 22, bottom: 22, containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#1E2A38' } },
      axisLabel: { color: '#9CA3AF', fontFamily: 'JetBrains Mono', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: 'rgba(156,163,175,0.15)' } },
      axisLabel: { color: '#9CA3AF', fontFamily: 'JetBrains Mono', fontSize: 10 },
    },
    series: [
      {
        data: values,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2, color, shadowColor: color, shadowBlur: 8 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: `${color}66` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
      },
    ],
  };
}

export function GaugeCard({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const gaugeColor = pct >= 85 ? '#EF4444' : pct >= 65 ? '#FACC15' : '#22C55E';
  return (
    <article className="gauge-card">
      <div className="gauge-ring" style={{ background: `conic-gradient(${gaugeColor} ${pct}%, #1B2430 ${pct}% 100%)` }}>
        <div className="gauge-inner">
          <strong>{value.toFixed(1)}</strong>
          <span>{unit}</span>
        </div>
      </div>
      <p>{label}</p>
    </article>
  );
}
