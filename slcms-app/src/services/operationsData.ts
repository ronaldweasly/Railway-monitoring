import {
  HealthStatus,
  LocoStatus,
  type DevOpsMetric,
  type DuplicateSensorRecord,
  type FaultStreamEvent,
  type FleetAlert,
  type FleetAnalytics,
  type FleetLocomotive,
  type FleetModel,
  type FleetSeverity,
  type MaintenanceForecastItem,
  type MLPipelineStatus,
  type RailRoute,
  type TelemetrySnapshot,
} from '../types';

export interface BaseTrainLocation {
  pnr: string;
  name: string;
  latitude: number;
  longitude: number;
  speed: number;
  status: string;
  route_index: number;
  direction: 'forward' | 'backward';
  route: number[][];
  health_status: string;
  location?: string;
}

const LOCO_CLASSES = ['WAP-7', 'WAP-5', 'WAP-4', 'WAG-9', 'WAG-9HC', 'WAG-12B', 'WDG-4G', 'WDP-4D', 'WDG-6G', 'WAG-7'];
const REGIONS = ['Northern Railway', 'Southern Railway', 'Eastern Railway', 'Western Railway', 'Central Railway', 'South Central Railway', 'South Eastern Railway', 'East Coast Railway', 'North Central Railway', 'South Western Railway', 'West Central Railway', 'North Western Railway'];
const COMPONENT_ACTIONS: Record<string, string> = {
  Engine: 'Inspect coolant loop, radiator airflow, and turbocharger load profile.',
  Braking: 'Check compressor efficiency, reservoir leakage, and brake pipe continuity.',
  'Wheel Assembly': 'Inspect wheel flats, axle bearings, and bogie suspension alignment.',
  'Axle Bearings': 'Schedule thermal scan and bearing lubrication replacement.',
  'Fuel System': 'Validate injector balance and clean fuel filtration assemblies.',
};

const FAULT_VARIANTS: Record<string, string[]> = {
  Engine: [
    'thermal runaway tendency detected',
    'combustion chamber temperature drift',
    'coolant loop imbalance under sustained load',
    'turbocharger stress oscillation',
    'exhaust temperature spread beyond threshold',
  ],
  Braking: [
    'brake line pressure decay pattern',
    'compressor duty-cycle overload',
    'reservoir refill lag increasing',
    'brake response latency spike',
    'pneumatic pressure oscillation detected',
  ],
  'Wheel Assembly': [
    'wheel-impact vibration spikes recurring',
    'bogie resonance trend increasing',
    'lateral oscillation above tolerance',
    'wheel-flat harmonic signature identified',
    'suspension damping imbalance detected',
  ],
  'Axle Bearings': [
    'bearing temperature creep observed',
    'axle-end thermal asymmetry rising',
    'lubrication degradation indicator triggered',
    'bearing friction band widening',
    'axle housing heat retention anomaly',
  ],
  'Fuel System': [
    'injector delivery imbalance detected',
    'fuel burn-rate efficiency loss',
    'combustion feed irregularity pattern',
    'fuel line pressure jitter',
    'filtration resistance increasing',
  ],
};

const ACTION_QUALIFIERS = [
  'Dispatch field crew in next maintenance window.',
  'Increase sampling cadence for this locomotive.',
  'Raise threshold watchlist priority for this unit.',
  'Confirm condition with manual inspection protocol.',
  'Escalate to regional reliability desk if trend persists.',
];

const SENSOR_COLORS = {
  healthy: '#2f8f63',
  warning: '#d39b2a',
  critical: '#cb5a3d',
  info: '#457b9d',
  peach: '#f5a05a',
  orange: '#e8671a',
  sand: '#f4c49a',
};

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function createRng(seed: number): () => number {
  let state = seed + 0x6d2b79f5;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 1): number {
  return Number(value.toFixed(digits));
}

