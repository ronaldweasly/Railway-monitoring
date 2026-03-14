import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Shield, TrainFront, Wrench } from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { EngineAssistantPanel } from '../components/EngineAssistantPanel';
import { sparkline, statusClass } from '../utils/helpers';

export function DashboardPage() {
  const { fleet, alerts, maintenanceForecast, faultStream, analytics, topRiskLocomotives } = useFleet();
  const navigate = useNavigate();

  const formatTrend = (series: number[], lowerIsBetter = false) => {
    if (series.length < 2) return { text: '0.0%', color: '#7D8590' };
    const baselineWindow = series.slice(0, Math.max(1, series.length - 1));
    const baseline = baselineWindow.reduce((sum, value) => sum + value, 0) / baselineWindow.length;
    const latest = series[series.length - 1];
    const rawChange = ((latest - baseline) / Math.max(Math.abs(baseline), 1)) * 100;
    const effectiveChange = lowerIsBetter ? -rawChange : rawChange;
    const color = effectiveChange > 1 ? '#22C55E' : effectiveChange < -1 ? '#EF4444' : '#7D8590';
    const sign = rawChange >= 0 ? '+' : '';
    return { text: `${sign}${rawChange.toFixed(1)}%`, color };
  };

  const activeLocomotives = useMemo(() => fleet.filter((l) => l.status === 'Running').length, [fleet]);
  const criticalFailures = useMemo(() => fleet.filter((l) => l.telemetry.severity === 'critical').length, [fleet]);
  const warningCount = useMemo(() => fleet.filter((l) => l.telemetry.severity === 'warning').length, [fleet]);
  const healthyCount = useMemo(() => fleet.filter((l) => l.telemetry.severity === 'healthy').length, [fleet]);
  const fleetHealth = fleet.length
    ? Math.round((fleet.reduce((s, l) => s + l.healthScore, 0) / fleet.length) * 10) / 10
    : 0;
  const avgFailureProbability = fleet.length
    ? (fleet.reduce((sum, loco) => sum + loco.telemetry.failure_probability, 0) / fleet.length) * 100
    : 0;
  const next6hRisk = maintenanceForecast.filter((item) => item.failureWindow === '1-3 hours' || item.failureWindow === '3-6 hours').length;
  const pressureIndex = Math.round(
    Math.min(
      100,
      criticalFailures * 4.5
      + warningCount * 1.8
      + avgFailureProbability * 0.35
      + next6hRisk * 2.4,
    ),
  );

  const fleetTrend = formatTrend(analytics.engineTemperatureTrend, true);
  const healthTrend = formatTrend(analytics.failureProbabilityTrend, true);
  const alertsTrend = formatTrend(analytics.anomalyTrend, true);
  const maintenanceTrend = formatTrend(analytics.failureProbabilityTrend);

  const recentFaults = useMemo(() => {
    const sorted = [...faultStream].sort((left, right) => right.timestamp - left.timestamp);
    const seen = new Set<string>();
    const unique: typeof faultStream = [];

    for (const event of sorted) {
      const timeBucket = Math.floor(event.timestamp / 600000);
      const signature = `${event.locomotiveId}::${event.faultType}::${event.severity}::${timeBucket}`;
      if (seen.has(signature)) continue;
      seen.add(signature);
      unique.push(event);
      if (unique.length >= 8) break;
    }

    return unique;
  }, [faultStream]);

  const kpiCards = [
    {
      title: 'Total Fleet',
      value: fleet.length,
      subtitle: `${activeLocomotives} active`,
      trend: fleetTrend,
      icon: TrainFront,
      color: '#00C2FF',
      series: analytics.engineTemperatureTrend.map((v) => Math.round(v)),
    },
    {
      title: 'Fleet Health',
      value: `${fleetHealth}%`,
      subtitle: `${healthyCount} healthy units`,
      trend: healthTrend,
      icon: Shield,
      color: '#22C55E',
      series: analytics.brakePressureTrend.map((v) => Math.round(v * 10)),
    },
    {
      title: 'Active Alerts',
      value: alerts.length,
      subtitle: `${criticalFailures} critical`,
      trend: alertsTrend,
      icon: AlertTriangle,
      color: criticalFailures > 0 ? '#EF4444' : '#FACC15',
      series: analytics.anomalyTrend.map((v) => Math.round(v)),
    },
    {
      title: 'Maintenance Queue',
      value: maintenanceForecast.length,
      subtitle: 'Pending actions',
      trend: maintenanceTrend,
      icon: Wrench,
      color: '#A78BFA',
      series: analytics.failureProbabilityTrend.map((v) => Math.round(v)),
    },
  ];

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">System Overview</h2>
          <p className="page-subtitle">Mission-critical fleet telemetry, risk posture, and decision support for national rail operations.</p>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="ops-grid cards-4 dashboard-span-12">
          {kpiCards.map((card) => (
            <article key={card.title} className="kpi-card telemetry-card">
              <div className="kpi-header">
                <p className="kpi-title">{card.title}</p>
                <div className="kpi-icon" style={{ '--kpi-color': card.color } as React.CSSProperties}>
                  <card.icon size={16} />
                </div>
              </div>
              <strong className="kpi-value">{card.value}</strong>
              <span className="kpi-subtitle">{card.subtitle}</span>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="kpi-sparkline">
                <polyline points={sparkline(card.series)} style={{ stroke: card.color }} />
              </svg>
              <div className="kpi-trend-row">
                <span className="kpi-trend-label">Trend</span>
                <span className="kpi-trend" style={{ color: card.trend.color }}>{card.trend.text}</span>
              </div>
            </article>
          ))}
        </section>

        <section className="ops-grid cols-3 dashboard-span-12">
          <article className="ops-panel stat-mini risk-emphasis critical-zone">
            <p className="stat-mini-label">Operational Pressure Index</p>
            <strong className="stat-mini-value">{pressureIndex}/100</strong>
            <span className="stat-mini-delta" style={{ color: pressureIndex > 70 ? '#EF4444' : pressureIndex > 45 ? '#FACC15' : '#22C55E' }}>
              {pressureIndex > 70 ? 'High intervention required' : pressureIndex > 45 ? 'Elevated monitoring' : 'Stable operating window'}
            </span>
          </article>
          <article className="ops-panel stat-mini risk-emphasis warning-zone">
            <p className="stat-mini-label">Avg Failure Probability</p>
            <strong className="stat-mini-value mono">{avgFailureProbability.toFixed(1)}%</strong>
            <span className="stat-mini-delta">Model-wide rolling baseline</span>
          </article>
          <article className="ops-panel stat-mini risk-emphasis healthy-zone">
            <p className="stat-mini-label">Next 6h Risk Queue</p>
            <strong className="stat-mini-value">{next6hRisk}</strong>
            <span className="stat-mini-delta">Units needing near-term action</span>
          </article>
        </section>

        <section className="dashboard-two-col dashboard-two-col-ai dashboard-span-12">
          <article className="ops-panel analytics-console">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">OPERATIONS ANALYTICS</p>
                <h3>Fleet Condition Distribution</h3>
              </div>
              <button className="panel-action" onClick={() => navigate('/analytics')}>Open Analytics →</button>
            </div>

            <div className="ops-grid cols-3 compact-grid">
              <article className="ops-panel distribution-card telemetry-module">
                <div className="distribution-ring healthy"><span>{healthyCount}</span></div>
                <div>
                  <strong>Healthy</strong>
                  <p className="mono">{fleet.length ? Math.round((healthyCount / fleet.length) * 100) : 0}% of fleet</p>
                </div>
              </article>
              <article className="ops-panel distribution-card telemetry-module">
                <div className="distribution-ring warning"><span>{warningCount}</span></div>
                <div>
                  <strong>Warning</strong>
                  <p className="mono">{fleet.length ? Math.round((warningCount / fleet.length) * 100) : 0}% of fleet</p>
                </div>
              </article>
              <article className="ops-panel distribution-card telemetry-module">
                <div className="distribution-ring critical"><span>{criticalFailures}</span></div>
                <div>
                  <strong>Critical</strong>
                  <p className="mono">{fleet.length ? Math.round((criticalFailures / fleet.length) * 100) : 0}% of fleet</p>
                </div>
              </article>
            </div>
          </article>

          <article className="ops-panel ai-console">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">ANALYSIS CONSOLE</p>
                <h3>Engine AI Assistant</h3>
              </div>
              <span className="mono text-muted">Online</span>
            </div>
            <EngineAssistantPanel fleet={fleet} alerts={alerts} maintenanceForecast={maintenanceForecast} />
          </article>
        </section>

        <section className="dashboard-two-col dashboard-span-12">
          <article className="ops-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">HIGH PRIORITY</p>
                <h3>Top Risk Locomotives</h3>
              </div>
              <button className="panel-action" onClick={() => navigate('/fleet')}>View All Fleet →</button>
            </div>
            <div className="table-wrap">
              <table className="ops-table mono">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Class</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Health</th>
                    <th>Risk Component</th>
                    <th>Failure Window</th>
                  </tr>
                </thead>
                <tbody>
                  {topRiskLocomotives.slice(0, 8).map((loco) => (
                    <tr key={loco.id} className="clickable-row" onClick={() => navigate(`/locomotive/${loco.id}`)}>
                      <td><strong>{loco.id}</strong></td>
                      <td>{loco.classCode}</td>
                      <td>{loco.region}</td>
                      <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.status}</span></td>
                      <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.healthScore}%</span></td>
                      <td>{loco.telemetry.predicted_component}</td>
                      <td>{loco.failureWindow}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="ops-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">LIVE FEED</p>
                <h3>Recent Fault Events</h3>
              </div>
              <button className="panel-action" onClick={() => navigate('/faults')}>View All Faults →</button>
            </div>
            <div className="fault-stream">
              {recentFaults.map((event) => (
                <article key={`${event.locomotiveId}-${event.faultType}`} className={`fault-item ${event.severity === 'critical' ? 'critical' : ''}`}>
                  <span className="mono">{new Date(event.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  <strong>{event.locomotiveId}</strong>
                  <span>{event.faultType}</span>
                  <span className={`status-pill ${statusClass(event.severity)}`}>{event.severity.toUpperCase()}</span>
                  <span className="fault-action">{event.recommendedAction}</span>
                </article>
              ))}
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
