import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bot,
  Brain,
  CalendarCheck2,
  Gauge,
  GitBranch,
  HeartPulse,
  LocateFixed,
  MapPinned,
  Radar,
  Settings,
  ShieldAlert,
  Siren,
  Table,
  TrainFront,
  TriangleAlert,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import { AnalyticsChart } from '../charts/AnalyticsChart';
import { FleetMap } from '../maps/FleetMap';
import type {
  DevOpsMetric,
  DuplicateSensorRecord,
  FaultStreamEvent,
  FleetAlert,
  FleetAnalytics,
  FleetLocomotive,
  MaintenanceForecastItem,
  MLPipelineStatus,
  RailRoute,
} from '../types';

interface OperationsDashboardProps {
  analytics: FleetAnalytics;
  alerts: FleetAlert[];
  devOpsMetrics: DevOpsMetric[];
  duplicateSensors: DuplicateSensorRecord[];
  faultStream: FaultStreamEvent[];
  fetchError: string | null;
  fleet: FleetLocomotive[];
  isLoading: boolean;
  lastUpdated: number;
  maintenanceForecast: MaintenanceForecastItem[];
  mlPipeline: MLPipelineStatus;
  onSelectLocomotive: (locomotiveId: string) => void;
  railNetwork: RailRoute[];
  selectedLocoId: string | null;
  topRiskLocomotives: FleetLocomotive[];
}

const NAV_ITEMS = [
  { label: 'Dashboard', icon: Gauge, anchor: 'dashboard' },
  { label: 'Fleet Monitor', icon: TrainFront, anchor: 'fleet-overview' },
  { label: 'Real-Time Telemetry', icon: Radar, anchor: 'telemetry-table' },
  { label: 'Duplicate Sensor Detection', icon: Table, anchor: 'duplicate-panel' },
  { label: 'Predictive Maintenance', icon: Wrench, anchor: 'maintenance-panel' },
  { label: 'Fault Diagnostics', icon: TriangleAlert, anchor: 'fault-stream' },
  { label: 'Alert Center', icon: Siren, anchor: 'fault-stream' },
  { label: 'Railway Network Map', icon: MapPinned, anchor: 'network-map' },
  { label: 'Maintenance Scheduler', icon: CalendarCheck2, anchor: 'loco-detail' },
  { label: 'ML Model Monitor', icon: Brain, anchor: 'devops-ml' },
  { label: 'DevOps Pipeline', icon: GitBranch, anchor: 'devops-ml' },
  { label: 'System Logs', icon: ShieldAlert, anchor: 'fault-stream' },
  { label: 'Settings', icon: Settings, anchor: 'dashboard' },
] as const;

function pad(v: number): string {
  return String(v).padStart(2, '0');
}

function formatUTC(now: Date): string {
  return `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function statusClass(level: string): string {
  if (level === 'critical' || level === 'emergency' || level === 'Sensor Fault Detected') {
    return 'status-critical';
  }
  if (level === 'warning' || level === 'Calibration Required') {
    return 'status-warning';
  }
  return 'status-healthy';
}

function sparkline(values: number[]): string {
  if (!values.length) {
    return '';
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1 || 1)) * 100;
      const y = 100 - ((v - min) / range) * 100;
      return `${x},${y}`;
    })
    .join(' ');
}

function lineOption(labels: string[], values: number[], color: string, suffix: string) {
  return {
    animationDuration: 700,
    animationEasing: 'cubicOut',
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#11161D',
      borderColor: '#1E2A38',
      borderWidth: 1,
      textStyle: { color: '#E6EDF3', fontFamily: 'Inter' },
      valueFormatter: (v: number) => `${v}${suffix}`,
    },
    grid: { left: 12, right: 8, top: 22, bottom: 22, containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#1E2A38' } },
      axisLabel: { color: '#9CA3AF', fontFamily: 'JetBrains Mono', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: 'rgba(156,163,175,0.15)' } },
      axisLabel: { color: '#9CA3AF', fontFamily: 'JetBrains Mono', fontSize: 10 },
    },
    series: [
      {
        data: values,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2, color, shadowColor: color, shadowBlur: 8 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${color}66` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
      },
    ],
  };
}

