import type { Locomotive, HealthReading } from './types';
import { LocoStatus, HealthStatus } from './types';
import { routes } from './routes';

export const HEALTH_THRESHOLDS = {
  temperature: { warning: 85, critical: 95 },
  vibration: { warning: 6.0, critical: 8.0 },
  brake_pressure: { warning: 4.0, critical: 3.0 }, // Note: lower is worse
};

const getHealthStatus = (temp: number, vib: number, pres: number): HealthStatus => {
  if (temp > HEALTH_THRESHOLDS.temperature.critical || vib > HEALTH_THRESHOLDS.vibration.critical || pres < HEALTH_THRESHOLDS.brake_pressure.critical) {
    return HealthStatus.Critical;
  }
  if (temp > HEALTH_THRESHOLDS.temperature.warning || vib > HEALTH_THRESHOLDS.vibration.warning || pres < HEALTH_THRESHOLDS.brake_pressure.warning) {
    return HealthStatus.Warning;
  }
  return HealthStatus.Good;
};


const generateInitialHealthHistory = (count: number): HealthReading[] => {
  const history: HealthReading[] = [];
  let temp = 75 + Math.random() * 5;
  let vib = 4 + Math.random();
  let pres = 5.5 - Math.random() * 0.5;
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const timestamp = now - (count - i) * 300000; // 5 minute intervals
    temp += (Math.random() - 0.48) * 2;
    vib += (Math.random() - 0.48) * 0.5;
    pres += (Math.random() - 0.5) * 0.2;

    temp = Math.max(60, Math.min(100, temp));
    vib = Math.max(2, Math.min(9, vib));
    pres = Math.max(2.5, Math.min(6, pres));

    const reading: HealthReading = {
      timestamp,
      temperature: parseFloat(temp.toFixed(1)),
      vibration: parseFloat(vib.toFixed(1)),
      brake_pressure: parseFloat(pres.toFixed(1)),
      status: getHealthStatus(temp, vib, pres),
    };
    history.push(reading);
  }
  return history;
};


export const initialLocomotives: Locomotive[] = [
  // Golden Quadrilateral
  { id: 'WAP-7 30218', status: LocoStatus.Running, speed: 92, location: routes.DELHI_MUMBAI[0], history: [], route: routes.DELHI_MUMBAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAP-4 22567', status: LocoStatus.Running, speed: 85, location: routes.MUMBAI_CHENNAI[0], history: [], route: routes.MUMBAI_CHENNAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAP-7 30335', status: LocoStatus.Running, speed: 105, location: routes.KOLKATA_DELHI[0], history: [], route: routes.KOLKATA_DELHI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAP-7 30447', status: LocoStatus.Running, speed: 98, location: routes.CHENNAI_KOLKATA[0], history: [], route: routes.CHENNAI_KOLKATA, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  // Golden Quadrilateral Diagonals
  { id: 'WAP-7 30412', status: LocoStatus.Running, speed: 88, location: routes.CHENNAI_HYDERABAD[0], history: [], route: routes.CHENNAI_HYDERABAD, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAP-5 30028', status: LocoStatus.Running, speed: 110, location: routes.DELHI_CHENNAI[0], history: [], route: routes.DELHI_CHENNAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  // Major Connecting Routes
  { id: 'WAP-7 30556', status: LocoStatus.Running, speed: 102, location: routes.BANGALORE_MUMBAI[0], history: [], route: routes.BANGALORE_MUMBAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAG-9 31156', status: LocoStatus.Running, speed: 62, location: routes.HYDERABAD_BANGALORE[0], history: [], route: routes.HYDERABAD_BANGALORE, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAG-9HC 31502', status: LocoStatus.Running, speed: 58, location: routes.PUNE_AHMEDABAD[0], history: [], route: routes.PUNE_AHMEDABAD, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WDG-6G 49501', status: LocoStatus.Running, speed: 68, location: routes.AHMEDABAD_DELHI[0], history: [], route: routes.AHMEDABAD_DELHI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  // NE & Cross-Country
  { id: 'WDP-4D 40178', status: LocoStatus.Running, speed: 72, location: routes.DELHI_GUWAHATI[0], history: [], route: routes.DELHI_GUWAHATI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAG-12B 60027', status: LocoStatus.Running, speed: 75, location: routes.MUMBAI_HOWRAH[0], history: [], route: routes.MUMBAI_HOWRAH, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  // Southern Routes
  { id: 'WAP-4 22834', status: LocoStatus.Running, speed: 84, location: routes.TRIVANDRUM_CHENNAI[0], history: [], route: routes.TRIVANDRUM_CHENNAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WDG-4G 49108', status: LocoStatus.Running, speed: 48, location: routes.BANGALORE_HOWRAH[0], history: [], route: routes.BANGALORE_HOWRAH, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  // Western Routes
  { id: 'WDP-4D 40312', status: LocoStatus.Running, speed: 78, location: routes.JAIPUR_JAISALMER[0], history: [], route: routes.JAIPUR_JAISALMER, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
  { id: 'WAG-9 31089', status: LocoStatus.Idle, speed: 0, location: routes.LUCKNOW_MUMBAI[0], history: [], route: routes.LUCKNOW_MUMBAI, routeIndex: 0, direction: 'forward', healthHistory: generateInitialHealthHistory(50) },
];

