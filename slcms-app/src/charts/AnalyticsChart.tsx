import React from 'react';
import ReactECharts from 'echarts-for-react';

interface AnalyticsChartProps {
  title: string;
  subtitle: string;
  option: object;
  height?: number;
}

export function AnalyticsChart({ title, subtitle, option, height = 280 }: AnalyticsChartProps) {
  return (
    <section className="ops-panel chart-panel" data-reveal>
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Telemetry Chart</p>
          <h3>{title}</h3>
        </div>
        <span className="mono panel-subtitle">{subtitle}</span>
      </div>
      <ReactECharts option={option} style={{ height }} opts={{ renderer: 'svg' }} />
    </section>
  );
}