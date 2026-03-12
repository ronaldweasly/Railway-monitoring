import React from 'react';
import { useFleet } from '../context/FleetContext';
import { AnalyticsChart } from '../charts/AnalyticsChart';
import { lineOption } from '../utils/helpers';

export function AnalyticsPage() {
  const { analytics, fleet } = useFleet();

  const healthyCount = fleet.filter((l) => l.telemetry.severity === 'healthy').length;
  const warningCount = fleet.filter((l) => l.telemetry.severity === 'warning').length;
  const criticalCount = fleet.filter((l) => l.telemetry.severity === 'critical').length;

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Analytics Dashboard</h2>
          <p className="page-subtitle">Trend visualization and fleet performance analytics</p>
        </div>
      </div>

      {/* Summary row */}
      <section className="ops-grid cols-3">
        {analytics.kpis.slice(0, 3).map((kpi) => (
          <article key={kpi.label} className="ops-panel stat-mini">
            <p className="stat-mini-label">{kpi.label}</p>
            <strong className="stat-mini-value">{kpi.value}</strong>
            <span className="stat-mini-delta" style={{ color: kpi.tone === 'critical' ? '#EF4444' : kpi.tone === 'warning' ? '#FACC15' : '#22C55E' }}>{kpi.delta}</span>
          </article>
        ))}
      </section>

      {/* Charts */}
      <section className="ops-grid charts-2">
        <AnalyticsChart
          title="Engine Temperature Over Time"
          subtitle="Thermal curve analysis"
          option={lineOption(analytics.labels, analytics.engineTemperatureTrend, '#00C2FF', '°C')}
          height={280}
        />
        <AnalyticsChart
          title="Brake Pressure Trend"
          subtitle="Brake line integrity monitor"
          option={lineOption(analytics.labels, analytics.brakePressureTrend, '#22C55E', ' bar')}
          height={280}
        />
        <AnalyticsChart
          title="Wheel Vibration Waveform"
          subtitle="Bogie/bearing trend analysis"
          option={lineOption(analytics.labels, analytics.wheelVibrationTrend, '#FACC15', ' mm/s')}
          height={280}
        />
        <AnalyticsChart
          title="Failure Probability Trend"
          subtitle="ML model prediction confidence"
          option={lineOption(analytics.labels, analytics.failureProbabilityTrend, '#EF4444', '%')}
          height={280}
        />
      </section>

      {/* Distribution Bar */}
      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">FLEET DISTRIBUTION</p>
            <h3>Health Status Breakdown</h3>
          </div>
        </div>
        <div className="health-bar-container">
          <div className="health-bar">
            {fleet.length > 0 && (
              <>
                <div className="health-segment healthy" style={{ width: `${(healthyCount / fleet.length) * 100}%` }} />
                <div className="health-segment warning" style={{ width: `${(warningCount / fleet.length) * 100}%` }} />
                <div className="health-segment critical" style={{ width: `${(criticalCount / fleet.length) * 100}%` }} />
              </>
            )}
          </div>
          <div className="health-bar-legend mono">
            <span><i className="dot healthy" /> Healthy: {healthyCount}</span>
            <span><i className="dot warning" /> Warning: {warningCount}</span>
            <span><i className="dot critical" /> Critical: {criticalCount}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
