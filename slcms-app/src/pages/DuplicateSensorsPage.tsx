import React from 'react';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function DuplicateSensorsPage() {
  const { duplicateSensors } = useFleet();

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Duplicate Sensor Detection</h2>
          <p className="page-subtitle">Sensor redundancy validation — triple-redundant telemetry cross-check</p>
        </div>
        <div className="page-badge mono">{duplicateSensors.length} sensors</div>
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">REDUNDANCY VALIDATOR</p>
            <h3>Sensor Triple Modular Comparison</h3>
          </div>
        </div>
        <div className="table-wrap table-wrap--tall">
          <table className="ops-table mono">
            <thead>
              <tr>
                <th>Locomotive ID</th>
                <th>Sensor Type</th>
                <th>Sensor A</th>
                <th>Sensor B</th>
                <th>Sensor C</th>
                <th>Deviation</th>
                <th>Validation Status</th>
              </tr>
            </thead>
            <tbody>
              {duplicateSensors.map((row) => (
                <tr key={`${row.locomotiveId}-${row.sensorType}-${row.timestamp}`}>
                  <td><strong className="loco-id">{row.locomotiveId}</strong></td>
                  <td>{row.sensorType}</td>
                  <td>{row.sensorA.toFixed(1)} {row.unit}</td>
                  <td>{row.sensorB.toFixed(1)} {row.unit}</td>
                  <td>{row.sensorC.toFixed(1)} {row.unit}</td>
                  <td>{row.deviation.toFixed(1)} {row.unit}</td>
                  <td><span className={`status-pill ${statusClass(row.validationStatus)}`}>{row.validationStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
