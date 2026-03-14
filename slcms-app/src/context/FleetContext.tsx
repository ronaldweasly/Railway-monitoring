import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { initialLocomotives } from '../constants';
import { buildFleetModel, type BaseTrainLocation } from '../services/operationsData';
import type { FleetModel } from '../types';

const POLL_INTERVAL_MS = 8000;
const SIMULATION_INTERVAL_MS = 4000;
const TARGET_FLEET_SIZE = 120;

interface FleetContextType extends FleetModel {
  selectedLocoId: string | null;
  setSelectedLocoId: (id: string) => void;
  isLoading: boolean;
  fetchError: string | null;
  lastUpdated: number;
}

const FleetContext = createContext<FleetContextType | null>(null);

export function useFleet(): FleetContextType {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error('useFleet must be used within FleetProvider');
  return ctx;
}

function fallbackBaseTrains(): BaseTrainLocation[] {
  return initialLocomotives.map((loco) => ({
    pnr: loco.id,
    name: loco.name ?? loco.id,
    latitude: loco.location.lat,
    longitude: loco.location.lng,
    speed: loco.speed,
    status: loco.status,
    route_index: loco.routeIndex,
    direction: loco.direction,
    route: loco.route.map((point) => [point.lat, point.lng]),
    health_status: loco.healthStatus,
  }));
}

function normalizeLocationPayload(payload: unknown): BaseTrainLocation[] {
  if (Array.isArray(payload)) return payload as BaseTrainLocation[];
  if (payload && typeof payload === 'object' && Array.isArray((payload as { trains?: unknown[] }).trains)) {
    return (payload as { trains: BaseTrainLocation[] }).trains;
  }
  return [];
}

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [baseTrains, setBaseTrains] = useState<BaseTrainLocation[]>(fallbackBaseTrains());
  const [selectedLocoId, setSelectedLocoId] = useState<string | null>(null);
  const [lastRefreshTick, setLastRefreshTick] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadLocations = async () => {
      try {
        const response = await fetch('/api/trains/locations');
        if (!response.ok) throw new Error(`Location service returned ${response.status}`);
        const payload = normalizeLocationPayload(await response.json());
        if (isMounted && payload.length > 0) {
          setBaseTrains(payload);
          setFetchError(null);
        }
      } catch (error) {
        if (isMounted) setFetchError(error instanceof Error ? error.message : 'Unable to refresh fleet data');
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setLastUpdated(Date.now());
          setLastRefreshTick((v) => v + 1);
        }
      }
    };
    loadLocations();
    const interval = window.setInterval(loadLocations, POLL_INTERVAL_MS);
    return () => { isMounted = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setLastRefreshTick((v) => v + 1);
      setLastUpdated(Date.now());
    }, SIMULATION_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  const fleetModel = useMemo(
    () => buildFleetModel(baseTrains, TARGET_FLEET_SIZE, lastRefreshTick, lastUpdated),
    [baseTrains, lastRefreshTick, lastUpdated],
  );

  useEffect(() => {
    if (!fleetModel.fleet.length) return;
    setSelectedLocoId((current) => current ?? fleetModel.topRiskLocomotives[0]?.id ?? fleetModel.fleet[0].id);
  }, [fleetModel.fleet, fleetModel.topRiskLocomotives]);

  const value = useMemo<FleetContextType>(
    () => ({ ...fleetModel, selectedLocoId, setSelectedLocoId, isLoading, fetchError, lastUpdated }),
    [fleetModel, selectedLocoId, isLoading, fetchError, lastUpdated],
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}
