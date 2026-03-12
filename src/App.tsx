import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FleetProvider } from './context/FleetContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { FleetMonitorPage } from './pages/FleetMonitorPage';
import { TelemetryPage } from './pages/TelemetryPage';
import { DuplicateSensorsPage } from './pages/DuplicateSensorsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { FaultDiagnosticsPage } from './pages/FaultDiagnosticsPage';
import { AlertCenterPage } from './pages/AlertCenterPage';
import { MapPage } from './pages/MapPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { MLPipelinePage } from './pages/MLPipelinePage';
import { DevOpsPage } from './pages/DevOpsPage';
import { LocomotiveDetailPage } from './pages/LocomotiveDetailPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <FleetProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={(
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            )}
          >
            <Route index element={<DashboardPage />} />
            <Route path="fleet" element={<FleetMonitorPage />} />
            <Route path="telemetry" element={<TelemetryPage />} />
            <Route path="sensors" element={<DuplicateSensorsPage />} />
            <Route path="maintenance" element={<MaintenancePage />} />
            <Route path="faults" element={<FaultDiagnosticsPage />} />
            <Route path="alerts" element={<AlertCenterPage />} />
            <Route path="map" element={<MapPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="ml-pipeline" element={<MLPipelinePage />} />
            <Route path="devops" element={<DevOpsPage />} />
            <Route path="locomotive/:id" element={<LocomotiveDetailPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </FleetProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;

