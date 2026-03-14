import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavigationState {
  from?: string;
}

const SLIDESHOW_IMAGES = [
  '/login/slide-1.jpg',
  '/login/slide-2.png',
  '/login/slide-3.jpg',
];

const SLIDE_INTERVAL = 4000; // 4 seconds between transitions

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state ?? {}) as NavigationState;

  const [userName, setUserName] = useState('ops.admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-advance slideshow
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDESHOW_IMAGES.length);
    }, SLIDE_INTERVAL);
    return () => window.clearInterval(timer);
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const success = login(userName, password);
    if (!success) {
      setError('Enter both username and password to continue.');
      return;
    }

    setError('');
    navigate(navState.from || '/', { replace: true });
  };

  return (
    <div className="login-shell">
      <section className="login-card">
        <div className="login-status-bar">
          <span className="login-dot" />
          <span>Rail Ops Network Online</span>
          <span className="login-status-sep" />
          <span className="mono">SOC Guard Active</span>
        </div>

        <div className="login-brand">
          <div className="login-logo-wrap">
            <img src="/indian-railways-logo.png" alt="Indian Railways logo" className="login-logo" />
          </div>
          <div className="login-brand-copy">
            <p className="brand-kicker">Smart Locomotive Platform</p>
            <h1 className="brand-title">Condition Monitoring</h1>
            <p className="login-brand-meta">National rail operations intelligence for predictive maintenance and risk response.</p>
          </div>
        </div>

        <h2 className="login-title">Operations Login</h2>
        <p className="login-subtitle">Access predictive maintenance, telemetry, and live fleet intelligence.</p>

        <div className="login-metrics">
          <article>
            <strong>120+</strong>
            <span>Active Locomotives</span>
          </article>
          <article>
            <strong>24/7</strong>
            <span>Monitoring Uptime</span>
          </article>
          <article>
            <strong>AI</strong>
            <span>Risk Prediction Engine</span>
          </article>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-label" htmlFor="username">Username</label>
          <div className="login-input-wrap">
            <User size={14} />
            <input
              id="username"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              className="login-input"
              autoComplete="username"
            />
          </div>

          <label className="login-label" htmlFor="password">Password</label>
          <div className="login-input-wrap">
            <Lock size={14} />
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="login-input"
              autoComplete="current-password"
            />
          </div>

          {error && <p className="login-error">{error}</p>}

          <div className="login-security-note">
            <span className="login-security-icon">SEC</span>
            <span>Secure session with role-based access and audit trail.</span>
          </div>

          <button type="submit" className="login-btn">Enter Operations Center</button>
        </form>
      </section>

      <section className="login-visual">
        <div className="login-visual-overlay" />
        <div className="login-slideshow">
            {SLIDESHOW_IMAGES.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`Railway operations slide ${i + 1}`}
              className={`login-slide${i === activeSlide ? ' active' : ''}`}
              />
            ))}
          </div>
        <div className="login-slide-dots">
          {SLIDESHOW_IMAGES.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`login-dot-indicator${i === activeSlide ? ' active' : ''}`}
              onClick={() => setActiveSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
        <div className="login-visual-copy">
          <p className="panel-kicker">LIVE DECISION SUPPORT</p>
          <h3>Predict faults before they impact operations.</h3>
          <p>
            Unified dashboard for fleet telemetry, anomaly detection,
            explainable ML insights, and maintenance prioritization.
          </p>
          <div className="login-visual-tags">
            <span>Telemetry Streams</span>
            <span>Failure Forecasting</span>
            <span>Route Intelligence</span>
          </div>
        </div>
      </section>
    </div>
  );
}
