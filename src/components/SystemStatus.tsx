/**
 * SystemStatus — top-bar component showing microservice health,
 * WebSocket connection, and simulator status.
 */
import React from 'react';
import { Wifi, WifiOff, Server, Activity, Brain, Bell } from 'lucide-react';

interface ServiceStatus {
  name: string;
  healthy: boolean;
}

interface SystemStatusProps {
  wsConnected: boolean;
  services?: ServiceStatus[];
  modelLoaded?: boolean;
  alertCount?: number;
}

export const SystemStatus: React.FC<SystemStatusProps> = ({
  wsConnected,
  services = [],
  modelLoaded = false,
  alertCount = 0,
}) => {
  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-gray-800/80 border-b border-gray-700 text-xs font-mono">
      {/* WS Connection */}
      <div className="flex items-center gap-1.5">
        {wsConnected ? (
          <>
            <Wifi className="h-3.5 w-3.5 text-green-400" />
            <span className="text-green-400">LIVE</span>
          </>
        ) : (
          <>
            <WifiOff className="h-3.5 w-3.5 text-red-400" />
            <span className="text-red-400">OFFLINE</span>
          </>
        )}
      </div>

      <div className="w-px h-4 bg-gray-600" />

      {/* Service statuses */}
      {services.map(s => (
        <div key={s.name} className="flex items-center gap-1">
          <Server className="h-3 w-3 text-gray-500" />
          <span className={s.healthy ? 'text-gray-300' : 'text-red-400'}>{s.name}</span>
          <span className={`h-1.5 w-1.5 rounded-full ${s.healthy ? 'bg-green-500' : 'bg-red-500'}`} />
        </div>
      ))}

      <div className="flex-1" />

      {/* ML Model */}
      <div className="flex items-center gap-1.5">
        <Brain className="h-3.5 w-3.5 text-purple-400" />
        <span className={modelLoaded ? 'text-purple-300' : 'text-gray-500'}>
          ML {modelLoaded ? 'Active' : 'Fallback'}
        </span>
      </div>

      <div className="w-px h-4 bg-gray-600" />

      {/* Alert counter */}
      <div className="flex items-center gap-1.5">
        <Bell className="h-3.5 w-3.5 text-yellow-400" />
        <span className={alertCount > 0 ? 'text-yellow-300' : 'text-gray-500'}>
          {alertCount} Alert{alertCount !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
};
