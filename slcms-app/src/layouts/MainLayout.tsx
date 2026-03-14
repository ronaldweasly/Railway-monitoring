import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bot,
  Brain,
  Gauge,
  GitBranch,
  HeartPulse,
  LogOut,
  MapPinned,
  Moon,
  Radar,
  Settings,
  ShieldAlert,
  Siren,
  Sun,
  Table,
  TrainFront,
  TriangleAlert,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { useAuth } from '../context/AuthContext';
import { pad } from '../utils/helpers';

const NAV_GROUPS = [
  {
    title: 'Monitoring',
    items: [
      { label: 'Dashboard', icon: Gauge, path: '/' },
      { label: 'Fleet Monitor', icon: TrainFront, path: '/fleet' },
      { label: 'Telemetry', icon: Radar, path: '/telemetry' },
    ],
  },
  {
    title: 'Diagnostics',
    items: [
      { label: 'Predictive Maintenance', icon: Wrench, path: '/maintenance' },
      { label: 'Fault Diagnostics', icon: TriangleAlert, path: '/faults' },
      { label: 'Alert Center', icon: Siren, path: '/alerts' },
      { label: 'Duplicate Sensors', icon: Table, path: '/sensors' },
    ],
  },
  {
    title: 'Infrastructure',
    items: [
      { label: 'Network Map', icon: MapPinned, path: '/map' },
      { label: 'Analytics', icon: Activity, path: '/analytics' },
      { label: 'ML Model Monitor', icon: Brain, path: '/ml-pipeline' },
      { label: 'DevOps Pipeline', icon: GitBranch, path: '/devops' },
    ],
  },
  {
    title: 'Settings',
    items: [{ label: 'System Settings', icon: Settings, path: '/settings' }],
  },
] as const;

export function MainLayout() {
  const { fleet, alerts, fetchError, isLoading, lastUpdated } = useFleet();
  const { userName, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [clock, setClock] = useState(new Date());
  const sessionStartedAt = useRef<number>(Date.now());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('slcms-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('slcms-theme', theme);
  }, [theme]);

  const fleetHealth = fleet.length
    ? Math.round((fleet.reduce((s, l) => s + l.healthScore, 0) / fleet.length) * 10) / 10
    : 0;
  const activeLocomotives = fleet.filter((l) => l.status === 'Running').length;
  const criticalFailures = fleet.filter((l) => l.telemetry.severity === 'critical').length;
  const sessionElapsedMs = Math.max(0, clock.getTime() - sessionStartedAt.current);
  const uptimeHours = Math.floor(sessionElapsedMs / 3600000);
  const uptimeMins = Math.floor((sessionElapsedMs % 3600000) / 60000);
  const sessionStartedLabel = new Date(sessionStartedAt.current).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const localClockLabel = clock.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const beaconClass = criticalFailures > 0 ? 'status-critical' : alerts.length > 8 ? 'status-warning' : 'status-healthy';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="industrial-shell">
      {/* ── SIDEBAR ── */}
      <aside className="industrial-sidebar">
        <div className="sidebar-brand">
          <div className="brand-badge">
            <img src="/indian-railways-logo.png" alt="Indian Railways logo" className="brand-logo" />
          </div>
          <div>
            <p className="brand-kicker">SMART LOCOMOTIVE</p>
            <h1 className="brand-title">Condition Monitoring</h1>
          </div>
        </div>

        <div className="sidebar-divider" />

        <nav className="industrial-nav">
          {NAV_GROUPS.map((group) => (
            <section key={group.title} className="nav-group">
              <p className="nav-group-title">{group.title}</p>
              <div className="nav-group-items">
                {group.items.map(({ label, icon: Icon, path }) => (
                  <NavLink
                    key={path}
                    to={path}
                    end={path === '/'}
                    className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-divider" />
          <div className="sidebar-user">
            <div className="user-avatar">OC</div>
            <div>
              <p className="user-name">{userName}</p>
              <p className="user-role">Admin Console</p>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="industrial-main">
        <header className="ops-topbar">
          <div className="top-layer-primary">
            <div className="top-left">
              <h2>Operations Control Center</h2>
              <p className="top-meta mono">
                Session Start: <strong>{sessionStartedLabel}</strong>
                <span className="top-meta-sep">|</span>
                Operator: <strong>{userName}</strong>
                <span className="top-meta-sep">|</span>
                Clock: <strong>{localClockLabel}</strong>
              </p>
            </div>
            <div className="top-right">
              <div className={`system-beacon ${beaconClass}`}>
                <HeartPulse size={14} />
                <span>
                  {beaconClass === 'status-healthy'
                    ? 'All systems nominal'
                    : beaconClass === 'status-warning'
                      ? 'Warnings detected'
                      : 'Critical failures'}
                </span>
              </div>
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                title={`Switch to ${theme === 'dark' ? 'day' : 'night'} mode`}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? 'Day' : 'Night'}</span>
              </button>
              <button type="button" className="icon-btn notification-btn">
                <Bell size={16} />
                {alerts.length > 0 && <span className="notification-badge">{alerts.length}</span>}
              </button>
              <button type="button" className="icon-btn"><UserCircle2 size={16} /></button>
            </div>
          </div>

          <div className="top-layer-secondary">
            <div className="summary-metric">
              <span className="summary-label">System Uptime</span>
              <strong>{uptimeHours}h {pad(uptimeMins)}m</strong>
            </div>
            <div className="summary-metric">
              <span className="summary-label">Fleet Online</span>
              <strong>{fleet.length}</strong>
            </div>
            <div className="summary-metric">
              <span className="summary-label">Fleet Health</span>
              <strong>{fleetHealth}%</strong>
            </div>
            <div className="summary-metric">
              <span className="summary-label">Active Alerts</span>
              <strong>{alerts.length}</strong>
            </div>
            <div className="summary-metric">
              <span className="summary-label">Running Units</span>
              <strong>{activeLocomotives}</strong>
            </div>
          </div>
        </header>

        {fetchError && <div className="system-banner status-warning"><ShieldAlert size={14} /> Gateway fallback active: {fetchError}</div>}
        {isLoading && <div className="system-banner"><Activity size={14} className="spin" /> Synchronizing telemetry streams...</div>}

        <div className="page-content" key={location.pathname}>
          <Outlet />
        </div>

        <footer className="ops-footer mono">
          <span>SLCMS v2.4 — Railway Digital Twin Platform</span>
          <span>Last refresh: {new Date(lastUpdated).toLocaleString()}</span>
          <span><Bot size={12} /> Industrial IoT Telemetry Streams</span>
        </footer>
      </main>
    </div>
  );
}
