import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Locomotive, HealthReading } from '../types';
import { HealthStatus } from '../types';
import { HEALTH_THRESHOLDS } from '../constants';
import { ArrowLeft, Play, StopCircle, Thermometer, Shield, Waves, Gauge, Download } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { format } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const getHealthStatus = (temp: number, vib: number, pres: number): HealthStatus => {
  if (temp > HEALTH_THRESHOLDS.temperature.critical || vib > HEALTH_THRESHOLDS.vibration.critical || pres < HEALTH_THRESHOLDS.brake_pressure.critical) return HealthStatus.Critical;
  if (temp > HEALTH_THRESHOLDS.temperature.warning || vib > HEALTH_THRESHOLDS.vibration.warning || pres < HEALTH_THRESHOLDS.brake_pressure.warning) return HealthStatus.Warning;
  return HealthStatus.Good;
};

const statusConfig = {
    [HealthStatus.Good]: { text: 'Good', color: 'text-green-400', bg: 'bg-green-400/10', iconColor: 'bg-green-500' },
    [HealthStatus.Warning]: { text: 'Warning', color: 'text-yellow-400', bg: 'bg-yellow-400/10', iconColor: 'bg-yellow-500' },
    [HealthStatus.Critical]: { text: 'Critical', color: 'text-red-400', bg: 'bg-red-400/10', iconColor: 'bg-red-500' },
};

interface TrainHealthDashboardProps {
  locomotive: Locomotive;
  onBack: () => void;
}

