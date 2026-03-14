import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function FleetMonitorPage() {
  const { fleet, setSelectedLocoId } = useFleet();
  const navigate = useNavigate();

  const handleSelectLoco = (id: string) => {
    setSelectedLocoId(id);
    navigate(`/locomotive/${id}`);
  };

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Fleet Monitor</h2>
          <p className="page-subtitle">Complete fleet status and real-time telemetry overview — {fleet.length} locomotives tracked</p>
        </div>
        <div className="page-badge mono">{fleet.filter((l) => l.status === 'Running').length} active</div>
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">LIVE FLEET DATA</p>
            <h3>All Locomotives</h3>
          </div>
          <span className="mono text-muted">{fleet.length} units</span>
        </div>
        <div className="table-wrap table-wrap--tall">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Locomotive ID</th>
                <th>Class</th>
                <th>Region</th>
                <th>Status</th>
                <th>Engine Temp</th>
                <th>Brake Pressure</th>
                <th>Wheel Vibration</th>
                <th>Battery</th>
                <th>Speed</th>
                <th>Health</th>
                <th>Alerts</th>
              </tr>
            </thead>
            <tbody>
              {fleet.map((loco) => (
                <tr key={loco.id} className="clickable-row" onClick={() => handleSelectLoco(loco.id)}>
                  <td><strong className="loco-id">{loco.id}</strong></td>
                  <td>{loco.classCode}</td>
                  <td>{loco.region}</td>
                  <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.status}</span></td>
                  <td>{loco.telemetry.engine_temperature.toFixed(1)}°C</td>
                  <td>{loco.telemetry.brake_pressure.toFixed(2)} bar</td>
                  <td>{loco.telemetry.wheel_vibration.toFixed(2)} mm/s</td>
                  <td>{(72 + loco.telemetry.load_factor * 8).toFixed(1)} V</td>
                  <td>{loco.speed} km/h</td>
                  <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.healthScore}%</span></td>
                  <td>{loco.activeAlerts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