function GaugeCard({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const gaugeColor = pct >= 85 ? '#EF4444' : pct >= 65 ? '#FACC15' : '#22C55E';
  return (
    <article className="gauge-card">
      <div className="gauge-ring" style={{ background: `conic-gradient(${gaugeColor} ${pct}%, #1B2430 ${pct}% 100%)` }}>
        <div className="gauge-inner">
          <strong>{value.toFixed(1)}</strong>
          <span>{unit}</span>
        </div>
      </div>
      <p>{label}</p>
    </article>
  );
}

export function OperationsDashboard({
  analytics,
  alerts,
  devOpsMetrics,
  duplicateSensors,
  faultStream,
  fetchError,
  fleet,
  isLoading,
  lastUpdated,
  maintenanceForecast,
  mlPipeline,
  onSelectLocomotive,
  railNetwork,
  selectedLocoId,
  topRiskLocomotives,
}: OperationsDashboardProps) {
  const [clock, setClock] = useState(new Date());
  const [activeNav, setActiveNav] = useState('dashboard');
  const selectedLocomotive = fleet.find((loco) => loco.id === selectedLocoId) ?? topRiskLocomotives[0] ?? fleet[0] ?? null;

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.anchor)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      { threshold: 0.3 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const fleetHealth = useMemo(() => {
    if (!fleet.length) {
      return 0;
    }
    return Math.round(fleet.reduce((sum, item) => sum + item.healthScore, 0) / fleet.length * 10) / 10;
  }, [fleet]);

  const activeLocomotives = useMemo(() => fleet.filter((item) => item.status === 'Running').length, [fleet]);
  const criticalFailures = useMemo(() => fleet.filter((item) => item.telemetry.severity === 'critical').length, [fleet]);

  const uptimeHours = 148 + Math.floor((clock.getTime() - lastUpdated) / 3600000);
  const uptimeMins = Math.floor((clock.getTime() / 60000) % 60);
  const beaconClass = criticalFailures > 0 ? 'status-critical' : alerts.length > 8 ? 'status-warning' : 'status-healthy';

  return (
    <div className="industrial-shell">
      <aside className="industrial-sidebar">
        <div className="sidebar-brand">
          <div className="brand-badge">SLCMS</div>
          <div>
            <p>Smart Locomotive</p>
            <h1>Condition Monitoring</h1>
          </div>
        </div>

        <nav className="industrial-nav">
          {NAV_ITEMS.map(({ label, icon: Icon, anchor }) => (
            <button
              key={label}
              type="button"
              className={`nav-item ${activeNav === anchor ? 'active' : ''}`}
              onClick={() => {
                document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setActiveNav(anchor);
              }}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="industrial-main">
        <header id="dashboard" className="ops-topbar">
          <div className="top-left">
            <h2>Operations Control Bar</h2>
            <div className="top-metrics">
              <span>System Uptime: <strong>{uptimeHours}h {pad(uptimeMins)}m</strong></span>
              <span>Fleet Online: <strong>{fleet.length}</strong></span>
              <span>Fleet Health: <strong>{fleetHealth}%</strong></span>
              <span>Clock: <strong>{formatUTC(clock)}</strong></span>
            </div>
          </div>
          <div className="top-right">
            <button type="button" className="icon-btn"><Bell size={16} /></button>
            <button type="button" className="icon-btn"><UserCircle2 size={16} /></button>
            <div className={`system-beacon ${beaconClass}`}>
              <HeartPulse size={16} />
              <span>
                {beaconClass === 'status-healthy' ? 'All systems operational' : beaconClass === 'status-warning' ? 'Warnings detected' : 'Critical failures present'}
              </span>
            </div>
          </div>
        </header>

        {fetchError ? <div className="system-banner status-warning">Gateway fallback active: {fetchError}</div> : null}
        {isLoading ? <div className="system-banner">Synchronizing simulator telemetry streams...</div> : null}

        <section id="fleet-overview" className="ops-grid cards-4">
          {[
            { title: 'Total Locomotives', value: fleet.length, trend: '+3.2%', series: analytics.failureProbabilityTrend.map((v) => Math.round(v)) },
            { title: 'Active Locomotives', value: activeLocomotives, trend: '+1.8%', series: analytics.engineTemperatureTrend.map((v) => Math.round(v)) },
            { title: 'Maintenance Alerts', value: maintenanceForecast.length, trend: '+0.6%', series: analytics.anomalyTrend.map((v) => Math.round(v)) },
            { title: 'Critical Failures', value: criticalFailures, trend: criticalFailures > 0 ? '+0.2%' : '-0.4%', series: analytics.wheelVibrationTrend.map((v) => Math.round(v * 10)) },
          ].map((card) => (
            <article key={card.title} className="ops-panel stat-panel">
              <p>{card.title}</p>
              <strong>{card.value}</strong>
              <span>{card.trend}</span>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sparkline">
                <polyline points={sparkline(card.series)} />
              </svg>
            </article>
          ))}
        </section>

        <section id="telemetry-table" className="ops-panel">
          <div className="panel-header">
            <h3>Real-Time Fleet Telemetry</h3>
            <span className="mono">Live redundant telemetry stream</span>
          </div>
          <div className="table-wrap">
            <table className="ops-table mono">
              <thead>
                <tr>
                  <th>Locomotive ID</th>
                  <th>Operational Status</th>
                  <th>Engine Temperature</th>
                  <th>Brake Pressure</th>
                  <th>Wheel Vibration</th>
                  <th>Battery Voltage</th>
                  <th>GPS Location</th>
                  <th>Speed</th>
                  <th>Health Score</th>
                </tr>
              </thead>
              <tbody>
                {fleet.slice(0, 24).map((loco) => (
                  <tr key={loco.id} onClick={() => onSelectLocomotive(loco.id)}>
                    <td>{loco.id}</td>
                    <td><span className={`status-pill ${statusClass(loco.telemetry.severity)}`}>{loco.status}</span></td>
                    <td>{loco.telemetry.engine_temperature.toFixed(1)} C</td>
                    <td>{loco.telemetry.brake_pressure.toFixed(2)} bar</td>
                    <td>{loco.telemetry.wheel_vibration.toFixed(2)} mm/s</td>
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

        <section id="duplicate-panel" className="ops-panel">
          <div className="panel-header">
            <h3>Duplicate Telemetry Detection</h3>
            <span className="mono">Sensor redundancy validator</span>
          </div>
          <div className="table-wrap">
            <table className="ops-table mono">
              <thead>
                <tr>
                  <th>Locomotive ID</th>
                  <th>Sensor Type</th>
                  <th>Sensor A Value</th>
                  <th>Sensor B Value</th>
                  <th>Sensor C Value</th>
                  <th>Deviation</th>
                  <th>Validation Status</th>
                </tr>
              </thead>
              <tbody>
                {duplicateSensors.map((row) => (
                  <tr key={`${row.locomotiveId}-${row.timestamp}`}>
                    <td>{row.locomotiveId}</td>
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

        <section id="maintenance-panel" className="ops-panel">
          <div className="panel-header">
            <h3>Predictive Maintenance</h3>
            <span className="mono">ML-driven failure probabilities</span>
          </div>
          <div className="table-wrap">
            <table className="ops-table mono">
              <thead>
                <tr>
                  <th>Locomotive ID</th>
                  <th>Component</th>
                  <th>Failure Probability</th>
                  <th>Estimated Failure Time</th>
                  <th>Recommended Action</th>
                </tr>
              </thead>
              <tbody>
                {maintenanceForecast.map((item) => (
                  <tr key={item.locomotiveId}>
                    <td>{item.locomotiveId}</td>
                    <td>{item.component}</td>
                    <td><span className={`status-pill ${statusClass(item.severity)}`}>{Math.round(item.failureProbability * 100)}%</span></td>
                    <td>{item.failureWindow}</td>
                    <td>{item.recommendedAction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ops-grid charts-2">
          <AnalyticsChart title="Engine Temperature Over Time" subtitle="Thermal curve" option={lineOption(analytics.labels, analytics.engineTemperatureTrend, '#00C2FF', ' C')} height={250} />
          <AnalyticsChart title="Brake Pressure Trend" subtitle="Brake line integrity" option={lineOption(analytics.labels, analytics.brakePressureTrend, '#22C55E', ' bar')} height={250} />
          <AnalyticsChart title="Wheel Vibration Waveform" subtitle="Bogie/bearing trend" option={lineOption(analytics.labels, analytics.wheelVibrationTrend, '#FACC15', ' mm/s')} height={250} />
          <AnalyticsChart title="Fuel Consumption Trend" subtitle="Consumption profile" option={lineOption(analytics.labels, analytics.failureProbabilityTrend, '#EF4444', ' %')} height={250} />
        </section>

        <section id="fault-stream" className="ops-panel">
          <div className="panel-header">
            <h3>Fault Alert Stream</h3>
            <span className="mono">Live alert chronology</span>
          </div>
          <div className="fault-stream">
            {faultStream.slice(0, 30).map((event) => (
              <article key={event.id} className={`fault-item ${event.severity === 'critical' ? 'blinking' : ''}`}>
                <span className="mono">{formatTimestamp(event.timestamp)}</span>
                <strong>{event.locomotiveId}</strong>
                <span>{event.faultType}</span>
                <span className={`status-pill ${statusClass(event.severity)}`}>{event.severity.toUpperCase()}</span>
                <span>{event.recommendedAction}</span>
              </article>
            ))}
          </div>
        </section>

        <section id="network-map">
          <FleetMap
            fleet={fleet}
            railNetwork={railNetwork}
            selectedLocomotiveId={selectedLocoId}
            onSelectLocomotive={onSelectLocomotive}
          />
        </section>

        <section id="devops-ml" className="ops-grid cols-2">
          <article className="ops-panel">
            <div className="panel-header">
              <h3>DevOps & ML Pipeline</h3>
              <span className="mono">Model runtime status</span>
            </div>
            <div className="pipeline-grid">
              <div><label>ML Model Version</label><strong>{mlPipeline.modelVersion}</strong></div>
              <div><label>Model Accuracy</label><strong>{mlPipeline.modelAccuracy.toFixed(1)}%</strong></div>
              <div><label>Pipeline Status</label><strong className={statusClass(mlPipeline.pipelineStatus)}>{mlPipeline.pipelineStatus}</strong></div>
              <div><label>Last Deployment</label><strong>{new Date(mlPipeline.lastDeploymentTime).toLocaleString()}</strong></div>
            </div>
            <div className="pipeline-list">
              {devOpsMetrics.map((metric) => (
                <article key={metric.label}>
                  <p>{metric.label}</p>
                  <strong>{metric.value}</strong>
                  <span>{metric.detail}</span>
                </article>
              ))}
            </div>
          </article>

          <article id="loco-detail" className="ops-panel">
            <div className="panel-header">
              <h3>Locomotive Detail Page</h3>
              <span className="mono">Selected unit deep telemetry</span>
            </div>
            {selectedLocomotive ? (
              <>
                <div className="detail-head">
                  <div>
                    <h4>{selectedLocomotive.id}</h4>
                    <p>{selectedLocomotive.classCode} | {selectedLocomotive.region}</p>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => onSelectLocomotive(topRiskLocomotives[0]?.id ?? selectedLocomotive.id)}>
                    <LocateFixed size={16} />
                  </button>
                </div>
                <div className="gauge-grid">
                  <GaugeCard label="Engine Temperature" value={selectedLocomotive.telemetry.engine_temperature} max={130} unit="C" />
                  <GaugeCard label="Brake Pressure" value={selectedLocomotive.telemetry.brake_pressure} max={10} unit="bar" />
                  <GaugeCard label="Battery Voltage" value={72 + selectedLocomotive.telemetry.load_factor * 8} max={90} unit="V" />
                  <GaugeCard label="Wheel Vibration" value={selectedLocomotive.telemetry.wheel_vibration} max={9} unit="mm/s" />
                </div>
                <div className="historical-strip">
                  <div className="history-chart">
                    <span className="mono">Engine Temp History</span>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                      <polyline points={sparkline(selectedLocomotive.telemetrySeries.map((item) => item.engine_temperature))} />
                    </svg>
                  </div>
                  <div className="history-chart">
                    <span className="mono">Brake Pressure History</span>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                      <polyline points={sparkline(selectedLocomotive.telemetrySeries.map((item) => item.brake_pressure))} />
                    </svg>
                  </div>
                </div>
                <div className="detail-lists mono">
                  <div>
                    <h5>Maintenance History</h5>
                    {maintenanceForecast.slice(0, 4).map((item) => <p key={`${item.locomotiveId}-${item.component}`}>{item.locomotiveId} | {item.component} | {item.failureWindow}</p>)}
                  </div>
                  <div>
                    <h5>Fault History</h5>
                    {alerts.slice(0, 4).map((item) => <p key={item.id}>{item.locomotiveId} | {item.component} | {Math.round(item.failureProbability * 100)}%</p>)}
                  </div>
                  <div>
                    <h5>Predicted Component Failures</h5>
                    {topRiskLocomotives.slice(0, 4).map((item) => <p key={`${item.id}-${item.telemetry.predicted_component}`}>{item.id} | {item.telemetry.predicted_component} | {item.failureWindow}</p>)}
                  </div>
                </div>
              </>
            ) : (
              <p className="mono">No locomotive selected.</p>
            )}
          </article>
        </section>

        <footer className="ops-footer mono">
          <span>SLCMS railway digital twin monitoring platform</span>
          <span>Last simulated refresh: {new Date(lastUpdated).toLocaleString()}</span>
          <span><Bot size={14} /> Simulated industrial IoT telemetry streams</span>
        </footer>
      </main>
    </div>
  );
}
