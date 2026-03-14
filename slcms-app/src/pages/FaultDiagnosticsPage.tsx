import React from 'react';
import { useFleet } from '../context/FleetContext';
import { formatTimestamp, statusClass } from '../utils/helpers';

export function FaultDiagnosticsPage() {
  const { faultStream } = useFleet();

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Fault Diagnostics</h2>
          <p className="page-subtitle">Live fault alert chronology with recommended remediation actions</p>
        </div>
        <div className="page-badge mono live-pulse">● STREAMING</div>
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">FAULT STREAM</p>
            <h3>Event Log</h3>
          </div>
          <span className="mono text-muted">{faultStream.length} events</span>
        </div>
        <div className="fault-stream">
          {faultStream.map((event) => (
            <article key={event.id} className={`fault-item ${event.severity === 'critical' ? 'blinking' : ''}`}>
              <span className="mono">{formatTimestamp(event.timestamp)}</span>
              <strong>{event.locomotiveId}</strong>
              <span>{event.faultType}</span>
              <span className={`status-pill ${statusClass(event.severity)}`}>{event.severity.toUpperCase()}</span>
              <span className="fault-action">{event.recommendedAction}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
