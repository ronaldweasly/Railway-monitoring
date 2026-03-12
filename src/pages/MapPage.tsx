import React from 'react';
import { useFleet } from '../context/FleetContext';
import { FleetMap } from '../maps/FleetMap';

export function MapPage() {
  const { fleet, railNetwork, selectedLocoId, setSelectedLocoId } = useFleet();

  return (
    <div className="page-animate">
      <div className="page-heading">
        <div>
          <h2 className="page-title">Railway Network Map</h2>
          <p className="page-subtitle">Live route tracking and locomotive positions across the Indian railway network</p>
        </div>
        <div className="page-badge mono">{fleet.length} tracked</div>
      </div>

      <section>
        <FleetMap
          fleet={fleet}
          railNetwork={railNetwork}
          selectedLocomotiveId={selectedLocoId}
          onSelectLocomotive={setSelectedLocoId}
        />
      </section>
    </div>
  );
}
