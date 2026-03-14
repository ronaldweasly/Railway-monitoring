import React from 'react';
import { useFleet } from '../context/FleetContext';
import { AnalyticsChart } from '../charts/AnalyticsChart';
import { lineOption, statusClass } from '../utils/helpers';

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

      <section className="ops-grid cols-3">
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">MTBF (Mean Time Between Failure)</p>
          <strong className="stat-mini-value mono">{analytics.mtbfHours.toFixed(1)} h</strong>
          <span className="stat-mini-delta">Average run time between predicted major failures</span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">MTTR (Mean Time To Repair)</p>
          <strong className="stat-mini-value mono">{analytics.mttrHours.toFixed(1)} h</strong>
          <span className="stat-mini-delta">Average time to return unit back to service</span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Reliability Ratio</p>
          <strong className="stat-mini-value mono">{((analytics.mtbfHours / (analytics.mtbfHours + analytics.mttrHours)) * 100).toFixed(1)}%</strong>
          <span className="stat-mini-delta">Higher is better (availability proxy)</span>
        </article>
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

      <section className="ops-grid charts-2">
        <AnalyticsChart
          title="Reliability Curve"
          subtitle="Survival probability over operating hours"
          option={lineOption(analytics.reliabilityLabels, analytics.reliabilityCurve, '#22C55E', '%')}
          height={280}
        />
        <AnalyticsChart
          title="Weibull Distribution"
          subtitle="Failure behavior model (PDF and CDF)"
          option={{
            tooltip: { trigger: 'axis' },
            legend: { data: ['Weibull PDF', 'Weibull CDF'], textStyle: { color: '#7D8590', fontSize: 11 } },
            grid: { left: 44, right: 20, top: 36, bottom: 34 },
            xAxis: {
              type: 'category',
              data: analytics.reliabilityLabels,
              axisLabel: { color: '#7D8590', fontSize: 11 },
              axisLine: { lineStyle: { color: 'rgba(125,133,144,0.35)' } },
            },
            yAxis: {
              type: 'value',
              axisLabel: { color: '#7D8590', fontSize: 11, formatter: '{value}%' },
              splitLine: { lineStyle: { color: 'rgba(125,133,144,0.15)' } },
            },
            series: [
              { name: 'Weibull PDF', type: 'line', smooth: true, showSymbol: false, data: analytics.weibullPdf, lineStyle: { color: '#FACC15', width: 2 } },
              { name: 'Weibull CDF', type: 'line', smooth: true, showSymbol: false, data: analytics.weibullCdf, lineStyle: { color: '#EF4444', width: 2 } },
            ],
          }}
          height={280}
        />
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">COMPONENT LIFECYCLE</p>
            <h3>Lifecycle and Remaining Useful Window</h3>
          </div>
        </div>
        <div className="table-wrap">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Component</th>
                <th>Lifecycle Stage</th>
                <th>Health</th>
                <th>Estimated Hours To Failure</th>
              </tr>
            </thead>
            <tbody>
              {analytics.componentLifecycle.map((item) => (
                <tr key={item.component}>
                  <td><strong>{item.component}</strong></td>
                  <td>
                    <span className={`status-pill ${statusClass(item.lifecycleStage === 'Healthy' ? 'healthy' : item.lifecycleStage === 'Observe' ? 'warning' : 'critical')}`}>
                      {item.lifecycleStage}
                    </span>
                  </td>
                  <td>{item.healthPct.toFixed(1)}%</td>
                  <td>{item.avgHoursToFailure.toFixed(1)} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
