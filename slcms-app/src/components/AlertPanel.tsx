/**
 * AlertPanel — real-time sidebar panel showing live alerts.
 * Sits inside the sidebar alongside the train list.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import type { Alert } from '../api/client';

interface AlertPanelProps {
  alerts: Alert[];
  onAcknowledge?: (id: number) => void;
}

const SEVERITY_CONFIG = {
  info: { icon: Bell, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  critical: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
};

export const AlertPanel: React.FC<AlertPanelProps> = ({ alerts, onAcknowledge }) => {
  const [filter, setFilter] = useState<'all' | 'warning' | 'critical'>('all');

  const filtered = alerts.filter(
    a => filter === 'all' || a.severity === filter
  );

  const criticalCount = alerts.filter(a => a.severity === 'critical' && !a.acknowledged).length;
  const warningCount = alerts.filter(a => a.severity === 'warning' && !a.acknowledged).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 bg-gray-800/50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-200 flex items-center gap-2">
            <Bell className="h-5 w-5 text-yellow-400" />
            Live Alerts
          </h2>
          <div className="flex gap-2">
            {criticalCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-500/20 text-red-400 ring-1 ring-red-500/30">
                {criticalCount} Critical
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-yellow-500/20 text-yellow-400 ring-1 ring-yellow-500/30">
                {warningCount} Warning
              </span>
            )}
          </div>
        </div>
        {/* Filter tabs */}
        <div className="flex gap-1 bg-gray-700/50 rounded-lg p-1">
          {(['all', 'warning', 'critical'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${
                filter === f
                  ? 'bg-gray-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Alert list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <CheckCircle className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No active alerts</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-700/50">
            {filtered.map((alert, idx) => {
              const config = SEVERITY_CONFIG[alert.severity as keyof typeof SEVERITY_CONFIG] ?? SEVERITY_CONFIG.info;
              const Icon = config.icon;
              return (
                <li
                  key={alert.id ?? idx}
                  className={`p-4 ${config.bg} ${alert.acknowledged ? 'opacity-50' : ''} border-l-4 ${config.border}`}
                >
                  <div className="flex items-start gap-3">
                    <Icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${config.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-semibold ${config.color}`}>
                          {alert.alert_type}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 mt-0.5">{alert.message}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">Train: {alert.train_pnr}</span>
                        {!alert.acknowledged && alert.id && onAcknowledge && (
                          <button
                            onClick={() => onAcknowledge(alert.id!)}
                            className="text-xs px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
                          >
                            Acknowledge
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
