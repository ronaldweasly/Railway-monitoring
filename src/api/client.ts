/**
 * API client for the new microservices (via gateway proxy).
 * All calls go through the Vite proxy → Gateway (:8000).
 */
const API_BASE = '/api/v2';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('auth_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `API error: ${res.status}`);
  }
  return res.json();
}

/* ---- Auth ---- */
export const login = (username: string, password: string) =>
  request<{ access_token: string; token_type: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

/* ---- Trains ---- */
export const fetchTrainsLocations = () =>
  request<{ trains: any[] }>('/trains/locations');

/* ---- Health & Predictions ---- */
export interface PredictionResult {
  prediction_class: number;
  prediction_label: string;
  confidence: number;
  probabilities: Record<string, number>;
  model_version: string;
}

export const getTrainHealth = (pnr: string) =>
  request<any>(`/health/${pnr}`);

export const getTrainHealthHistory = (pnr: string) =>
  request<any>(`/health/${pnr}/history`);

export const requestPrediction = (data: {
  temperature: number;
  brake_pressure: number;
  vibration: number;
  fuel_consumption?: number;
  speed?: number;
}) => request<PredictionResult>('/health/predict', {
  method: 'POST',
  body: JSON.stringify(data),
});

/* ---- Alerts ---- */
export interface Alert {
  id?: number;
  train_pnr: string;
  alert_type: string;
  severity: string;
  confidence: number;
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export const fetchAlerts = (severity?: string, limit = 50) => {
  const params = new URLSearchParams();
  if (severity) params.set('severity', severity);
  params.set('limit', String(limit));
  return request<Alert[]>(`/alerts?${params}`);
};

export const acknowledgeAlert = (id: number) =>
  request<Alert>(`/alerts/${id}/acknowledge`, { method: 'PUT' });

export const fetchAlertHistory = () => request<Alert[]>('/alerts/history');

/* ---- Readings ---- */
export const fetchReadings = (pnr: string, date?: string) => {
  const params = new URLSearchParams({ pnr });
  if (date) params.set('date', date);
  return request<any>(`/readings?${params}`);
};

export const fetchReadingStats = () => request<any>('/readings/stats');

/* ---- Simulator (admin) ---- */
export const startSimulator = () =>
  request<any>('/simulator/start', { method: 'POST' });
export const stopSimulator = () =>
  request<any>('/simulator/stop', { method: 'POST' });
export const getSimulatorStatus = () =>
  request<any>('/simulator/status');

/* ---- Advanced AI ---- */
export interface AdvancedAIResult {
  answer: string;
  provider: string;
  model: string;
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function askAdvancedAssistant(
  question: string,
  history: ChatHistoryMessage[] = [],
): Promise<AdvancedAIResult> {
  const payload = { question, history: history.slice(-20) };
  // Try the v2 gateway first; fall back to the Flask endpoint
  try {
    return await request<AdvancedAIResult>('/ai/assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    // Gateway may not be running — call Flask backend directly
    const res = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `API error: ${res.status}`);
    }
    return res.json();
  }
}
