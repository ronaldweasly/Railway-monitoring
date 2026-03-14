import React from 'react';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function AlertCenterPage() {
  const { alerts } = useFleet();
  const severityRank: Record<string, number> = { emergency: 3, critical: 2, warning: 1 };

  const prioritizedAlerts = [...alerts].sort((left, right) => {
    const severityGap = (severityRank[right.severity] ?? 0) - (severityRank[left.severity] ?? 0);
    if (severityGap !== 0) return severityGap;
    const probabilityGap = right.failureProbability - left.failureProbability;
    if (probabilityGap !== 0) return probabilityGap;
    return right.timestamp - left.timestamp;
  });

  const pendingAlerts = prioritizedAlerts.filter((alert) => !alert.acknowledged);
  const escalationCandidates = pendingAlerts.filter((alert) => alert.failureProbability >= 0.85).length;
  const emergencyCount = prioritizedAlerts.filter((alert) => alert.severity === 'emergency').length;
  const criticalCount = prioritizedAlerts.filter((alert) => alert.severity === 'critical').length;

  const ageInMinutes = (timestamp: number) => Math.max(1, Math.floor((Date.now() - timestamp) / 60000));

  const escalationLabel = (alert: { failureProbability: number; timestamp: number; acknowledged: boolean }) => {
    if (alert.acknowledged) return 'Acknowledged';
    const age = ageInMinutes(alert.timestamp);
    if (alert.failureProbability >= 0.88 || age >= 20) return 'Escalate L2';
    if (alert.failureProbability >= 0.72 || age >= 10) return 'Monitor Closely';
    return 'Track';
  };

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Alert Center</h2>
          <p className="page-subtitle">Centralized alert management and acknowledgment system</p>
        </div>
        <div className="page-badge mono">{alerts.filter((a) => !a.acknowledged).length} unacknowledged</div>
      </div>

      <section className="ops-grid cols-3">
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Emergency Alerts</p>
          <strong className="stat-mini-value">{emergencyCount}</strong>
          <span className="stat-mini-delta" style={{ color: emergencyCount > 0 ? '#EF4444' : '#22C55E' }}>
            {emergencyCount > 0 ? 'Immediate triage required' : 'No emergency incidents'}
          </span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Critical Alerts</p>
          <strong className="stat-mini-value">{criticalCount}</strong>
          <span className="stat-mini-delta">Needs action within SLA window</span>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Escalation Candidates</p>
          <strong className="stat-mini-value">{escalationCandidates}</strong>
          <span className="stat-mini-delta">Pending and above 85% failure risk</span>
        </article>
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">ACTIVE ALERTS</p>
            <h3>Alert Queue</h3>
          </div>
          <span className="mono text-muted">{alerts.length} total</span>
        </div>
        <div className="table-wrap table-wrap--tall">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Time</th>
                <th>Locomotive</th>
                <th>Title</th>
                <th>Component</th>
                <th>Severity</th>
                <th>Failure Prob.</th>
                <th>Age</th>
                <th>Escalation</th>
                <th>Action</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {prioritizedAlerts.map((alert) => (
                <tr key={alert.id}>
                  <td>{new Date(alert.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}</td>
                  <td><strong className="loco-id">{alert.locomotiveId}</strong></td>
                  <td>{alert.title}</td>
                  <td>{alert.component}</td>
                  <td><span className={`status-pill ${statusClass(alert.severity)}`}>{alert.severity.toUpperCase()}</span></td>
                  <td>{Math.round(alert.failureProbability * 100)}%</td>
                  <td>{ageInMinutes(alert.timestamp)} min</td>
                  <td>
                    <span className={`status-pill ${escalationLabel(alert) === 'Escalate L2' ? 'status-critical' : escalationLabel(alert) === 'Monitor Closely' ? 'status-warning' : 'status-healthy'}`}>
                      {escalationLabel(alert)}
                    </span>
                  </td>
                  <td className="action-cell">{alert.recommendedAction}</td>
                  <td>
                    <span className={`status-pill ${alert.acknowledged ? 'status-healthy' : 'status-warning'}`}>
                      {alert.acknowledged ? 'ACK' : 'PENDING'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
