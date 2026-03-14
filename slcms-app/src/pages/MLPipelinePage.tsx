import React, { useEffect, useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { statusClass } from '../utils/helpers';

const FEATURE_COLUMNS = [
  'temperature', 'brake_pressure', 'vibration', 'fuel_consumption', 'speed',
  'temp_rolling_avg', 'temp_rate_of_change', 'vib_rolling_std', 'speed_load_ratio',
  'brake_temp_ratio', 'vib_fft_energy', 'temp_vib_interaction', 'brake_margin',
];

const CLASS_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'Normal', color: 'status-healthy' },
  1: { label: 'Warning', color: 'status-warning' },
  2: { label: 'Near-Failure', color: 'status-critical' },
  3: { label: 'Critical', color: 'status-critical' },
};

export function MLPipelinePage() {
  const { mlPipeline, devOpsMetrics } = useFleet();
  const [liveModelVersion, setLiveModelVersion] = useState<string | null>(null);
  const [livePipelineStatus, setLivePipelineStatus] = useState<'Running' | 'Failed' | 'Deploying' | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadLiveHealth = async () => {
      try {
        const response = await fetch('/predictor/health');
        if (!response.ok) throw new Error('Predictor health check failed');
        const health = await response.json() as { model_loaded?: boolean; model_version?: string | null };

        if (cancelled) return;
        setLivePipelineStatus(health.model_loaded ? 'Running' : 'Failed');
        setLiveModelVersion(health.model_version ?? null);
      } catch {
        if (!cancelled) {
          setLivePipelineStatus(null);
          setLiveModelVersion(null);
        }
      }
    };

    loadLiveHealth();
    const intervalId = window.setInterval(loadLiveHealth, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const effectivePipelineStatus = livePipelineStatus ?? mlPipeline.pipelineStatus;
  const effectiveModelVersion = useMemo(() => {
    if (!liveModelVersion) return mlPipeline.modelVersion;
    return liveModelVersion.startsWith('v') ? `PredictiveFailure-${liveModelVersion}` : liveModelVersion;
  }, [liveModelVersion, mlPipeline.modelVersion]);

  const pipelineStatusTone =
    effectivePipelineStatus === 'Running'
      ? 'healthy'
      : effectivePipelineStatus === 'Deploying'
        ? 'warning'
        : 'critical';

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">ML Model Monitor</h2>
          <p className="page-subtitle">Machine learning pipeline status, model metrics, and deployment tracking</p>
        </div>
        <span className={`status-pill ${statusClass(pipelineStatusTone)}`}>
          {effectivePipelineStatus}
        </span>
      </div>

      <section className="ops-grid cards-4">
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Model Version</p>
          <strong className="stat-mini-value">{effectiveModelVersion}</strong>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Model Accuracy</p>
          <strong className="stat-mini-value">{mlPipeline.modelAccuracy.toFixed(1)}%</strong>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Pipeline Status</p>
          <strong className={`stat-mini-value ${statusClass(pipelineStatusTone)}`}>{effectivePipelineStatus}</strong>
        </article>
        <article className="ops-panel stat-mini">
          <p className="stat-mini-label">Last Deployment</p>
          <strong className="stat-mini-value mono" style={{ fontSize: '13px' }}>{new Date(mlPipeline.lastDeploymentTime).toLocaleString()}</strong>
        </article>
      </section>

      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">RUNTIME METRICS</p>
            <h3>DevOps Pipeline Health</h3>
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

      {/* Model Architecture */}
      <section className="ops-grid cols-2">
        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">MODEL ARCHITECTURE</p>
              <h3>Classifier Details</h3>
            </div>
          </div>
          <div className="settings-list">
            <div className="settings-item"><span>Algorithm</span><strong className="mono">RandomForestClassifier</strong></div>
            <div className="settings-item"><span>Estimators</span><strong className="mono">200 trees</strong></div>
            <div className="settings-item"><span>Max Depth</span><strong className="mono">12</strong></div>
            <div className="settings-item"><span>Output Classes</span><strong className="mono">4 (Normal / Warning / Near-Failure / Critical)</strong></div>
            <div className="settings-item"><span>Anomaly Detector</span><strong className="mono">IsolationForest (contamination=0.05)</strong></div>
            <div className="settings-item"><span>Feature Count</span><strong className="mono">{FEATURE_COLUMNS.length}</strong></div>
          </div>
        </article>

        <article className="ops-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">FEATURE VECTOR</p>
              <h3>Input Features ({FEATURE_COLUMNS.length})</h3>
            </div>
          </div>
          <div className="settings-list">
            {FEATURE_COLUMNS.map((col) => (
              <div key={col} className="settings-item">
                <span className="mono">{col}</span>
                <span className="mono text-muted">float64</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Prediction Classes */}
      <section className="ops-panel">
        <div className="panel-header">
          <div>
            <p className="panel-kicker">OUTPUT SCHEMA</p>
            <h3>Prediction Class Definitions</h3>
          </div>
        </div>
        <div className="table-wrap">
          <table className="ops-table mono">
            <thead>
              <tr><th>Class ID</th><th>Label</th><th>Description</th><th>Explainability</th></tr>
            </thead>
            <tbody>
              {Object.entries(CLASS_LABELS).map(([id, { label, color }]) => (
                <tr key={id}>
                  <td><strong>{id}</strong></td>
                  <td><span className={`status-pill ${color}`}>{label}</span></td>
                  <td>{label === 'Normal' ? 'No failure predicted within 24h window' : label === 'Warning' ? 'Degradation trend — schedule inspection' : label === 'Near-Failure' ? 'Likely failure within 6-12h — prioritize maintenance' : 'Imminent failure — immediate intervention required'}</td>
                  <td>Top-3 feature importance × z-score</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
