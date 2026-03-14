import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Locomotive } from '../types';

// CSS for the pulse animation is expected to be in index.css or added via style tag
const PULSE_STYLE = `
@keyframes pulse-ring {
  0% { transform: scale(0.33); opacity: 1; }
  80%, 100% { opacity: 0; }
}
@keyframes pulse-dot {
  0% { transform: scale(0.8); }
  50% { transform: scale(1); }
  100% { transform: scale(0.8); }
}
.loco-marker-icon {
  background: transparent;
  border: none;
}
`;

const getStatusColor = (status: string) => {
    switch (status) {
        case 'Running': return '#22c55e'; // green-500
        case 'Idle': return '#eab308'; // yellow-500
        case 'Maintenance': return '#ef4444'; // red-500
        default: return '#9ca3af'; // gray-400
    }
};

const createLocoIcon = (status: string, isSelected: boolean, heading: number = 0) => {
    const color = getStatusColor(status);
    const size = isSelected ? 48 : 36;
    const isRunning = status === 'Running';

    // SVG for the train icon
    const svgIcon = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5)); transition: all 0.3s ease;">
        <circle cx="12" cy="12" r="11" fill="#1f2937" stroke="${color}" stroke-width="${isSelected ? 3 : 2}" />
        <path d="M16 6l-3.5 9h-1L8 6h2l1.5 5 1.5-5h3z" fill="${color}" transform="translate(0, 2) scale(0.8) translate(3, 1)" />
        ${isRunning ? `<circle cx="12" cy="12" r="12" fill="${color}" opacity="0.3"><animate attributeName="r" from="12" to="20" dur="1.5s" repeatCount="indefinite"/><animate attributeName="opacity" from="0.3" to="0" dur="1.5s" repeatCount="indefinite"/></circle>` : ''}
      </svg>
    `;

    return L.divIcon({
        html: `<div style="position: relative; width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center;">
                ${isSelected ? `<div style="position: absolute; width: 100%; height: 100%; border-radius: 50%; border: 2px solid ${color}; animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;"></div>` : ''}
                ${svgIcon}
               </div>`,
        className: 'loco-marker-icon',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
};

// Component to handle smooth marker movement
const LocoMarker: React.FC<{ loco: Locomotive; isSelected: boolean; onSelect: (id: string) => void }> = ({ loco, isSelected, onSelect }) => {
    const markerRef = useRef<L.Marker>(null);
    const [position, setPosition] = useState<[number, number]>([loco.location.lat, loco.location.lng]);
    const requestRef = useRef<number>();
    const previousTimeRef = useRef<number>();
    const targetPosRef = useRef<[number, number]>([loco.location.lat, loco.location.lng]);
    const startPosRef = useRef<[number, number]>([loco.location.lat, loco.location.lng]);
    const animationProgress = useRef(0);

    // Update target when loco location changes
    useEffect(() => {
        const newLat = loco.location.lat;
        const newLng = loco.location.lng;

        // If target changed
        if (newLat !== targetPosRef.current[0] || newLng !== targetPosRef.current[1]) {
            startPosRef.current = position;
            targetPosRef.current = [newLat, newLng];
            animationProgress.current = 0;
        }
    }, [loco.location.lat, loco.location.lng, position]);

    // Animation loop
    useEffect(() => {
        const animate = (time: number) => {
            if (previousTimeRef.current !== undefined) {
                const deltaTime = time - previousTimeRef.current;

                // Animation speed: complete transition in approx 1.5s (slightly faster than 2s poll)
                // This ensures we arrive just before next update or stay there
                const speed = 0.001 * deltaTime;

                if (animationProgress.current < 1) {
                    animationProgress.current = Math.min(animationProgress.current + speed, 1);

                    const lat = startPosRef.current[0] + (targetPosRef.current[0] - startPosRef.current[0]) * animationProgress.current;
                    const lng = startPosRef.current[1] + (targetPosRef.current[1] - startPosRef.current[1]) * animationProgress.current;

                    setPosition([lat, lng]);
                }
            }
            previousTimeRef.current = time;
            requestRef.current = requestAnimationFrame(animate);
        };

        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current!);
    }, []);

    // Update Leaflet marker directly for best performance
    useEffect(() => {
        if (markerRef.current) {
            markerRef.current.setLatLng(position);
        }
    }, [position]);

    return (
        <Marker
            ref={markerRef}
            position={position}
            icon={createLocoIcon(loco.status, isSelected)}
            eventHandlers={{ click: () => onSelect(loco.id) }}
        >
            <Popup className="custom-popup">
                <div className="font-sans text-sm p-1">
                    <div className="flex items-center justify-between mb-2 border-b border-gray-200 pb-1">
                        <span className="font-bold text-base text-blue-600">{loco.id}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full text-white ${loco.status === 'Running' ? 'bg-green-500' : loco.status === 'Idle' ? 'bg-yellow-500' : 'bg-red-500'}`}>
                            {loco.status}
                        </span>
                    </div>
                    <p className="my-1"><strong className="text-gray-600">Name:</strong> {loco.name}</p>
                    <p className="my-1"><strong className="text-gray-600">Speed:</strong> {loco.speed.toFixed(1)} km/h</p>
                    <p className="my-1"><strong className="text-gray-600">Route:</strong> {loco.routeIndex.toFixed(1)} / {loco.route.length}</p>
                </div>
            </Popup>
        </Marker>
    );
};

const MapUpdater: React.FC<{ selectedLoco: Locomotive | undefined }> = ({ selectedLoco }) => {
    const map = useMap();
    const firstRun = useRef(true);

    useEffect(() => {
        if (selectedLoco && firstRun.current) {
            map.setView([selectedLoco.location.lat, selectedLoco.location.lng], 6);
            firstRun.current = false;
        } else if (selectedLoco) {
            // Optional: Smooth pan to selected train, but don't force it constantly to allow user panning
            // map.panTo([selectedLoco.location.lat, selectedLoco.location.lng], { animate: true, duration: 1 });
        }
    }, [selectedLoco, map]);
    return null;
};

interface MapComponentProps {
    locomotives: Locomotive[];
    selectedLocoId: string | null;
    onSelectLoco: (id: string | null) => void;
}

export const MapComponent: React.FC<MapComponentProps> = ({ locomotives, selectedLocoId, onSelectLoco }) => {
    const selectedLoco = locomotives.find(l => l.id === selectedLocoId);

    return (
        <>
            <style>{PULSE_STYLE}</style>
            <MapContainer center={[22.5, 82]} zoom={5} style={{ height: '100%', width: '100%', backgroundColor: '#111827' }} >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />
                {locomotives.map(loco => (
                    <React.Fragment key={loco.id}>
                        {selectedLocoId === loco.id && (
                            <>
                                <Polyline positions={loco.history} pathOptions={{ color: '#3b82f6', weight: 4, opacity: 0.6 }} />
                                <Polyline positions={loco.route} pathOptions={{ color: '#4b5563', weight: 2, dashArray: '5, 10', opacity: 0.5 }} />
                            </>
                        )}
                        <LocoMarker
                            loco={loco}
                            isSelected={loco.id === selectedLocoId}
                            onSelect={onSelectLoco}
                        />
                    </React.Fragment>
                ))}
                <MapUpdater selectedLoco={selectedLoco} />
            </MapContainer>
        </>
    );
};

