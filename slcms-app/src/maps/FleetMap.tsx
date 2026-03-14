import React from 'react';
import { MapContainer, Marker, Popup, Polyline, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { FleetLocomotive, RailRoute } from '../types';

interface FleetMapProps {
  fleet: FleetLocomotive[];
  railNetwork: RailRoute[];
  selectedLocomotiveId: string | null;
  onSelectLocomotive: (locomotiveId: string) => void;
}

function markerColor(severity: FleetLocomotive['telemetry']['severity']): string {
  if (severity === 'critical') {
    return '#EF4444';
  }
  if (severity === 'warning') {
    return '#FACC15';
  }
  return '#22C55E';
}

function createMarkerIcon(locomotive: FleetLocomotive, isSelected: boolean) {
  return L.divIcon({
    className: 'fleet-marker-shell',
    html: `<div class="fleet-marker ${isSelected ? 'selected' : ''}" style="--marker-color:${markerColor(locomotive.telemetry.severity)}"><span>${locomotive.activeAlerts}</span></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });
}

export function FleetMap({ fleet, railNetwork, selectedLocomotiveId, onSelectLocomotive }: FleetMapProps) {
  return (
    <section className="ops-panel map-panel" data-reveal>
      <div className="panel-header compact">
        <div>
          <p className="panel-kicker">Indian Railways Network Map</p>
          <h3>Live route tracking across 16 corridors — Golden Quadrilateral &amp; beyond</h3>
        </div>
        <div className="map-legend">
          <span><i style={{ background: '#22C55E' }} />Healthy</span>
          <span><i style={{ background: '#FACC15' }} />Warning</span>
          <span><i style={{ background: '#EF4444' }} />Critical</span>
        </div>
      </div>
      <div className="map-wrapper">
        <MapContainer center={[21.5, 80.0]} zoom={5} scrollWheelZoom className="operations-map industrial">
          <TileLayer
            attribution='&copy; OpenStreetMap, &copy; CARTO'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {railNetwork.map((route) => (
            <Polyline
              key={route.id}
              positions={route.points.map((point) => [point.lat, point.lng])}
              pathOptions={{ color: '#00C2FF', weight: 2, opacity: 0.36 }}
            />
          ))}
          {fleet.map((locomotive) => (
            <Marker
              key={locomotive.id}
              position={[locomotive.location.lat, locomotive.location.lng]}
              icon={createMarkerIcon(locomotive, locomotive.id === selectedLocomotiveId)}
              eventHandlers={{ click: () => onSelectLocomotive(locomotive.id) }}
            >
              <Popup className="custom-popup">
                <div className="map-popup-card">
                  <p className="popup-title">{locomotive.id}</p>
                  <p className="popup-meta">{locomotive.classCode} | {locomotive.region}</p>
                  <div className="popup-speed-badge">
                    <span className="speed-value">{locomotive.speed}</span>
                    <span className="speed-unit">km/h</span>
                  </div>
                  <div className="popup-grid">
                    <span>Health score</span>
                    <strong>{locomotive.healthScore}%</strong>
                    <span>Status</span>
                    <strong style={{ textTransform: 'capitalize' }}>{locomotive.status}</strong>
                    <span>Engine temp</span>
                    <strong>{locomotive.telemetry.engine_temperature.toFixed(1)}°C</strong>
                    <span>Severity</span>
                    <strong style={{ textTransform: 'capitalize' }}>{locomotive.telemetry.severity}</strong>
                    <span>Brake pressure</span>
                    <strong>{locomotive.telemetry.brake_pressure.toFixed(1)} bar</strong>
                    <span>Failure risk</span>
                    <strong>{(locomotive.telemetry.failure_probability * 100).toFixed(0)}%</strong>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </section>
  );
}