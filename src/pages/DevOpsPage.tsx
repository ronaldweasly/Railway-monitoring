import React from 'react';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

export function DevOpsPage() {
  const { mlPipeline, devOpsMetrics } = useFleet();

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">DevOps Pipeline</h2>
          <p className="page-subtitle">Infrastructure health, CI/CD status, and deployment telemetry</p>
        </div>
      </div>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">CI/CD PIPELINE</p>
            <h3>Model Deployment Pipeline</h3>
          </div>
        </div>
        <div className="pipeline-grid">
          <div><label>ML Model Version</label><strong>{mlPipeline.modelVersion}</strong></div>
          <div><label>Model Accuracy</label><strong>{mlPipeline.modelAccuracy.toFixed(1)}%</strong></div>
          <div><label>Pipeline Status</label><strong className={statusClass(mlPipeline.pipelineStatus === 'Running' ? 'healthy' : 'warning')}>{mlPipeline.pipelineStatus}</strong></div>
          <div><label>Last Deployment</label><strong className="mono">{new Date(mlPipeline.lastDeploymentTime).toLocaleString()}</strong></div>
        </div>
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">INFRASTRUCTURE</p>
            <h3>System Metrics</h3>
          </div>
        </div>
        <div className="devops-grid">
          {devOpsMetrics.map((metric) => (
            <article key={metric.label} className="devops-card">
              <div className="devops-card-header">
                <p className="devops-label">{metric.label}</p>
                <span className={`status-dot ${metric.status}`} />
              </div>
              <strong className="devops-value mono">{metric.value}</strong>
              <span className="devops-detail">{metric.detail}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