export const TrainHealthDashboard: React.FC<TrainHealthDashboardProps> = ({ locomotive, onBack }) => {
  const [healthData, setHealthData] = useState<HealthReading[]>(locomotive.healthHistory);
  const [isSimulating, setIsSimulating] = useState(false);

  const generateNewReading = useCallback((lastReading: HealthReading): HealthReading => {
    let { temperature, vibration, brake_pressure } = lastReading;
    temperature += (Math.random() - 0.48) * 2;
    vibration += (Math.random() - 0.48) * 0.5;
    brake_pressure += (Math.random() - 0.5) * 0.2;
    temperature = Math.max(60, Math.min(100, temperature));
    vibration = Math.max(2, Math.min(9, vibration));
    brake_pressure = Math.max(2.5, Math.min(6, brake_pressure));
    const newReading: HealthReading = {
      timestamp: Date.now(),
      temperature: parseFloat(temperature.toFixed(1)),
      vibration: parseFloat(vibration.toFixed(1)),
      brake_pressure: parseFloat(brake_pressure.toFixed(1)),
      status: getHealthStatus(temperature, vibration, brake_pressure),
    };
    return newReading;
  }, []);

  useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(() => {
      setHealthData(prevData => {
        const lastReading = prevData[prevData.length - 1];
        const newReading = generateNewReading(lastReading);
        return [...prevData.slice(-99), newReading];
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [isSimulating, generateNewReading]);

  const latestReading = healthData[healthData.length - 1];
  const overallStatus = useMemo(() => {
    const criticalCount = healthData.slice(-10).filter(r => r.status === HealthStatus.Critical).length;
    const warningCount = healthData.slice(-10).filter(r => r.status === HealthStatus.Warning).length;
    if (criticalCount > 0) return HealthStatus.Critical;
    if (warningCount > 2) return HealthStatus.Warning;
    return HealthStatus.Good;
  }, [healthData]);
  
  const chartOptions = {
    responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
    scales: {
        y: { beginAtZero: false, grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#9ca3af' } },
        x: { grid: { display: false }, ticks: { color: '#9ca3af', maxRotation: 0, minRotation: 0, autoSkip: true, maxTicksLimit: 7 } }
    },
    interaction: { intersect: false, mode: 'index' as const },
  };

  const chartData = useMemo(() => {
    const labels = healthData.map(r => format(new Date(r.timestamp), 'HH:mm:ss'));
    return {
      temperature: { labels, datasets: [{ data: healthData.map(r => r.temperature), borderColor: '#f87171', backgroundColor: 'rgba(248, 113, 113, 0.2)', fill: true, tension: 0.3 }] },
      vibration: { labels, datasets: [{ data: healthData.map(r => r.vibration), borderColor: '#60a5fa', backgroundColor: 'rgba(96, 165, 250, 0.2)', fill: true, tension: 0.3 }] },
      brake_pressure: { labels, datasets: [{ data: healthData.map(r => r.brake_pressure), borderColor: '#4ade80', backgroundColor: 'rgba(74, 222, 128, 0.2)', fill: true, tension: 0.3 }] },
    };
  }, [healthData]);

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-gray-900 overflow-y-auto">
      <header className="flex items-center p-4 border-b border-gray-700 bg-gray-800/50 sticky top-0 z-10">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-700"><ArrowLeft className="h-6 w-6" /></button>
        <div className="ml-4">
            <h1 className="text-xl font-bold text-blue-300 tracking-wider">Health Dashboard</h1>
            <p className="text-sm text-gray-400">{locomotive.id}</p>
        </div>
        <div className="ml-auto flex items-center gap-4">
            <button onClick={() => setIsSimulating(s => !s)} className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors ${isSimulating ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}>
                {isSimulating ? <StopCircle className="h-5 w-5"/> : <Play className="h-5 w-5" />}
                <span>{isSimulating ? 'Stop' : 'Start'} Simulation</span>
            </button>
             <button className="p-2 rounded-lg font-semibold flex items-center gap-2 transition-colors bg-gray-600 hover:bg-gray-700" title="Export Report (Not Implemented)">
                <Download className="h-5 w-5"/>
            </button>
        </div>
      </header>

      <main className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Status Cards */}
        <div className={`lg:col-span-1 p-6 rounded-lg flex flex-col justify-center items-center ${statusConfig[overallStatus].bg}`}>
            <Shield className="h-16 w-16" />
            <span className={`mt-4 text-3xl font-bold ${statusConfig[overallStatus].color}`}>{statusConfig[overallStatus].text}</span>
            <span className="text-sm text-gray-400 mt-1">Overall System Status</span>
        </div>
        <div className="lg:col-span-1 p-6 rounded-lg bg-gray-800 flex flex-col">
            <div className="flex items-start justify-between"><h3 className="text-gray-400">Temperature</h3><Thermometer className="h-8 w-8 text-red-400" /></div>
            <p className="text-4xl font-bold mt-auto">{latestReading.temperature.toFixed(1)}<span className="text-2xl text-gray-400">°C</span></p>
            <p className={`text-sm font-semibold ${statusConfig[latestReading.status].color}`}>{statusConfig[latestReading.status].text}</p>
        </div>
        <div className="lg:col-span-1 p-6 rounded-lg bg-gray-800 flex flex-col">
            <div className="flex items-start justify-between"><h3 className="text-gray-400">Vibration</h3><Waves className="h-8 w-8 text-blue-400" /></div>
            <p className="text-4xl font-bold mt-auto">{latestReading.vibration.toFixed(1)}<span className="text-2xl text-gray-400">mm/s</span></p>
            <p className={`text-sm font-semibold ${statusConfig[latestReading.status].color}`}>{statusConfig[latestReading.status].text}</p>
        </div>
        <div className="lg:col-span-1 p-6 rounded-lg bg-gray-800 flex flex-col">
            <div className="flex items-start justify-between"><h3 className="text-gray-400">Brake Pressure</h3><Gauge className="h-8 w-8 text-green-400" /></div>
            <p className="text-4xl font-bold mt-auto">{latestReading.brake_pressure.toFixed(1)}<span className="text-2xl text-gray-400">bar</span></p>
            <p className={`text-sm font-semibold ${statusConfig[latestReading.status].color}`}>{statusConfig[latestReading.status].text}</p>
        </div>

        {/* Charts */}
        <div className="lg:col-span-4 bg-gray-800 p-4 rounded-lg"><h3 className="font-bold mb-2">Temperature Trend</h3><div className="h-64"><Line options={chartOptions as any} data={chartData.temperature} /></div></div>
        <div className="lg:col-span-2 bg-gray-800 p-4 rounded-lg"><h3 className="font-bold mb-2">Vibration Analysis</h3><div className="h-64"><Line options={chartOptions as any} data={chartData.vibration} /></div></div>
        <div className="lg:col-span-2 bg-gray-800 p-4 rounded-lg"><h3 className="font-bold mb-2">Pressure Monitoring</h3><div className="h-64"><Line options={chartOptions as any} data={chartData.brake_pressure} /></div></div>

        {/* Data Table */}
        <div className="lg:col-span-4 bg-gray-800 p-4 rounded-lg">
             <h3 className="font-bold mb-4">Historical Data Log</h3>
             <div className="overflow-x-auto max-h-96">
                <table className="w-full text-sm text-left text-gray-400">
                    <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 sticky top-0">
                        <tr>
                            <th scope="col" className="px-6 py-3">Timestamp</th>
                            <th scope="col" className="px-6 py-3">Temp (°C)</th>
                            <th scope="col" className="px-6 py-3">Vibration (mm/s)</th>
                            <th scope="col" className="px-6 py-3">Pressure (bar)</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {healthData.slice().reverse().map(r => (
                            <tr key={r.timestamp} className="border-b border-gray-700 hover:bg-gray-700/30">
                                <td className="px-6 py-4 font-medium text-gray-200">{format(new Date(r.timestamp), 'yyyy-MM-dd HH:mm:ss')}</td>
                                <td className="px-6 py-4">{r.temperature}</td>
                                <td className="px-6 py-4">{r.vibration}</td>
                                <td className="px-6 py-4">{r.brake_pressure}</td>
                                <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusConfig[r.status].bg} ${statusConfig[r.status].color}`}>{r.status}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
             </div>
        </div>
      </main>
    </div>
  );
};

