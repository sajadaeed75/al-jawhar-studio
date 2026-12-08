import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { StudioProvider, useStudio } from './core/StudioContext';
import { BackgroundsView } from './views/BackgroundsView';
import { DiagnosticsView } from './views/DiagnosticsView';
import { HubView } from './views/HubView';
import { ModuleBlueprintView } from './views/ModuleBlueprintView';
import { ScenesView } from './views/ScenesView';

const StudioShell: React.FC = () => {
  const { activeModule, moduleRegistry, errorBus, capabilities } = useStudio();
  const currentDef = moduleRegistry.get(activeModule);

  const renderView = () => {
    if (activeModule === 'hub') return <HubView />;
    if (activeModule === 'scenes') return <ScenesView />;
    if (activeModule === 'backgrounds') return <BackgroundsView />;
    if (activeModule === 'diagnostics') return <DiagnosticsView />;
    if (currentDef) return <ModuleBlueprintView moduleDef={currentDef} />;
    return <HubView />;
  };

  return (
    <ErrorBoundary errorBus={errorBus}>
      <div className="studio-shell">
        <Sidebar />
        <div className="main-area">
          <header className="topbar">
            <div className="topbar-title">
              <h2>{currentDef?.name ?? 'AL-JAWHAR'}</h2>
              <span className="card-subtitle">{currentDef?.subtitle}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pill gold">{currentDef?.phase}</span>
              <span className="pill mono" style={{ fontSize: 10.5 }}>
                v0.1.0 • {capabilities?.platform ?? 'detecting'}
              </span>
            </div>
          </header>
          <main className="content-scroll">{renderView()}</main>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export const App: React.FC = () => (
  <StudioProvider>
    <StudioShell />
  </StudioProvider>
);

export default App;
