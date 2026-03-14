import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { askAdvancedAssistant, type ChatHistoryMessage } from '../api/client';
import type { FleetLocomotive, FleetAlert, MaintenanceForecastItem } from '../types';
import { sparkline } from '../utils/helpers';

/* ── Types ──────────────────────────────────────────── */
interface EngineAssistantPanelProps {
  fleet: FleetLocomotive[];
  alerts?: FleetAlert[];
  maintenanceForecast?: MaintenanceForecastItem[];
}

interface ChartBundle {
  labels: string[];
  temperature: number[];
  vibration: number[];
  brakePressure: number[];
  rpm?: number[];
  fuelConsumption?: number[];
  failureProbability?: number[];
}

interface CompareBundle {
  idA: string;
  idB: string;
  chartA: ChartBundle;
  chartB: ChartBundle;
}

interface AssistantMessage {
  role: 'assistant' | 'user';
  text: string;
  chart?: ChartBundle;
  compare?: CompareBundle;
  table?: { headers: string[]; rows: string[][] };
  timestamp: number;
}

/* ── Helpers ────────────────────────────────────────── */
function sliceTelemetry(loco: FleetLocomotive, depth = 16): ChartBundle {
  const recent = loco.telemetrySeries.slice(-depth);
  return {
    labels: recent.map((p) => new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    temperature: recent.map((p) => p.engine_temperature),
    vibration: recent.map((p) => p.wheel_vibration),
    brakePressure: recent.map((p) => p.brake_pressure),
    rpm: recent.map((p) => p.rpm),
    fuelConsumption: recent.map((p) => p.fuel_consumption),
    failureProbability: recent.map((p) => p.failure_probability * 100),
  };
}

function avg(values: number[]): number {
  return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
}

function minMax(values: number[]): { min: number; max: number } {
  return { min: Math.min(...values), max: Math.max(...values) };
}

function trend(values: number[]): 'rising' | 'falling' | 'stable' {
  if (values.length < 3) return 'stable';
  const first = avg(values.slice(0, Math.ceil(values.length / 3)));
  const last = avg(values.slice(-Math.ceil(values.length / 3)));
  const delta = ((last - first) / Math.max(Math.abs(first), 1)) * 100;
  if (delta > 3) return 'rising';
  if (delta < -3) return 'falling';
  return 'stable';
}

function trendArrow(t: 'rising' | 'falling' | 'stable'): string {
  return t === 'rising' ? '↑' : t === 'falling' ? '↓' : '→';
}

function fmtPct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

function fmtNum(v: number, decimals = 1): string {
  return v.toFixed(decimals);
}

/** Lightweight markdown → HTML for chat bubbles. */
function renderMarkdown(text: string): string {
  // Escape HTML entities
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const lines = text.split('\n');
  const out: string[] = [];
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    let line = esc(lines[i]);

    // Heading
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) { closeList(); out.push(`<h4 class="ecp-md-h">${inline(h3[1])}</h4>`); continue; }
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) { closeList(); out.push(`<h3 class="ecp-md-h">${inline(h2[1])}</h3>`); continue; }
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) { closeList(); out.push(`<h3 class="ecp-md-h">${inline(h1[1])}</h3>`); continue; }

    // Unordered list item (-, *, •)
    const ul = line.match(/^\s*[\-\*•]\s+(.+)$/);
    if (ul) { openList(); out.push(`<li>${inline(ul[1])}</li>`); continue; }

    // Numbered list item
    const ol = line.match(/^\s*\d+\.\s+(.+)$/);
    if (ol) { openList(); out.push(`<li>${inline(ol[1])}</li>`); continue; }

    // Blank line → paragraph break
    if (line.trim() === '') { closeList(); out.push('<div class="ecp-md-gap"></div>'); continue; }

    // Regular text line
    closeList();
    out.push(`<p class="ecp-md-p">${inline(line)}</p>`);
  }
  closeList();
  return out.join('');

  function openList() { if (!inList) { out.push('<ul class="ecp-md-list">'); inList = true; } }
  function closeList() { if (inList) { out.push('</ul>'); inList = false; } }

  function inline(s: string): string {
    return s
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(?:^|\s)\*([^*]+)\*(?:\s|$)/g, ' <em>$1</em> ')
      .replace(/`([^`]+)`/g, '<code class="ecp-md-code">$1</code>');
  }
}

function formatList(locos: FleetLocomotive[], limit = 5): string {
  if (!locos.length) return 'None.';
  const shown = locos.slice(0, limit);
  const out = shown.map((l) => `• ${l.id} — ${fmtPct(l.telemetry.failure_probability)} risk, ${l.telemetry.predicted_component}`).join('\n');
  return locos.length > limit ? `${out}\n… and ${locos.length - limit} more` : out;
}

/* ── Chip suggestions ───────────────────────────────── */
const QUICK_CHIPS = [
  'Fleet summary',
  'Critical engines',
  'Hottest engine',
  'Lowest brake pressure',
  'Top 5 vibration',
  'Maintenance queue',
  'Compare engines',
  'Help',
];

/* ── Component ──────────────────────────────────────── */
export function EngineAssistantPanel({ fleet, alerts = [], maintenanceForecast = [] }: EngineAssistantPanelProps) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      text: 'Engine AI online. I can answer questions about any locomotive, compare engines, analyse fleet health, check maintenance queues, and visualise trends.\n\nTry one of the chips below or type a free-form question.',
      timestamp: Date.now(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<AssistantMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  /* ── Fleet index for fuzzy matching ── */
  const fleetIndex = useMemo(
    () => fleet.map((l) => ({ id: l.id.toLowerCase(), classCode: l.classCode.toLowerCase(), region: l.region.toLowerCase() })),
    [fleet],
  );

  const findLoco = useCallback(
    (text: string): FleetLocomotive | null => {
      const n = text.toLowerCase();
      // exact ID match first
      const byId = fleet.find((l) => n.includes(l.id.toLowerCase()));
      if (byId) return byId;
      // classCode match
      const byClass = fleetIndex.find((e) => n.includes(e.classCode));
      if (byClass) return fleet.find((l) => l.id.toLowerCase() === byClass.id) ?? null;
      return null;
    },
    [fleet, fleetIndex],
  );

  const findTwoLocos = useCallback(
    (text: string): [FleetLocomotive, FleetLocomotive] | null => {
      const n = text.toLowerCase();
      const found: FleetLocomotive[] = [];
      for (const loco of fleet) {
        if (n.includes(loco.id.toLowerCase()) && !found.includes(loco)) found.push(loco);
        if (found.length === 2) break;
      }
      if (found.length === 2) return [found[0], found[1]];
      // fallback: top 2 risk engines
      if (n.includes('compare') && found.length < 2) {
        const sorted = [...fleet].sort((a, b) => b.telemetry.failure_probability - a.telemetry.failure_probability);
        return [sorted[0], sorted[1]];
      }
      return null;
    },
    [fleet],
  );

  /* ── Answer engine ── */
  const generateAnswer = useCallback(
    (question: string): AssistantMessage => {
      const n = question.toLowerCase();
      const loco = findLoco(n);

      // Help
      if (n === 'help' || n === '?' || n.includes('what can you')) {
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Available commands:\n\n• fleet summary — overview of entire fleet\n• critical engines — list engines in critical state\n• hottest engine — highest temperature\n• lowest brake pressure — weakest braking system\n• top N vibration / temperature / rpm / fuel — ranked list\n• maintenance queue — upcoming maintenance items\n• compare <ID1> vs <ID2> — side-by-side comparison\n• alerts — recent alert activity\n• region <name> — engines in a region\n• anomalies — engines with high anomaly index\n• <engine ID> — full diagnostic for a specific engine\n• is <ID> improving? — trend analysis\n• health distribution — fleet health breakdown`,
        };
      }

      // Fleet summary
      if (n.includes('fleet summary') || n.includes('fleet status') || n.includes('fleet overview')) {
        const running = fleet.filter((l) => l.status === 'Running').length;
        const idle = fleet.filter((l) => l.status === 'Idle').length;
        const maint = fleet.filter((l) => l.status === 'Maintenance').length;
        const critical = fleet.filter((l) => l.telemetry.severity === 'critical').length;
        const warning = fleet.filter((l) => l.telemetry.severity === 'warning').length;
        const healthy = fleet.filter((l) => l.telemetry.severity === 'healthy').length;
        const avgHealth = avg(fleet.map((l) => l.healthScore));
        const avgFail = avg(fleet.map((l) => l.telemetry.failure_probability)) * 100;
        const avgTemp = avg(fleet.map((l) => l.telemetry.engine_temperature));
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Fleet Summary (${fleet.length} locomotives)\n\nStatus: ${running} running · ${idle} idle · ${maint} in maintenance\nHealth: ${healthy} healthy · ${warning} warning · ${critical} critical\n\nAvg health score: ${fmtNum(avgHealth)}%\nAvg failure probability: ${fmtNum(avgFail)}%\nAvg engine temperature: ${fmtNum(avgTemp)} °C\nActive alerts: ${alerts.length} (${alerts.filter((a) => a.severity === 'critical' || a.severity === 'emergency').length} critical)\nMaintenance queue: ${maintenanceForecast.length} items`,
          table: {
            headers: ['Metric', 'Value'],
            rows: [
              ['Total Fleet', String(fleet.length)],
              ['Running', String(running)],
              ['Critical', String(critical)],
              ['Avg Health', `${fmtNum(avgHealth)}%`],
              ['Avg Failure Prob', `${fmtNum(avgFail)}%`],
              ['Avg Temp', `${fmtNum(avgTemp)} °C`],
            ],
          },
        };
      }

      // Health distribution
      if (n.includes('health distribution') || n.includes('health breakdown')) {
        const buckets = [
          { label: '90-100%', count: fleet.filter((l) => l.healthScore >= 90).length },
          { label: '70-89%', count: fleet.filter((l) => l.healthScore >= 70 && l.healthScore < 90).length },
          { label: '50-69%', count: fleet.filter((l) => l.healthScore >= 50 && l.healthScore < 70).length },
          { label: '<50%', count: fleet.filter((l) => l.healthScore < 50).length },
        ];
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Health Distribution:\n${buckets.map((b) => `• ${b.label}: ${b.count} engines`).join('\n')}`,
          table: { headers: ['Range', 'Count'], rows: buckets.map((b) => [b.label, String(b.count)]) },
        };
      }

      // Alerts
      if (n.includes('alert') && !n.includes('top')) {
        const loco = findLoco(n);
        const relevantAlerts = loco ? alerts.filter((a) => a.locomotiveId === loco.id) : alerts;
        const recent = [...relevantAlerts].sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
        if (!recent.length) return { role: 'assistant', timestamp: Date.now(), text: loco ? `No alerts found for ${loco.id}.` : 'No active alerts in the system.' };
        const lines = recent.map((a) => `• [${a.severity.toUpperCase()}] ${a.locomotiveId} — ${a.title}: ${a.description}`);
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `${loco ? `Alerts for ${loco.id}` : 'Recent Alerts'} (${recent.length}):\n\n${lines.join('\n')}`,
        };
      }

      // Compare two engines
      if (n.includes('compare') || n.includes(' vs ') || n.includes('versus')) {
        const pair = findTwoLocos(n);
        if (!pair) return { role: 'assistant', timestamp: Date.now(), text: 'Specify two engine IDs to compare, e.g. "compare IR-WAP-7 30412 vs IR-WAG-9 20156". If you just say "compare engines" I\'ll compare the top 2 at-risk units.' };
        const [a, b] = pair;
        const metrics = [
          ['Health Score', `${a.healthScore}%`, `${b.healthScore}%`],
          ['Failure Prob', fmtPct(a.telemetry.failure_probability), fmtPct(b.telemetry.failure_probability)],
          ['Engine Temp', `${fmtNum(a.telemetry.engine_temperature)} °C`, `${fmtNum(b.telemetry.engine_temperature)} °C`],
          ['Vibration', `${fmtNum(a.telemetry.wheel_vibration, 2)} mm/s`, `${fmtNum(b.telemetry.wheel_vibration, 2)} mm/s`],
          ['Brake Press', `${fmtNum(a.telemetry.brake_pressure, 2)} bar`, `${fmtNum(b.telemetry.brake_pressure, 2)} bar`],
          ['RPM', `${fmtNum(a.telemetry.rpm, 0)}`, `${fmtNum(b.telemetry.rpm, 0)}`],
          ['Fuel', `${fmtNum(a.telemetry.fuel_consumption)} L/h`, `${fmtNum(b.telemetry.fuel_consumption)} L/h`],
          ['Risk Component', a.telemetry.predicted_component, b.telemetry.predicted_component],
          ['Severity', a.telemetry.severity, b.telemetry.severity],
        ];
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Comparing ${a.id} vs ${b.id}:\n\n${metrics.map(([label, va, vb]) => `${label}: ${va}  ⟷  ${vb}`).join('\n')}`,
          compare: { idA: a.id, idB: b.id, chartA: sliceTelemetry(a), chartB: sliceTelemetry(b) },
          table: { headers: ['Metric', a.id, b.id], rows: metrics },
        };
      }

      // Maintenance queue
      if (n.includes('maintenance') || n.includes('queue') || n.includes('upcoming repair')) {
        if (!maintenanceForecast.length) return { role: 'assistant', timestamp: Date.now(), text: 'Maintenance queue is empty. All units are within operational limits.' };
        const top = maintenanceForecast.slice(0, 8);
        const lines = top.map((m) => `• ${m.locomotiveId} (${m.classCode}) — ${m.component}, ${fmtPct(m.failureProbability)} risk, window: ${m.failureWindow}`);
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Maintenance Queue (${maintenanceForecast.length} items):\n\n${lines.join('\n')}`,
          table: {
            headers: ['Engine', 'Component', 'Risk', 'Window', 'Action'],
            rows: top.map((m) => [m.locomotiveId, m.component, fmtPct(m.failureProbability), m.failureWindow, m.recommendedAction]),
          },
        };
      }

      // Region query
      if (n.includes('region')) {
        const regionMatch = fleetIndex.find((e) => {
          const regionWords = e.region.split(/\s+/);
          return regionWords.some((w) => w.length > 2 && n.includes(w));
        });
        if (regionMatch) {
          const regionLocos = fleet.filter((l) => l.region.toLowerCase() === regionMatch.region);
          const critical = regionLocos.filter((l) => l.telemetry.severity === 'critical').length;
          return {
            role: 'assistant',
            timestamp: Date.now(),
            text: `Region "${fleet.find((l) => l.region.toLowerCase() === regionMatch.region)?.region}" — ${regionLocos.length} engines:\n${critical} critical · ${regionLocos.length - critical} operational\n\n${formatList(regionLocos.sort((a, b) => b.telemetry.failure_probability - a.telemetry.failure_probability), 8)}`,
          };
        }
        // list all regions
        const regions = [...new Set(fleet.map((l) => l.region))];
        const regionSummary = regions.map((r) => {
          const count = fleet.filter((l) => l.region === r).length;
          const crit = fleet.filter((l) => l.region === r && l.telemetry.severity === 'critical').length;
          return `• ${r}: ${count} engines (${crit} critical)`;
        });
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Fleet Regions:\n\n${regionSummary.join('\n')}\n\nAsk "region <name>" for details.`,
        };
      }

      // Anomalies
      if (n.includes('anomal') || n.includes('unusual') || n.includes('outlier')) {
        const anomalous = [...fleet].sort((a, b) => b.telemetry.anomaly_index - a.telemetry.anomaly_index).slice(0, 5);
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Top Anomalous Engines:\n\n${anomalous.map((l) => `• ${l.id} — anomaly index ${fmtNum(l.telemetry.anomaly_index, 3)}, severity: ${l.telemetry.severity}`).join('\n')}`,
          chart: sliceTelemetry(anomalous[0]),
        };
      }

      // Top N rankings
      const topMatch = n.match(/top\s*(\d+)?\s*(vibration|temperature|temp|rpm|fuel|speed|failure|risk|brake)/);
      if (topMatch) {
        const count = Math.min(parseInt(topMatch[1] || '5', 10), 10);
        const metric = topMatch[2];
        let sorted: FleetLocomotive[];
        let label: string;
        let getValue: (l: FleetLocomotive) => string;

        switch (metric) {
          case 'vibration':
            sorted = [...fleet].sort((a, b) => b.telemetry.wheel_vibration - a.telemetry.wheel_vibration);
            label = 'Wheel Vibration';
            getValue = (l) => `${fmtNum(l.telemetry.wheel_vibration, 2)} mm/s`;
            break;
          case 'temperature': case 'temp':
            sorted = [...fleet].sort((a, b) => b.telemetry.engine_temperature - a.telemetry.engine_temperature);
            label = 'Engine Temperature';
            getValue = (l) => `${fmtNum(l.telemetry.engine_temperature)} °C`;
            break;
          case 'rpm':
            sorted = [...fleet].sort((a, b) => b.telemetry.rpm - a.telemetry.rpm);
            label = 'RPM';
            getValue = (l) => `${fmtNum(l.telemetry.rpm, 0)}`;
            break;
          case 'fuel':
            sorted = [...fleet].sort((a, b) => b.telemetry.fuel_consumption - a.telemetry.fuel_consumption);
            label = 'Fuel Consumption';
            getValue = (l) => `${fmtNum(l.telemetry.fuel_consumption)} L/h`;
            break;
          case 'speed':
            sorted = [...fleet].sort((a, b) => b.speed - a.speed);
            label = 'Speed';
            getValue = (l) => `${fmtNum(l.speed)} km/h`;
            break;
          case 'brake':
            sorted = [...fleet].sort((a, b) => a.telemetry.brake_pressure - b.telemetry.brake_pressure);
            label = 'Lowest Brake Pressure';
            getValue = (l) => `${fmtNum(l.telemetry.brake_pressure, 2)} bar`;
            break;
          default:
            sorted = [...fleet].sort((a, b) => b.telemetry.failure_probability - a.telemetry.failure_probability);
            label = 'Failure Probability';
            getValue = (l) => fmtPct(l.telemetry.failure_probability);
        }

        const top = sorted.slice(0, count);
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Top ${count} by ${label}:\n\n${top.map((l, i) => `${i + 1}. ${l.id} — ${getValue(l)}`).join('\n')}`,
          chart: sliceTelemetry(top[0]),
          table: { headers: ['#', 'Engine', label], rows: top.map((l, i) => [String(i + 1), l.id, getValue(l)]) },
        };
      }

      // Critical engines
      if (n.includes('critical')) {
        const criticals = [...fleet]
          .filter((l) => l.telemetry.severity === 'critical')
          .sort((a, b) => b.telemetry.failure_probability - a.telemetry.failure_probability);
        if (!criticals.length) return { role: 'assistant', timestamp: Date.now(), text: 'No engines currently in critical state.' };
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Critical Engines (${criticals.length}):\n\n${formatList(criticals, 8)}`,
          chart: sliceTelemetry(criticals[0]),
          table: {
            headers: ['Engine', 'Risk', 'Component', 'Action'],
            rows: criticals.slice(0, 8).map((l) => [l.id, fmtPct(l.telemetry.failure_probability), l.telemetry.predicted_component, l.telemetry.recommended_action]),
          },
        };
      }

      // Hottest engine
      if (n.includes('hottest') || n.includes('highest temp')) {
        const hottest = [...fleet].sort((a, b) => b.telemetry.engine_temperature - a.telemetry.engine_temperature)[0];
        if (!hottest) return { role: 'assistant', timestamp: Date.now(), text: 'No telemetry available.' };
        const tempTrend = trend(hottest.telemetrySeries.map((p) => p.engine_temperature));
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Hottest Engine: ${hottest.id}\n\nTemperature: ${fmtNum(hottest.telemetry.engine_temperature)} °C ${trendArrow(tempTrend)} (${tempTrend})\nHealth: ${hottest.healthScore}%\nFailure Prob: ${fmtPct(hottest.telemetry.failure_probability)}\nRisk Component: ${hottest.telemetry.predicted_component}\nRecommended: ${hottest.telemetry.recommended_action}`,
          chart: sliceTelemetry(hottest),
        };
      }

      // Lowest brake pressure
      if (n.includes('brake') && (n.includes('lowest') || n.includes('drop') || n.includes('pressure') || n.includes('weak'))) {
        const lowestBrake = [...fleet].sort((a, b) => a.telemetry.brake_pressure - b.telemetry.brake_pressure)[0];
        if (!lowestBrake) return { role: 'assistant', timestamp: Date.now(), text: 'No telemetry available.' };
        const brakeTrend = trend(lowestBrake.telemetrySeries.map((p) => p.brake_pressure));
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Lowest Brake Pressure: ${lowestBrake.id}\n\nPressure: ${fmtNum(lowestBrake.telemetry.brake_pressure, 2)} bar ${trendArrow(brakeTrend)} (${brakeTrend})\nHealth: ${lowestBrake.healthScore}%\nRegion: ${lowestBrake.region}\nRecommended: ${lowestBrake.telemetry.recommended_action}`,
          chart: sliceTelemetry(lowestBrake),
        };
      }

      // Idle / running / status
      if (n.includes('idle') || n.includes('stopped')) {
        const idle = fleet.filter((l) => l.status === 'Idle');
        return { role: 'assistant', timestamp: Date.now(), text: `${idle.length} engines currently idle:\n\n${idle.slice(0, 8).map((l) => `• ${l.id} — health ${l.healthScore}%`).join('\n')}` };
      }
      if (n.includes('running') && !n.includes('trend')) {
        const running = fleet.filter((l) => l.status === 'Running');
        return { role: 'assistant', timestamp: Date.now(), text: `${running.length} engines currently running.` };
      }

      // Trend analysis ("is <engine> improving?")
      if (n.includes('improving') || n.includes('degrading') || n.includes('trend for') || n.includes('getting better') || n.includes('getting worse')) {
        const loco = findLoco(n);
        if (!loco) return { role: 'assistant', timestamp: Date.now(), text: 'Please specify an engine ID for trend analysis.' };
        const tempT = trend(loco.telemetrySeries.map((p) => p.engine_temperature));
        const vibT = trend(loco.telemetrySeries.map((p) => p.wheel_vibration));
        const brakeT = trend(loco.telemetrySeries.map((p) => p.brake_pressure));
        const failT = trend(loco.telemetrySeries.map((p) => p.failure_probability));
        const overallVerdict = failT === 'falling' ? 'Improving' : failT === 'rising' ? 'Degrading' : 'Stable';
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Trend Analysis for ${loco.id}: ${overallVerdict}\n\nTemperature: ${trendArrow(tempT)} ${tempT}\nVibration: ${trendArrow(vibT)} ${vibT}\nBrake Pressure: ${trendArrow(brakeT)} ${brakeT}\nFailure Probability: ${trendArrow(failT)} ${failT}\n\nOverall verdict: ${overallVerdict}`,
          chart: sliceTelemetry(loco),
        };
      }

      // Fastest engine
      if (n.includes('fastest') || n.includes('highest speed')) {
        const fastest = [...fleet].sort((a, b) => b.speed - a.speed)[0];
        if (!fastest) return { role: 'assistant', timestamp: Date.now(), text: 'No data available.' };
        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `Fastest Engine: ${fastest.id} at ${fmtNum(fastest.speed)} km/h\nClass: ${fastest.classCode}\nRegion: ${fastest.region}\nHealth: ${fastest.healthScore}%`,
          chart: sliceTelemetry(fastest),
        };
      }

      // Single engine deep diagnostic
      if (loco) {
        const series = loco.telemetrySeries;
        const tempSeries = series.map((p) => p.engine_temperature);
        const vibSeries = series.map((p) => p.wheel_vibration);
        const brakeSeries = series.map((p) => p.brake_pressure);
        const failSeries = series.map((p) => p.failure_probability * 100);
        const rpmSeries = series.map((p) => p.rpm);
        const fuelSeries = series.map((p) => p.fuel_consumption);

        const tempT = trend(tempSeries);
        const vibT = trend(vibSeries);
        const brakeT = trend(brakeSeries);
        const tempRange = minMax(tempSeries);
        const vibRange = minMax(vibSeries);
        const brakeRange = minMax(brakeSeries);

        const locoAlerts = alerts.filter((a) => a.locomotiveId === loco.id);

        const componentRiskEntries = Object.entries(loco.componentRisk || {}).sort(([, a], [, b]) => (b as number) - (a as number));
        const componentLines = componentRiskEntries.length
          ? componentRiskEntries.map(([comp, risk]) => `  ${comp}: ${Math.round((risk as number) * 100)}%`).join('\n')
          : '  No component data';

        return {
          role: 'assistant',
          timestamp: Date.now(),
          text: `━━━ ${loco.id} Full Diagnostic ━━━\n\nClass: ${loco.classCode} · Region: ${loco.region} · Status: ${loco.status}\nHealth Score: ${loco.healthScore}% · Severity: ${loco.telemetry.severity.toUpperCase()}\nFailure Prob: ${fmtPct(loco.telemetry.failure_probability)} · Est Failure: ${loco.telemetry.estimated_failure_hours}\n\nCurrent Readings:\n  Temp: ${fmtNum(loco.telemetry.engine_temperature)} °C ${trendArrow(tempT)} (range ${fmtNum(tempRange.min)}-${fmtNum(tempRange.max)})\n  Vibration: ${fmtNum(loco.telemetry.wheel_vibration, 2)} mm/s ${trendArrow(vibT)} (range ${fmtNum(vibRange.min, 2)}-${fmtNum(vibRange.max, 2)})\n  Brake: ${fmtNum(loco.telemetry.brake_pressure, 2)} bar ${trendArrow(brakeT)} (range ${fmtNum(brakeRange.min, 2)}-${fmtNum(brakeRange.max, 2)})\n  RPM: ${fmtNum(avg(rpmSeries), 0)} avg · Fuel: ${fmtNum(avg(fuelSeries))} L/h avg\n\nComponent Risk:\n${componentLines}\n\nPredicted Component: ${loco.telemetry.predicted_component}\nRecommended: ${loco.telemetry.recommended_action}\nActive Alerts: ${locoAlerts.length}${locoAlerts.length ? '\n  ' + locoAlerts.slice(0, 3).map((a) => `[${a.severity}] ${a.title}`).join('\n  ') : ''}`,
          chart: sliceTelemetry(loco),
          table: {
            headers: ['Metric', 'Current', 'Trend', 'Range'],
            rows: [
              ['Temperature', `${fmtNum(loco.telemetry.engine_temperature)} °C`, tempT, `${fmtNum(tempRange.min)}-${fmtNum(tempRange.max)}`],
              ['Vibration', `${fmtNum(loco.telemetry.wheel_vibration, 2)} mm/s`, vibT, `${fmtNum(vibRange.min, 2)}-${fmtNum(vibRange.max, 2)}`],
              ['Brake Press', `${fmtNum(loco.telemetry.brake_pressure, 2)} bar`, brakeT, `${fmtNum(brakeRange.min, 2)}-${fmtNum(brakeRange.max, 2)}`],
              ['Failure Prob', `${fmtNum(avg(failSeries))}%`, trend(failSeries), `${fmtNum(minMax(failSeries).min)}-${fmtNum(minMax(failSeries).max)}`],
            ],
          },
        };
      }

      // Fallback
      return {
        role: 'assistant',
        timestamp: Date.now(),
        text: `I couldn't parse that query. Try:\n• An engine ID like "${fleet[0]?.id ?? 'IR-WAP-7 30412'}"\n• "fleet summary" · "critical engines" · "compare engines"\n• "top 5 vibration" · "maintenance queue" · "help"`,
      };
    },
    [fleet, alerts, maintenanceForecast, findLoco, findTwoLocos, fleetIndex],
  );

  /* ── Submit handler with typing animation ── */
  const onSubmit = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isTyping) return;

      const userMessage: AssistantMessage = { role: 'user', text: trimmed, timestamp: Date.now() };
      setMessages((prev) => [...prev, userMessage]);
      setIsTyping(true);
      setQuery('');

      // Build chat history from previous messages for context
      const chatHistory: ChatHistoryMessage[] = [...messagesRef.current, userMessage]
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.text }));

      // Simulate slight thinking delay for smoother UX
      setTimeout(async () => {
        try {
          let answer: AssistantMessage;

          if (advancedMode) {
            const external = await askAdvancedAssistant(trimmed, chatHistory.slice(0, -1));
            answer = {
              role: 'assistant',
              timestamp: Date.now(),
              text: external.answer,
            };
          } else {
            const localAnswer = generateAnswer(trimmed);
            const isFallback = localAnswer.text.startsWith("I couldn't parse that query");

            if (isFallback) {
              try {
                const external = await askAdvancedAssistant(trimmed, chatHistory.slice(0, -1));
                answer = {
                  role: 'assistant',
                  timestamp: Date.now(),
                  text: external.answer,
                };
              } catch {
                answer = localAnswer;
              }
            } else {
              answer = localAnswer;
            }
          }

          setMessages((prev) => [...prev, answer]);
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'Unexpected error';
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              timestamp: Date.now(),
              text: `Advanced AI request failed: ${detail}`,
            },
          ]);
        } finally {
          setIsTyping(false);
        }
      }, 400 + Math.random() * 300);
    },
    [advancedMode, generateAnswer, isTyping],
  );

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(query);
  };

  const handleChip = (chip: string) => {
    onSubmit(chip);
    inputRef.current?.focus();
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        text: 'Chat cleared. How can I help?',
        timestamp: Date.now(),
      },
    ]);
  };

  /* ── Visuals from most recent assistant reply only ── */
  const latestAssistantMessage = useMemo(
    () => [...messages].reverse().find((m) => m.role === 'assistant'),
    [messages],
  );
  const latestChart = latestAssistantMessage?.chart;
  const latestCompare = latestAssistantMessage?.compare;
  const latestTable = latestAssistantMessage?.table;

  /* ── Render ── */
  return (
    <div className="ecp">
      {/* Header */}
      <div className="ecp-header">
        <div className="ecp-header-left">
          <div className="ecp-status-dot" />
          <div>
            <h4 className="ecp-title">Engine AI Assistant</h4>
            <span className="ecp-subtitle">Fleet telemetry · ML predictions · Trend analysis</span>
          </div>
        </div>
        <div className="ecp-header-actions">
          <button
            type="button"
            className={`ecp-advanced-toggle${advancedMode ? ' active' : ''}`}
            onClick={() => setAdvancedMode((prev) => !prev)}
            title={advancedMode ? 'Advanced AI enabled' : 'Enable advanced AI for out-of-context questions'}
            aria-label="Toggle advanced AI"
            aria-pressed={advancedMode}
          >
            <Sparkles size={12} />
          </button>
          <span className="ecp-msg-count">{messages.length} msgs</span>
          <button className="ecp-clear-btn" onClick={clearChat} title="Clear chat">✕</button>
        </div>
      </div>

      {/* Messages */}
      <div className="ecp-messages" ref={scrollRef}>
        {messages.map((msg, i) => (
          <div key={i} className={`ecp-msg ${msg.role}`}>
            <div className="ecp-msg-avatar">{msg.role === 'assistant' ? '⚡' : '▶'}</div>
            <div className="ecp-msg-body">
              <div className="ecp-msg-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.text) }} />
              <span className="ecp-msg-time">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="ecp-msg assistant">
            <div className="ecp-msg-avatar">⚡</div>
            <div className="ecp-msg-body">
              <div className="ecp-typing">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Data visualisation area */}
      <div className="ecp-viz">
        {/* Compare mode */}
        {latestCompare && (
          <div className="ecp-compare">
            {[{ id: latestCompare.idA, chart: latestCompare.chartA }, { id: latestCompare.idB, chart: latestCompare.chartB }].map((side) => (
              <div key={side.id} className="ecp-compare-side">
                <span className="ecp-compare-label">{side.id}</span>
                <div className="ecp-sparkrow">
                  <div className="ecp-spark">
                    <span>Temp</span>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={sparkline(side.chart.temperature)} className="stroke-temp" /></svg>
                    <span className="ecp-spark-val">{fmtNum(side.chart.temperature[side.chart.temperature.length - 1])} °C</span>
                  </div>
                  <div className="ecp-spark">
                    <span>Vibration</span>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={sparkline(side.chart.vibration)} className="stroke-vib" /></svg>
                    <span className="ecp-spark-val">{fmtNum(side.chart.vibration[side.chart.vibration.length - 1], 2)} mm/s</span>
                  </div>
                  <div className="ecp-spark">
                    <span>Brake</span>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={sparkline(side.chart.brakePressure)} className="stroke-brake" /></svg>
                    <span className="ecp-spark-val">{fmtNum(side.chart.brakePressure[side.chart.brakePressure.length - 1], 2)} bar</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Single engine charts */}
        {!latestCompare && latestChart && (
          <div className="ecp-charts">
            {[
              { label: 'Engine Temp', data: latestChart.temperature, cls: 'stroke-temp', unit: '°C' },
              { label: 'Vibration', data: latestChart.vibration, cls: 'stroke-vib', unit: 'mm/s' },
              { label: 'Brake Press', data: latestChart.brakePressure, cls: 'stroke-brake', unit: 'bar' },
              ...(latestChart.failureProbability ? [{ label: 'Fail Prob', data: latestChart.failureProbability, cls: 'stroke-fail', unit: '%' }] : []),
            ].map((c) => (
              <div key={c.label} className="ecp-chart-card">
                <span className="ecp-chart-label">{c.label}</span>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polyline points={sparkline(c.data)} className={c.cls} />
                </svg>
                <span className="ecp-chart-value">{fmtNum(c.data[c.data.length - 1], c.unit === 'mm/s' || c.unit === 'bar' ? 2 : 1)} {c.unit}</span>
              </div>
            ))}
          </div>
        )}

        {/* Data table */}
        {latestTable && (
          <div className="ecp-table-wrap">
            <table className="ecp-table">
              <thead><tr>{latestTable.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {latestTable.rows.slice(0, 6).map((row, ri) => (
                  <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick chips */}
      <div className="ecp-chips">
        {QUICK_CHIPS.map((chip) => (
          <button key={chip} className="ecp-chip" onClick={() => handleChip(chip)} disabled={isTyping}>{chip}</button>
        ))}
      </div>

      {/* Input */}
      <form className="ecp-form" onSubmit={handleFormSubmit}>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about any engine, fleet summary, compare, trends…"
          disabled={isTyping}
        />
        <button type="submit" disabled={isTyping || !query.trim()}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14.5 1.5L7 9M14.5 1.5L10 14.5L7 9M14.5 1.5L1.5 6L7 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </form>
    </div>
  );
}
