# SLCMS Operations Center Blueprint

## Target operating model

SLCMS is structured as a simulated railway network operations center with five production-style planes:

1. Telemetry plane: simulator emits locomotive telemetry, GPS, degradation signals, and failure risk indicators for 50 to 200 locomotives.
2. Gateway plane: FastAPI gateway exposes fleet locations, train metadata, and websocket streams to the dashboard.
3. Intelligence plane: predictor consumes telemetry and produces failure probabilities, component-level risk, and maintenance recommendations.
4. Alerting plane: alerter applies severity rules and distributes warning, critical, and emergency events.
5. Experience plane: React operations dashboard presents fleet posture, map intelligence, alert management, predictive maintenance, and DevOps metrics.

## Frontend layout

- App shell: [src/App.tsx](src/App.tsx)
- Operations dashboard: [src/dashboards/OperationsDashboard.tsx](src/dashboards/OperationsDashboard.tsx)
- Fleet simulation and analytics model: [src/services/operationsData.ts](src/services/operationsData.ts)
- Reusable charts: [src/charts/AnalyticsChart.tsx](src/charts/AnalyticsChart.tsx)
- Clustered fleet map: [src/maps/FleetMap.tsx](src/maps/FleetMap.tsx)
- Warm glassmorphism design system: [src/index.css](src/index.css)

## Telemetry contract

Each locomotive telemetry frame includes:

- engine_temperature
- brake_pressure
- wheel_vibration
- axle_temperature
- rpm
- fuel_consumption
- load_factor
- wear_factor
- failure_probability
- health_score
- severity
- predicted_component
- recommended_action
- estimated_failure_window

Legacy keys remain available where existing services still expect them:

- temperature
- vibration
- speed

## Simulator behavior

Primary simulator logic lives in [simulator/generator.py](simulator/generator.py).

The degradation model applies:

- gradual wear increase each cycle
- load-driven thermal and vibration effects
- scenario-specific fault amplification
- component-level risk scoring
- health score and failure window derivation

Supported scenarios:

- normal
- overheat
- brake_fail
- vibration_anomaly
- axle_overheat
- fuel_efficiency_loss

Fleet scaling is controlled through [simulator/main.py](simulator/main.py) with a configurable `fleet_size` between 50 and 200.

## Dashboard panels

The operations dashboard presents:

- KPI summary cards
- engine temperature, vibration, brake pressure, failure probability, anomaly, and activity charts
- clustered fleet monitoring map
- top-risk locomotive queue
- structured alert feed and alert timeline
- predictive maintenance forecast
- DevOps monitoring widgets

## Next architecture step

If the platform moves beyond simulated telemetry, the next safe evolution is to formalize a shared telemetry schema between simulator, gateway, predictor, and frontend, then place the predictor and alerter behind asynchronous event topics instead of direct polling.