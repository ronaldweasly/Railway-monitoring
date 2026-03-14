import React from 'react';
import type { Locomotive } from '../types';
import { Gauge, MapPin, TrainTrack } from 'lucide-react';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'Running': return 'text-green-400';
        case 'Idle': return 'text-yellow-400';
        case 'Maintenance': return 'text-red-400';
        default: return 'text-gray-400';
    }
};

interface LocoDetailsProps {
    locomotive: Locomotive;
    onViewHealth: () => void;
}

export const LocoDetails: React.FC<LocoDetailsProps> = ({ locomotive, onViewHealth }) => {
    return (
        <div className="p-4 border-t border-gray-700 bg-gray-800/50">
            <h2 className="text-xl font-bold text-gray-200 mb-2">{locomotive.id}</h2>
            <div className="space-y-2 text-sm">
                <div className="flex items-center">
                    <p className={`font-semibold text-lg ${getStatusColor(locomotive.status)}`}>{locomotive.status}</p>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                    <Gauge className="h-4 w-4 text-cyan-400" />
                    <span className="font-bold text-cyan-300 text-lg">{locomotive.speed} km/h</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span>Location: {locomotive.location.lat.toFixed(4)}, {locomotive.location.lng.toFixed(4)}</span>
                </div>
            </div>
             <button
                onClick={onViewHealth}
                className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
                <TrainTrack className="h-5 w-5" />
                <span>View Health Dashboard</span>
            </button>
        </div>
    );
};

