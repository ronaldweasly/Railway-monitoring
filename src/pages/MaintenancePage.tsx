import React from 'react';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function MaintenancePage() {
  const { maintenanceForecast } = useFleet();

  const severityWeight = (severity: string) => {
    if (severity === 'critical') return 18;
    if (severity === 'warning') return 8;
    return 2;
  };

  const windowWeight = (window: string) => {
    if (window === '1-3 hours') return 25;
    if (window === '3-6 hours') return 18;
    if (window === '6-12 hours') return 10;
    return 5;
  };

  const slaTarget = (window: string) => {
    if (window === '1-3 hours') return '< 45 min';
    if (window === '3-6 hours') return '< 2 h';
    if (window === '6-12 hours') return '< 4 h';
    return '< 8 h';
  };

  const prioritizedQueue = [...maintenanceForecast]
    .map((item) => {
      const priorityScore = Math.round(
        item.failureProbability * 52
        + (100 - item.healthScore) * 0.26
        + windowWeight(item.failureWindow)
        + severityWeight(item.severity),
      );
      return {
        ...item,
        priorityScore,
      };
    })
    .sort((left, right) => right.priorityScore - left.priorityScore);

  const emergencyCount = prioritizedQueue.filter((item) => item.failureWindow === '1-3 hours').length;
  const nearTermCount = prioritizedQueue.filter((item) => item.failureWindow === '3-6 hours' || item.failureWindow === '1-3 hours').length;
  const avgQueueRisk = prioritizedQueue.length
    ? (prioritizedQueue.reduce((sum, item) => sum + item.failureProbability, 0) / prioritizedQueue.length) * 100
    : 0;

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Predictive Maintenance</h2>
          <p className="page-subtitle">ML-driven failure probabilities and recommended maintenance actions</p>
        </div>
        <div className="page-badge mono">{maintenanceForecast.length} pending</div>
      </div>

      <section className="ops-grid cols-3">
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Emergency Tickets</p>
          <strong className="stat-mini-value">{emergencyCount}</strong>
          <span className="stat-mini-delta" style={{ color: emergencyCount > 0 ? '#EF4444' : '#22C55E' }}>
            {emergencyCount > 0 ? 'Immediate dispatch required' : 'No immediate breakdown risk'}
          </span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Near-Term Interventions</p>
          <strong className="stat-mini-value">{nearTermCount}</strong>
          <span className="stat-mini-delta">1-6 hour failure window</span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Average Queue Risk</p>
          <strong className="stat-mini-value mono">{avgQueueRisk.toFixed(1)}%</strong>
          <span className="stat-mini-delta">Prioritized by probability and health debt</span>
        </article>
      </section>

      <section className="ops-panel visual-panel">
        <div>
          <p className="panel-kicker">AI VISUAL BRIEF</p>
          <h3>Predictive Maintenance Flow</h3>
          <p className="panel-subtitle">Synthetic AI-style image illustrating queue escalation, intervention windows, and failure trajectory shaping.</p>
        </div>
        <img src="/ai/maintenance-ai.svg" alt="AI generated maintenance workflow visual" className="panel-visual-img" />
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">PREDICTIVE ENGINE</p>
            <h3>Maintenance Forecast Queue</h3>
          </div>
        </div>
        <div className="table-wrap table-wrap--tall">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Locomotive ID</th>
                <th>Class</th>
                <th>Component</th>
                <th>Failure Probability</th>
                <th>Health Score</th>
                <th>Estimated Failure Time</th>
                <th>Priority Score</th>
                <th>SLA Target</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {prioritizedQueue.map((item, i) => (
                <tr key={`${item.locomotiveId}-${item.component}-${i}`}>
                  <td><strong className="loco-id">{item.locomotiveId}</strong></td>
                  <td>{item.classCode}</td>
                  <td>{item.component}</td>
                  <td><span className={`status-pill ${statusClass(item.severity)}`}>{Math.round(item.failureProbability * 100)}%</span></td>
                  <td>{item.healthScore}%</td>
                  <td>{item.failureWindow}</td>
                  <td>
                    <span className={`status-pill ${item.priorityScore >= 88 ? 'status-critical' : item.priorityScore >= 70 ? 'status-warning' : 'status-healthy'}`}>
                      {item.priorityScore}
                    </span>
                  </td>
                  <td>{slaTarget(item.failureWindow)}</td>
                  <td className="action-cell">{item.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
