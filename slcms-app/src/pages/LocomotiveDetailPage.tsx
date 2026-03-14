import React, { useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Brain, MapPin } from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { GaugeCard, sparkline, statusClass } from '../utils/helpers';

export function LocomotiveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { fleet, alerts, maintenanceForecast, topRiskLocomotives } = useFleet();

  const loco = fleet.find((l) => l.id === id) ?? fleet[0];
  if (!loco) {
    return (
      <div className="page-animate">
        <div className="ops-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <p className="mono text-muted">Locomotive not found. <Link to="/fleet">Return to Fleet Monitor</Link></p>
        </div>
      </div>
    );
  }

  const locoAlerts = alerts.filter((a) => a.locomotiveId === loco.id);
  const locoMaintenance = maintenanceForecast.filter((m) => m.locomotiveId === loco.id);

  // Derive ML feature contributions from telemetry (mirrors backend explainability)
  const featureContributions = useMemo(() => {
    const t = loco.telemetry;
    const raw: Array<{ feature: string; value: number; contribution: number }> = [
      { feature: 'Engine Temperature', value: t.engine_temperature, contribution: Math.max(0, (t.engine_temperature - 76) / 54) },
      { feature: 'Wheel Vibration', value: t.wheel_vibration, contribution: Math.max(0, (t.wheel_vibration - 2.8) / 6.2) },
      { feature: 'Brake Pressure', value: t.brake_pressure, contribution: Math.max(0, (6.5 - t.brake_pressure) / 4.1) },
      { feature: 'Axle Temperature', value: t.axle_temperature, contribution: Math.max(0, (t.axle_temperature - 68) / 32) },
      { feature: 'Load Factor', value: t.load_factor, contribution: t.load_factor * 0.4 },
      { feature: 'Wear Factor', value: t.wear_factor, contribution: t.wear_factor * 0.6 },
      { feature: 'Anomaly Index', value: t.anomaly_index, contribution: t.anomaly_index },
    ];
    const total = raw.reduce((s, r) => s + r.contribution, 0) || 1;
    return raw.map((r) => ({ ...r, pct: Math.round((r.contribution / total) * 100) })).sort((a, b) => b.pct - a.pct);
  }, [loco.telemetry]);

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <button className="back-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>
          <h2 className="page-title">{loco.id}</h2>
          <p className="page-subtitle">{loco.classCode} — {loco.region}</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.status}</span>
          <span className="page-badge mono"><MapPin size={12} /> {loco.location.lat.toFixed(4)}, {loco.location.lng.toFixed(4)}</span>
        </div>
      </div>

      {/* Gauge Cards */}
      <section className="ops-grid cards-4">
        <GaugeCard label="Engine Temperature" value={loco.telemetry.engine_temperature} max={130} unit="°C" />
        <GaugeCard label="Brake Pressure" value={loco.telemetry.brake_pressure} max={10} unit="bar" />
        <GaugeCard label="Battery Voltage" value={72 + loco.telemetry.load_factor * 8} max={90} unit="V" />
        <GaugeCard label="Wheel Vibration" value={loco.telemetry.wheel_vibration} max={9} unit="mm/s" />
      </section>

      {/* Telemetry History */}
      <section className="ops-grid charts-2">
        <article className="ops-panel">
          <div className="panel-header">
            <h3>Engine Temp History</h3>
            <span className="mono text-muted">Time series</span>
          </div>
          <div className="history-chart-large">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={sparkline(loco.telemetrySeries.map((s) => s.engine_temperature))} />
            </svg>
          </div>
        </article>
        <article className="ops-panel">
          <div className="panel-header">
            <h3>Brake Pressure History</h3>
            <span className="mono text-muted">Time series</span>
          </div>
          <div className="history-chart-large">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={sparkline(loco.telemetrySeries.map((s) => s.brake_pressure))} />
            </svg>
          </div>
        </article>
      </section>

      {/* Detail Lists */}
      <section className="ops-grid cols-2">
        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">ACTIVE</p>
              <h3>Maintenance Items</h3>
            </div>
          </div>
          {locoMaintenance.length > 0 ? (
            <div className="detail-list mono">
              {locoMaintenance.map((item, i) => (
                <div key={i} className="detail-list-item">
                  <span>{item.component}</span>
                  <span className={`status-pill ${statusClass(item.severity)}`}>{Math.round(item.failureProbability * 100)}%</span>
                  <span className="text-muted">{item.failureWindow}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mono text-muted">No pending maintenance items</p>
          )}
        </article>

        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">RECENT</p>
              <h3>Alert History</h3>
            </div>
          </div>
          {locoAlerts.length > 0 ? (
            <div className="detail-list mono">
              {locoAlerts.slice(0, 6).map((alert) => (
                <div key={alert.id} className="detail-list-item">
                  <span>{alert.component}</span>
                  <span className={`status-pill ${statusClass(alert.severity)}`}>{alert.severity}</span>
                  <span className="text-muted">{alert.title}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mono text-muted">No recent alerts</p>
          )}
        </article>
      </section>

      {/* Component Risk */}
      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">RISK MODEL</p>
            <h3>Component Risk Assessment</h3>
          </div>
        </div>
        <div className="risk-bars">
          {Object.entries(loco.componentRisk).map(([component, risk]) => (
            <div key={component} className="risk-bar-row">
              <span className="risk-label mono">{component}</span>
              <div className="risk-track">
                <div
                  className={`risk-fill ${risk > 70 ? 'critical' : risk > 40 ? 'warning' : 'healthy'}`}
                  style={{ width: `${risk}%` }}
                />
              </div>
              <span className="risk-value mono">{risk}%</span>
            </div>
          ))}
        </div>
      </section>

      {/* ML Explainability */}
      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">ML EXPLAINABILITY</p>
            <h3>Prediction Feature Contributions</h3>
          </div>
          <span className="page-badge mono"><Brain size={12} /> {loco.telemetry.predicted_component}</span>
        </div>
        <div className="ops-grid cols-2" style={{ padding: '0 16px 16px' }}>
          <div>
            <div className="risk-bars">
              {featureContributions.map((fc) => (
                <div key={fc.feature} className="risk-bar-row">
                  <span className="risk-label mono">{fc.feature}</span>
                  <div className="risk-track">
                    <div
                      className={`risk-fill ${fc.pct > 25 ? 'critical' : fc.pct > 12 ? 'warning' : 'healthy'}`}
                      style={{ width: `${fc.pct}%` }}
                    />
                  </div>
                  <span className="risk-value mono">{fc.pct}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="detail-list mono">
              <div className="detail-list-item">
                <span>Failure Probability</span>
                <span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{Math.round(loco.telemetry.failure_probability * 100)}%</span>
              </div>
              <div className="detail-list-item">
                <span>Predicted Component</span>
                <strong>{loco.telemetry.predicted_component}</strong>
              </div>
              <div className="detail-list-item">
                <span>Recommended Action</span>
                <span className="text-muted">{loco.telemetry.recommended_action}</span>
              </div>
              <div className="detail-list-item">
                <span>Failure Window</span>
                <span className="text-muted">{loco.failureWindow}</span>
              </div>
              <div className="detail-list-item">
                <span>Anomaly Index</span>
                <span className={`status-pill ${statusClass(loco.telemetry.anomaly_index > 0.6 ? 'critical' : loco.telemetry.anomaly_index > 0.3 ? 'warning' : 'healthy')}`}>
                  {(loco.telemetry.anomaly_index * 100).toFixed(0)}%
                </span>
              </div>
              <div className="detail-list-item">
                <span>Health Score</span>
                <strong>{loco.healthScore}%</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
