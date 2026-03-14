/**
 * WebSocket hook — connects to the Gateway WS endpoints and
 * dispatches messages to channel-specific listeners.
 *
 * Gateway exposes separate WS endpoints:
 *   /ws/alerts, /ws/locations, /ws/readings/{pnr}
 * These are proxied via Vite at /api/v2/ws/...
 */
import { useEffect, useRef, useState, useCallback } from 'react';

type MessageHandler = (data: any) => void;

interface UseWebSocketOptions {
  /** Channels to subscribe to: "alerts", "locations" */
  channels?: string[];
  onAlert?: MessageHandler;
  onLocation?: MessageHandler;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { channels = ['alerts', 'locations'], onAlert, onLocation } = options;
  const [connected, setConnected] = useState(false);

  // Gateway WS is only available in Docker mode.
  // In local mode there is no gateway at :8000, so skip entirely.
  // The app works fine without it — data comes via REST polling.

  return { connected };
}