function normalizeStatus(status: string): LocoStatus {
  const value = status.toLowerCase();
  if (value.includes('maint')) {
    return LocoStatus.Maintenance;
  }
  if (value.includes('idle') || value.includes('halt')) {
    return LocoStatus.Idle;
  }
  return LocoStatus.Running;
}

function getSeverity(probability: number): FleetSeverity {
  if (probability >= 0.82) {
    return 'critical';
  }
  if (probability >= 0.55) {
    return 'warning';
  }
  return 'healthy';
}

function getHealthStatus(severity: FleetSeverity): HealthStatus {
  if (severity === 'critical') {
    return HealthStatus.Critical;
  }
  if (severity === 'warning') {
    return HealthStatus.Warning;
  }
  return HealthStatus.Good;
}

function buildRoute(route: number[][]): Array<{ lat: number; lng: number }> {
  return route.map(([lat, lng]) => ({ lat, lng }));
}

function buildMaintenanceWindow(failureProbability: number): string {
  if (failureProbability >= 0.85) {
    return '1-3 hours';
  }
  if (failureProbability >= 0.7) {
    return '3-6 hours';
  }
  if (failureProbability >= 0.55) {
    return '6-12 hours';
  }
  return '12-24 hours';
}

function componentSeverity(probability: number): FleetAlert['severity'] {
  if (probability >= 0.88) {
    return 'emergency';
  }
  if (probability >= 0.72) {
    return 'critical';
  }
  return 'warning';
}

function sensorValidationStatus(deviation: number): DuplicateSensorRecord['validationStatus'] {
  if (deviation >= 18) {
    return 'Sensor Fault Detected';
  }
  if (deviation >= 8) {
    return 'Calibration Required';
  }
  return 'Validated';
}

function buildTelemetrySeries(seedKey: string, samples: number, tick: number, latestTimestamp: number, baseLoad: number, baseWear: number, baseSpeed: number, status: LocoStatus): TelemetrySnapshot[] {
  const rng = createRng(hashString(seedKey));
  const series: TelemetrySnapshot[] = [];

  for (let offset = samples - 1; offset >= 0; offset -= 1) {
    const phase = tick - offset;
    const activityBias = status === LocoStatus.Maintenance ? 0.18 : status === LocoStatus.Idle ? 0.3 : 0.72;
    const loadFactor = clamp(baseLoad + activityBias + Math.sin(phase / 3.4) * 0.12 + (rng() - 0.5) * 0.08, 0.15, 1);
    const wearFactor = clamp(baseWear + phase * 0.008 + Math.sin(phase / 5.8) * 0.03, 0.08, 1.35);
    const thermalStress = loadFactor * 0.62 + wearFactor * 0.38;
    const engineTemperature = round(66 + thermalStress * 34 + Math.sin(phase / 4.1) * 2.2 + (rng() - 0.5) * 2.4, 1);
    const wheelVibration = round(1.8 + wearFactor * 2.6 + loadFactor * 1.9 + Math.abs(Math.sin(phase / 2.7)) * 0.6 + rng() * 0.4, 2);
    const brakePressure = round(8.6 - wearFactor * 2.1 - loadFactor * 0.9 + (rng() - 0.5) * 0.35, 2);
    const axleTemperature = round(engineTemperature - 7 + wearFactor * 6.5 + rng() * 1.1, 1);
    const rpm = round(Math.max(0, baseSpeed * 19 + loadFactor * 460 + (rng() - 0.5) * 70), 0);
    const fuelConsumption = round(92 + loadFactor * 34 + wearFactor * 18 + rng() * 3.2, 1);
    const thermalRisk = clamp((engineTemperature - 78) / 24, 0, 1);
    const vibrationRisk = clamp((wheelVibration - 3.8) / 3.8, 0, 1);
    const brakeRisk = clamp((6.2 - brakePressure) / 3, 0, 1);
    const axleRisk = clamp((axleTemperature - 72) / 20, 0, 1);
    const fuelRisk = clamp((fuelConsumption - 122) / 30, 0, 1);
    const componentRisk = {
      Engine: clamp(thermalRisk * 0.95 + wearFactor * 0.16, 0, 1),
      Braking: clamp(brakeRisk * 0.98 + wearFactor * 0.12, 0, 1),
      'Wheel Assembly': clamp(vibrationRisk * 0.94 + wearFactor * 0.18, 0, 1),
      'Axle Bearings': clamp(axleRisk * 0.92 + wearFactor * 0.18, 0, 1),
      'Fuel System': clamp(fuelRisk * 0.9 + loadFactor * 0.1, 0, 1),
    };
    const sortedComponents = Object.entries(componentRisk).sort((left, right) => right[1] - left[1]);
    const [predictedComponent, topRisk] = sortedComponents[0];
    const failureProbability = clamp(topRisk * 0.82 + wearFactor * 0.12 + loadFactor * 0.08, 0.05, 0.99);
    const healthScore = round(100 - failureProbability * 58 - wearFactor * 16 - Math.max(0, engineTemperature - 82) * 0.4, 0);
    const anomalyIndex = round(clamp((thermalRisk + vibrationRisk + brakeRisk + axleRisk) / 4, 0, 1), 2);
    const severity = getSeverity(failureProbability);

    series.push({
      timestamp: latestTimestamp - offset * 300000,
      engine_temperature: engineTemperature,
      brake_pressure: clamp(brakePressure, 2.4, 8.8),
      wheel_vibration: wheelVibration,
      axle_temperature: axleTemperature,
      rpm,
      fuel_consumption: fuelConsumption,
      load_factor: round(loadFactor, 2),
      wear_factor: round(wearFactor, 2),
      failure_probability: round(failureProbability, 2),
      health_score: clamp(healthScore, 22, 98),
      severity,
      predicted_component: predictedComponent,
      recommended_action: COMPONENT_ACTIONS[predictedComponent],
      estimated_failure_hours: buildMaintenanceWindow(failureProbability),
      anomaly_index: anomalyIndex,
    });
  }

  return series;
}

