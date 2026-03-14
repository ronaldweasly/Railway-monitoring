export enum LocoStatus {
  Running = 'Running',
  Idle = 'Idle',
  Maintenance = 'Maintenance',
}

export enum HealthStatus {
  Good = 'Good',
  Warning = 'Warning',
  Critical = 'Critical',
}

export interface HealthReading {
  timestamp: number; // JS timestamp (milliseconds)
  temperature: number;
  vibration: number;
  brake_pressure: number;
  status: HealthStatus;
}

export interface Prediction {
  prediction_class: number;
  prediction_label: string;
  confidence: number;
}

export interface Locomotive {
  id: string;
  name?: string;
  status: LocoStatus;
  speed: number;
  location: {
    lat: number;
    lng: number;
  };
  history: { lat: number; lng: number }[];
  route: { lat: number; lng: number }[];
  routeIndex: number;
  direction: 'forward' | 'backward';
  healthHistory: HealthReading[];
  healthStatus?: string;
  prediction?: Prediction;
}

export type FleetSeverity = 'healthy' | 'warning' | 'critical';

export interface TelemetrySnapshot {
  timestamp: number;
  engine_temperature: number;
  brake_pressure: number;
  wheel_vibration: number;
  axle_temperature: number;
  rpm: number;
  fuel_consumption: number;
  load_factor: number;
  wear_factor: number;
  failure_probability: number;
  health_score: number;
  severity: FleetSeverity;
  predicted_component: string;
  recommended_action: string;
  estimated_failure_hours: string;
  anomaly_index: number;
}

export interface FleetLocomotive extends Locomotive {
  classCode: string;
  region: string;
  telemetry: TelemetrySnapshot;
  telemetrySeries: TelemetrySnapshot[];
  healthScore: number;
  activeAlerts: number;
  lastTelemetryTimestamp: number;
  maintenanceAction: string;
  failureWindow: string;
  componentRisk: Record<string, number>;
  eventRatePerMinute: number;
}

export interface FleetAlert {
  id: string;
  locomotiveId: string;
  title: string;
  component: string;
  severity: 'warning' | 'critical' | 'emergency';
  failureProbability: number;
  recommendedAction: string;
  timestamp: number;
  description: string;
  acknowledged: boolean;
}

export interface MaintenanceForecastItem {
  locomotiveId: string;
  classCode: string;
  component: string;
  failureProbability: number;
  healthScore: number;
  recommendedAction: string;
  failureWindow: string;
  severity: FleetSeverity;
}

export interface DuplicateSensorRecord {
  locomotiveId: string;
  sensorType: string;
  sensorA: number;
  sensorB: number;
  sensorC: number;
  unit: string;
  deviation: number;
  validationStatus: 'Validated' | 'Sensor Fault Detected' | 'Calibration Required';
  severity: FleetSeverity;
  timestamp: number;
}

export interface FaultStreamEvent {
  id: string;
  timestamp: number;
  locomotiveId: string;
  faultType: string;
  severity: 'warning' | 'critical';
  recommendedAction: string;
}

export interface RailRoute {
  id: string;
  name: string;
  points: Array<{ lat: number; lng: number }>;
}

export interface MLPipelineStatus {
  modelVersion: string;
  modelAccuracy: number;
  pipelineStatus: 'Running' | 'Failed' | 'Deploying';
  lastDeploymentTime: number;
}

export interface DevOpsMetric {
  label: string;
  value: string;
  detail: string;
  trend: number;
  status: 'healthy' | 'warning' | 'critical' | 'info';
}

export interface FleetAnalytics {
  kpis: Array<{
    label: string;
    value: string;
    delta: string;
    tone: 'healthy' | 'warning' | 'critical' | 'info';
  }>;
  labels: string[];
  engineTemperatureTrend: number[];
  wheelVibrationTrend: number[];
  brakePressureTrend: number[];
  failureProbabilityTrend: number[];
  anomalyTrend: number[];
  healthDistribution: Array<{ label: string; value: number; color: string }>;
  componentRiskComparison: Array<{ label: string; value: number; color: string }>;
  sensorActivity: Array<{ label: string; value: number; color: string }>;
  mtbfHours: number;
  mttrHours: number;
  componentLifecycle: Array<{
    component: string;
    healthPct: number;
    avgHoursToFailure: number;
    lifecycleStage: 'Healthy' | 'Observe' | 'At Risk';
  }>;
  reliabilityLabels: string[];
  reliabilityCurve: number[];
  weibullPdf: number[];
  weibullCdf: number[];
}

export interface FleetModel {
  fleet: FleetLocomotive[];
  alerts: FleetAlert[];
  topRiskLocomotives: FleetLocomotive[];
  maintenanceForecast: MaintenanceForecastItem[];
  duplicateSensors: DuplicateSensorRecord[];
  faultStream: FaultStreamEvent[];
  railNetwork: RailRoute[];
  mlPipeline: MLPipelineStatus;
  devOpsMetrics: DevOpsMetric[];
  analytics: FleetAnalytics;
}

