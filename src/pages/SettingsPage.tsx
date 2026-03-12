import React from 'react';

export function SettingsPage() {
  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">System Settings</h2>
          <p className="page-subtitle">Platform configuration and operational parameters</p>
        </div>
      </div>

      <section className="ops-grid cols-2">
        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">SYSTEM</p>
              <h3>General Configuration</h3>
            </div>
          </div>
          <div className="settings-list">
            <div className="settings-item">
              <span>Telemetry Refresh Rate</span>
              <strong className="mono">4000ms</strong>
            </div>
            <div className="settings-item">
              <span>API Poll Interval</span>
              <strong className="mono">8000ms</strong>
            </div>
            <div className="settings-item">
              <span>Fleet Target Size</span>
              <strong className="mono">120 units</strong>
            </div>
            <div className="settings-item">
              <span>Map Tile Provider</span>
              <strong className="mono">CARTO Dark</strong>
            </div>
            <div className="settings-item">
              <span>ML Model</span>
              <strong className="mono">v3.2.1-stable</strong>
            </div>
          </div>
        </article>

        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">THRESHOLDS</p>
              <h3>Alert Thresholds</h3>
            </div>
          </div>
          <div className="settings-list">
            <div className="settings-item">
              <span>Engine Temp Warning</span>
              <strong className="mono status-warning">85°C</strong>
            </div>
            <div className="settings-item">
              <span>Engine Temp Critical</span>
              <strong className="mono status-critical">105°C</strong>
            </div>
            <div className="settings-item">
              <span>Vibration Warning</span>
              <strong className="mono status-warning">4.5 mm/s</strong>
            </div>
            <div className="settings-item">
              <span>Vibration Critical</span>
              <strong className="mono status-critical">7.0 mm/s</strong>
            </div>
            <div className="settings-item">
              <span>Brake Pressure Min</span>
              <strong className="mono status-critical">3.0 bar</strong>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
