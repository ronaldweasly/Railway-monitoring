import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function TelemetryPage() {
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
          <h2 className="page-title">Real-Time Telemetry</h2>
          <p className="page-subtitle">Redundant sensor stream with live telemetry data from all active locomotives</p>
        </div>
        <div className="page-badge mono live-pulse">● LIVE</div>
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">TELEMETRY STREAM</p>
            <h3>Sensor Readings</h3>
          </div>
        </div>
        <div className="table-wrap table-wrap--tall">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Locomotive ID</th>
                <th>Operational Status</th>
                <th>Engine Temperature</th>
                <th>Brake Pressure</th>
                <th>Wheel Vibration</th>
                <th>Axle Temperature</th>
                <th>RPM</th>
                <th>Load Factor</th>
                <th>Battery Voltage</th>
                <th>GPS Location</th>
                <th>Speed</th>
                <th>Health Score</th>
              </tr>
            </thead>
            <tbody>
              {fleet.slice(0, 40).map((loco) => (
                <tr key={loco.id} className="clickable-row" onClick={() => handleSelectLoco(loco.id)}>
                  <td><strong className="loco-id">{loco.id}</strong></td>
                  <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.status}</span></td>
                  <td>{loco.telemetry.engine_temperature.toFixed(1)}°C</td>
                  <td>{loco.telemetry.brake_pressure.toFixed(2)} bar</td>
                  <td>{loco.telemetry.wheel_vibration.toFixed(2)} mm/s</td>
                  <td>{loco.telemetry.axle_temperature.toFixed(1)}°C</td>
                  <td>{loco.telemetry.rpm.toFixed(0)}</td>
                  <td>{(loco.telemetry.load_factor * 100).toFixed(0)}%</td>
                  <td>{(72 + loco.telemetry.load_factor * 8).toFixed(1)} V</td>
                  <td>{loco.location.lat.toFixed(4)}, {loco.location.lng.toFixed(4)}</td>
                  <td>{loco.speed} km/h</td>
                  <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.healthScore}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
