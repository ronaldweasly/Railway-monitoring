import React from 'react';
import type { Locomotive } from '../types';
import { TrainTrack } from 'lucide-react';

const getStatusIndicatorClasses = (status: string) => {
    switch (status) {
        case 'Running': return 'bg-green-500';
        case 'Idle': return 'bg-yellow-500';
        case 'Maintenance': return 'bg-red-500';
        default: return 'bg-gray-500';
    }
};

interface LocoListProps {
    locomotives: Locomotive[];
    selectedLocoId: string | null;
    onSelectLoco: (id: string) => void;
    onViewHealth: (id: string) => void;
}

export const LocoList: React.FC<LocoListProps> = ({ locomotives, selectedLocoId, onSelectLoco, onViewHealth }) => {
    return (
        <ul className="divide-y divide-gray-700">
            {locomotives.map(loco => (
                <li
                    key={loco.id}
                    onClick={() => onSelectLoco(loco.id)}
                    className={`p-4 cursor-pointer transition-colors duration-200 ease-in-out flex items-start gap-4 ${selectedLocoId === loco.id ? 'bg-blue-900/50' : 'hover:bg-gray-700/50'}`}
                >
                    <div className="flex-shrink-0">
                        <span className={`h-3 w-3 rounded-full block mt-1.5 ${getStatusIndicatorClasses(loco.status)}`}></span>
                    </div>
                    <div className="flex-grow">
                        <div className="flex justify-between items-center">
                            <h3 className="font-bold text-lg text-gray-200">{loco.id}</h3>
                            <span className="text-sm font-medium text-gray-300">{loco.speed} km/h</span>
                        </div>
                        <p className="text-sm text-gray-400">{loco.status}</p>
                    </div>
                     <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onViewHealth(loco.id);
                        }}
                        className="p-2 rounded-md hover:bg-gray-600 transition-colors text-gray-400 hover:text-white"
                        title="View Health Dashboard"
                    >
                        <TrainTrack className="h-5 w-5" />
                    </button>
                </li>
            ))}
        </ul>
    );
};