export function buildFleetModel(baseTrains: BaseTrainLocation[], targetFleetSize: number, tick: number, lastUpdated: number): FleetModel {
  const source = baseTrains.length ? baseTrains : [];
  const fleet: FleetLocomotive[] = [];

  for (let index = 0; index < targetFleetSize; index += 1) {
    const base = source[index % source.length];
    if (!base) {
      break;
    }

    const variant = Math.floor(index / source.length);
    const variantKey = `${base.pnr}-${variant}`;
    const rng = createRng(hashString(variantKey));
    const route = buildRoute(base.route);
    const baseStatus = normalizeStatus(base.status);
    const classCode = LOCO_CLASSES[index % LOCO_CLASSES.length];
    const region = REGIONS[index % REGIONS.length];
    const routeLength = Math.max(route.length, 2);
    // Realistic speed: passenger 60-130 km/h, freight 40-80 km/h
    const isFreight = classCode.startsWith('WAG') || classCode.startsWith('WDG');
    const nominalSpeed = baseStatus === LocoStatus.Running
      ? (isFreight
        ? clamp(base.speed + variant * 2 + rng() * 8, 40, 80)
        : clamp(base.speed + variant * 2 + rng() * 10, 60, 130))
      : baseStatus === LocoStatus.Idle ? 0 : 0;
    // Speed-proportional movement: ~0.002-0.005 segments per tick for realistic crawl
    // A tick is ~4s, so at 100km/h a train covers ~0.11km per tick
    // With ~20 waypoints over ~1400km route, one segment ≈ 70km → 0.0016 segments/tick at 100km/h
    const speedRatio = nominalSpeed / 100;
    const moveRate = speedRatio * (0.002 + rng() * 0.001);
    const routeProgress = (base.route_index + tick * moveRate + variant * 0.65) % (routeLength - 1);
    const routeStart = route[Math.floor(routeProgress)] ?? route[0];
    const routeEnd = route[Math.min(Math.floor(routeProgress) + 1, route.length - 1)] ?? route[route.length - 1];
    const blend = routeProgress % 1;
    const latitude = round(routeStart.lat + (routeEnd.lat - routeStart.lat) * blend + (rng() - 0.5) * 0.005, 4);
    const longitude = round(routeStart.lng + (routeEnd.lng - routeStart.lng) * blend + (rng() - 0.5) * 0.005, 4);
    const baseLoad = 0.22 + (index % 7) * 0.04;
    const baseWear = 0.2 + (variant * 0.05) + (index % 9) * 0.025;
    const baseSpeed = nominalSpeed;
    const telemetrySeries = buildTelemetrySeries(variantKey, 18, tick, lastUpdated, baseLoad, baseWear, baseSpeed, baseStatus);
    const telemetry = telemetrySeries[telemetrySeries.length - 1];
    const componentRisk = {
      Engine: round(clamp((telemetry.engine_temperature - 76) / 24 + telemetry.wear_factor * 0.08, 0, 1), 2),
      Braking: round(clamp((6.1 - telemetry.brake_pressure) / 2.8 + telemetry.wear_factor * 0.06, 0, 1), 2),
      'Wheel Assembly': round(clamp((telemetry.wheel_vibration - 3.6) / 3.6 + telemetry.wear_factor * 0.09, 0, 1), 2),
      'Axle Bearings': round(clamp((telemetry.axle_temperature - 70) / 18 + telemetry.wear_factor * 0.07, 0, 1), 2),
      'Fuel System': round(clamp((telemetry.fuel_consumption - 118) / 25 + telemetry.load_factor * 0.04, 0, 1), 2),
    };
    const sortedComponents = Object.entries(componentRisk).sort((left, right) => right[1] - left[1]);
    const [predictedComponent] = sortedComponents[0];
    const id = variant === 0 ? `IR-${base.pnr}` : `IR-${base.pnr}-${String(variant + 1).padStart(2, '0')}`;
    const activeAlerts = telemetry.failure_probability >= 0.88 ? 3 : telemetry.failure_probability >= 0.72 ? 2 : telemetry.failure_probability >= 0.58 ? 1 : 0;

    fleet.push({
      id,
      name: base.name,
      classCode,
      region,
      status: telemetry.severity === 'critical' && baseStatus !== LocoStatus.Maintenance ? LocoStatus.Running : baseStatus,
      speed: baseStatus === LocoStatus.Running ? round(clamp(baseSpeed + Math.sin(tick / 5 + index) * 3, isFreight ? 35 : 45, isFreight ? 85 : 135), 0) : 0,
      location: { lat: latitude, lng: longitude },
      history: route.slice(0, Math.max(1, Math.floor(routeProgress))).map((point) => ({ lat: point.lat, lng: point.lng })),
      route,
      routeIndex: Math.floor(routeProgress),
      direction: base.direction,
      healthHistory: telemetrySeries.map((sample) => ({
        timestamp: sample.timestamp,
        temperature: sample.engine_temperature,
        vibration: sample.wheel_vibration,
        brake_pressure: sample.brake_pressure,
        status: getHealthStatus(sample.severity),
      })),
      healthStatus: base.health_status,
      telemetry,
      telemetrySeries,
      healthScore: telemetry.health_score,
      activeAlerts,
      lastTelemetryTimestamp: telemetry.timestamp,
      maintenanceAction: telemetry.recommended_action,
      failureWindow: telemetry.estimated_failure_hours,
      componentRisk,
      eventRatePerMinute: round(600 + telemetry.load_factor * 220 + telemetry.anomaly_index * 90, 0),
      prediction: {
        prediction_class: componentSeverity(telemetry.failure_probability) === 'warning' ? 1 : componentSeverity(telemetry.failure_probability) === 'critical' ? 2 : 3,
        prediction_label: telemetry.predicted_component,
        confidence: round(telemetry.failure_probability * 100, 1),
      },
    });
  }

  const topRiskLocomotives = [...fleet].sort((left, right) => right.telemetry.failure_probability - left.telemetry.failure_probability).slice(0, 6);
  const alerts: FleetAlert[] = topRiskLocomotives
    .filter((locomotive) => locomotive.telemetry.failure_probability >= 0.56)
    .flatMap((locomotive, index) => {
      const alertsForLoco = Math.max(1, locomotive.activeAlerts);
      return Array.from({ length: alertsForLoco }, (_, alertIndex) => ({
        id: `${locomotive.id}-${alertIndex + 1}`,
        locomotiveId: locomotive.id,
        title: `${locomotive.telemetry.predicted_component} anomaly`,
        component: locomotive.telemetry.predicted_component,
        severity: componentSeverity(clamp(locomotive.telemetry.failure_probability + alertIndex * 0.04, 0, 0.99)),
        failureProbability: round(clamp(locomotive.telemetry.failure_probability + alertIndex * 0.04, 0, 0.99), 2),
        recommendedAction: locomotive.maintenanceAction,
        timestamp: lastUpdated - index * 420000 - alertIndex * 90000,
        description: `${locomotive.region} corridor reporting elevated ${locomotive.telemetry.predicted_component.toLowerCase()} risk on ${locomotive.classCode}.`,
        acknowledged: false,
      }));
    })
    .sort((left, right) => right.timestamp - left.timestamp);

  const maintenanceForecast: MaintenanceForecastItem[] = topRiskLocomotives.map((locomotive) => ({
    locomotiveId: locomotive.id,
    classCode: locomotive.classCode,
    component: locomotive.telemetry.predicted_component,
    failureProbability: locomotive.telemetry.failure_probability,
    healthScore: locomotive.healthScore,
    recommendedAction: locomotive.maintenanceAction,
    failureWindow: locomotive.failureWindow,
    severity: locomotive.telemetry.severity,
  }));

  const duplicateSensors: DuplicateSensorRecord[] = fleet.slice(0, 16).map((locomotive, index) => {
    const baseValue = locomotive.telemetry.engine_temperature;
    const rng = createRng(hashString(`${locomotive.id}-dup-${tick}`));
    const drift = (rng() - 0.5) * 4;
    const faultBoost = locomotive.telemetry.severity === 'critical' ? 18 + rng() * 7 : locomotive.telemetry.severity === 'warning' ? 6 + rng() * 4 : rng() * 2;
    const sensorA = round(baseValue + drift, 1);
    const sensorB = round(baseValue + (rng() - 0.5) * 2.6, 1);
    const sensorC = round(baseValue + (rng() > 0.72 ? faultBoost : (rng() - 0.5) * 3.4), 1);
    const maxValue = Math.max(sensorA, sensorB, sensorC);
    const minValue = Math.min(sensorA, sensorB, sensorC);
    const deviation = round(maxValue - minValue, 1);
    const validationStatus = sensorValidationStatus(deviation);
    const severity: FleetSeverity = validationStatus === 'Sensor Fault Detected' ? 'critical' : validationStatus === 'Calibration Required' ? 'warning' : 'healthy';

    return {
      locomotiveId: locomotive.id,
      sensorType: index % 2 === 0 ? 'Engine Temperature' : 'Brake Pressure',
      sensorA,
      sensorB,
      sensorC,
      unit: index % 2 === 0 ? 'C' : 'bar',
      deviation,
      validationStatus,
      severity,
      timestamp: lastUpdated - index * 15000,
    };
  });

  const detailedFaultEvents: FaultStreamEvent[] = [];
  const riskOrderedFleet = [...fleet]
    .sort((left, right) => right.telemetry.failure_probability - left.telemetry.failure_probability)
    .slice(0, Math.min(fleet.length, 36));

  riskOrderedFleet.forEach((locomotive, locoIndex) => {
    const rng = createRng(hashString(`${locomotive.id}-fault-stream-${tick}`));
    const rankedComponents = Object.entries(locomotive.componentRisk)
      .sort((left, right) => right[1] - left[1])
      .map(([component]) => component);
    const candidateComponents = rankedComponents.slice(0, Math.min(3, rankedComponents.length));
    const eventCount = locomotive.telemetry.severity === 'critical'
      ? 5
      : locomotive.telemetry.severity === 'warning'
        ? 4
        : 2;

    for (let eventIndex = 0; eventIndex < eventCount; eventIndex += 1) {
      const component = candidateComponents[(eventIndex + Math.floor(rng() * candidateComponents.length)) % candidateComponents.length];
      const variants = FAULT_VARIANTS[component] ?? ['anomaly pattern detected'];
      const variant = variants[Math.floor(rng() * variants.length)];
      const severityScore = clamp(locomotive.telemetry.failure_probability + (rng() - 0.5) * 0.28 + eventIndex * 0.04, 0, 1);
      const severity: FaultStreamEvent['severity'] = severityScore >= 0.7 ? 'critical' : 'warning';
      const actionSuffix = ACTION_QUALIFIERS[Math.floor(rng() * ACTION_QUALIFIERS.length)];
      const baseAction = COMPONENT_ACTIONS[component] ?? locomotive.maintenanceAction;
      const timeOffset = locoIndex * 180000 + eventIndex * (45000 + Math.floor(rng() * 40000));

      detailedFaultEvents.push({
        id: `fault-${locomotive.id}-${tick}-${eventIndex}`,
        timestamp: lastUpdated - timeOffset,
        locomotiveId: locomotive.id,
        faultType: `${component}: ${variant}`,
        severity,
        recommendedAction: `${baseAction} ${actionSuffix}`,
      });
    }
  });

  const alertBackfillEvents: FaultStreamEvent[] = alerts.map((alert, index) => {
    const severity: FaultStreamEvent['severity'] = alert.severity === 'warning' ? 'warning' : 'critical';
    const wording = severity === 'critical' ? 'failure window tightening' : 'degradation trend active';
    return {
      id: `fault-alert-${alert.id}`,
      timestamp: alert.timestamp - index * 12000,
      locomotiveId: alert.locomotiveId,
      faultType: `${alert.component}: ${wording}`,
      severity,
      recommendedAction: alert.recommendedAction,
    };
  });

  const faultStream: FaultStreamEvent[] = [...detailedFaultEvents, ...alertBackfillEvents]
    .sort((left, right) => right.timestamp - left.timestamp)
    .slice(0, 140);

  const routeMap = new Map<string, RailRoute>();
  fleet.forEach((locomotive) => {
    const first = locomotive.route[0];
    const last = locomotive.route[locomotive.route.length - 1];
    const key = `${first?.lat}-${first?.lng}-${last?.lat}-${last?.lng}`;
    if (!routeMap.has(key)) {
      routeMap.set(key, {
        id: `ROUTE-${String(routeMap.size + 1).padStart(2, '0')}`,
        name: `${locomotive.region} Corridor ${routeMap.size + 1}`,
        points: locomotive.route,
      });
    }
  });
  const railNetwork: RailRoute[] = [...routeMap.values()].slice(0, 16);

  const labels = topRiskLocomotives[0]?.telemetrySeries.map((sample) => new Date(sample.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) ?? [];
  const aggregateSeries = labels.map((_, sampleIndex) => {
    const slice = fleet.map((locomotive) => locomotive.telemetrySeries[sampleIndex]).filter(Boolean);
    const average = (selector: (sample: TelemetrySnapshot) => number) => slice.reduce((sum, sample) => sum + selector(sample), 0) / Math.max(slice.length, 1);
    return {
      engineTemperature: round(average((sample) => sample.engine_temperature), 1),
      wheelVibration: round(average((sample) => sample.wheel_vibration), 2),
      brakePressure: round(average((sample) => sample.brake_pressure), 2),
      failureProbability: round(average((sample) => sample.failure_probability) * 100, 1),
      anomalyIndex: round(average((sample) => sample.anomaly_index) * 100, 1),
    };
  });

  const healthDistribution = [
    { label: 'Healthy', value: fleet.filter((locomotive) => locomotive.telemetry.severity === 'healthy').length, color: SENSOR_COLORS.healthy },
    { label: 'Warning', value: fleet.filter((locomotive) => locomotive.telemetry.severity === 'warning').length, color: SENSOR_COLORS.warning },
    { label: 'Critical', value: fleet.filter((locomotive) => locomotive.telemetry.severity === 'critical').length, color: SENSOR_COLORS.critical },
  ];

  const componentRiskComparison = ['Engine', 'Braking', 'Wheel Assembly', 'Axle Bearings', 'Fuel System'].map((component, index) => ({
    label: component,
    value: round(fleet.reduce((sum, locomotive) => sum + (locomotive.componentRisk[component] ?? 0), 0) / Math.max(fleet.length, 1) * 100, 1),
    color: [SENSOR_COLORS.orange, SENSOR_COLORS.peach, '#cb5a3d', '#d39b2a', '#6f8d8c'][index],
  }));

  const sensorActivity = [
    { label: 'Engine temp', value: fleet.length * 1, color: SENSOR_COLORS.orange },
    { label: 'Brake pressure', value: fleet.length * 1, color: '#6f8d8c' },
    { label: 'Wheel vibration', value: fleet.length * 1, color: SENSOR_COLORS.peach },
    { label: 'Axle temp', value: fleet.length * 1, color: '#cb5a3d' },
    { label: 'RPM', value: fleet.length * 1, color: '#457b9d' },
    { label: 'Fuel', value: fleet.length * 1, color: '#8b6a54' },
  ];

  const averageHealth = round(fleet.reduce((sum, locomotive) => sum + locomotive.healthScore, 0) / Math.max(fleet.length, 1), 0);
  const predictedFailures = fleet.filter((locomotive) => locomotive.telemetry.failure_probability >= 0.78).length;
  const telemetryEventsPerMinute = fleet.length * 10 * 60;
  const criticalAlertCount = alerts.filter((alert) => alert.severity !== 'warning').length;
  const mtbfHours = round(
    Math.max(6, (fleet.length * 72) / Math.max(predictedFailures + criticalAlertCount * 0.4, 1)),
    1,
  );
  const mttrHours = round(
    clamp(1.8 + (predictedFailures / Math.max(fleet.length, 1)) * 10 + criticalAlertCount * 0.12, 1.2, 12),
    1,
  );
  const componentLifecycle = componentRiskComparison.map((component) => {
    const risk = component.value / 100;
    const healthPct = round(clamp(100 - risk * 85, 8, 99), 1);
    const avgHoursToFailure = round(clamp(mtbfHours * (1.2 - risk), 4, 240), 1);
    const lifecycleStage: 'Healthy' | 'Observe' | 'At Risk' = risk >= 0.7 ? 'At Risk' : risk >= 0.4 ? 'Observe' : 'Healthy';
    return {
      component: component.label,
      healthPct,
      avgHoursToFailure,
      lifecycleStage,
    };
  });
  const reliabilityLabels = ['0h', '24h', '48h', '72h', '96h', '120h', '144h', '168h'];
  const beta = clamp(1.25 + predictedFailures / Math.max(fleet.length * 0.18, 1), 1.1, 3.2);
  const eta = Math.max(mtbfHours * 1.45, 16);
  const reliabilityCurve = reliabilityLabels.map((_, index) => {
    const t = index * 24;
    const reliability = Math.exp(-Math.pow(t / eta, beta));
    return round(reliability * 100, 1);
  });
  const weibullPdf = reliabilityLabels.map((_, index) => {
    const t = Math.max(index * 24, 1);
    const ratio = t / eta;
    const pdf = (beta / eta) * Math.pow(ratio, beta - 1) * Math.exp(-Math.pow(ratio, beta));
    return round(pdf * 100, 2);
  });
  const weibullCdf = reliabilityLabels.map((_, index) => {
    const t = index * 24;
    const cdf = 1 - Math.exp(-Math.pow(t / eta, beta));
    return round(cdf * 100, 1);
  });
  const analytics: FleetAnalytics = {
    kpis: [
      { label: 'Total locomotives', value: `${fleet.length}`, delta: '+12 staged from reserve pool', tone: 'info' },
      { label: 'Fleet health score', value: `${averageHealth}%`, delta: `${healthDistribution[2].value} critical units`, tone: averageHealth >= 84 ? 'healthy' : averageHealth >= 72 ? 'warning' : 'critical' },
      { label: 'Active alerts', value: `${alerts.length}`, delta: `${alerts.filter((alert) => alert.severity !== 'warning').length} high severity`, tone: alerts.length < 8 ? 'healthy' : alerts.length < 14 ? 'warning' : 'critical' },
      { label: 'Predicted failures (24h)', value: `${predictedFailures}`, delta: `${maintenanceForecast[0]?.locomotiveId ?? 'No unit'} most exposed`, tone: predictedFailures < 4 ? 'healthy' : predictedFailures < 8 ? 'warning' : 'critical' },
      { label: 'Telemetry events / min', value: telemetryEventsPerMinute.toLocaleString(), delta: `${fleet.length * 10} events / sec`, tone: 'info' },
    ],
    labels,
    engineTemperatureTrend: aggregateSeries.map((sample) => sample.engineTemperature),
    wheelVibrationTrend: aggregateSeries.map((sample) => sample.wheelVibration),
    brakePressureTrend: aggregateSeries.map((sample) => sample.brakePressure),
    failureProbabilityTrend: aggregateSeries.map((sample) => sample.failureProbability),
    anomalyTrend: aggregateSeries.map((sample) => sample.anomalyIndex),
    healthDistribution,
    componentRiskComparison,
    sensorActivity,
    mtbfHours,
    mttrHours,
    componentLifecycle,
    reliabilityLabels,
    reliabilityCurve,
    weibullPdf,
    weibullCdf,
  };

  const devOpsMetrics: DevOpsMetric[] = [
    { label: 'Telemetry throughput', value: `${(fleet.length * 10).toLocaleString()} eps`, detail: 'Redis stream ingestion over the last 60 seconds.', trend: 4.2, status: 'healthy' },
    { label: 'Prediction latency', value: `${round(96 + fleet.length * 0.24, 0)} ms`, detail: 'Median inference duration across predictor pods.', trend: -3.4, status: 'healthy' },
    { label: 'Service uptime', value: '99.97%', detail: 'Gateway, predictor, simulator, and alerter combined SLA.', trend: 0.4, status: 'info' },
    { label: 'Database queries', value: `${(fleet.length * 3.4).toFixed(0)}/s`, detail: 'Health, location, and threshold read path.', trend: 2.6, status: 'info' },
    { label: 'CPU usage', value: `${round(41 + predictedFailures * 2.4, 0)}%`, detail: 'Simulated orchestration headroom across services.', trend: predictedFailures > 5 ? 5.1 : -1.2, status: predictedFailures > 6 ? 'warning' : 'healthy' },
  ];

  const mlPipeline: MLPipelineStatus = {
    modelVersion: `PredictiveFailure-v${2 + (tick % 2)}.${3 + (tick % 5)}`,
    modelAccuracy: round(92.5 + (tick % 6) * 0.32, 1),
    pipelineStatus: predictedFailures >= 9 ? 'Failed' : predictedFailures >= 6 ? 'Deploying' : 'Running',
    lastDeploymentTime: lastUpdated - (2 + (tick % 6)) * 3600000,
  };

  return {
    fleet,
    alerts,
    topRiskLocomotives,
    maintenanceForecast,
    duplicateSensors,
    faultStream,
    railNetwork,
    mlPipeline,
    devOpsMetrics,
    analytics,
  };
}