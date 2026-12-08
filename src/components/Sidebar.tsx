import React from 'react';
import {
  Activity,
  AudioLines,
  Cpu,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Scissors,
  Sparkles,
} from 'lucide-react';
import type { StudioModuleId } from '../core/modules/ModuleRegistry';
import { useStudio } from '../core/StudioContext';

const ICONS: Record<StudioModuleId, React.ReactNode> = {
  hub: <LayoutDashboard size={15} />,
  scenes: <Layers size={15} />,
  audio: <AudioLines size={15} />,
  cutout: <Scissors size={15} />,
  backgrounds: <FolderKanban size={15} />,
  vfx: <Sparkles size={15} />,
  ai: <Cpu size={15} />,
  diagnostics: <Activity size={15} />,
};

export const Sidebar: React.FC = () => {
  const { moduleRegistry, activeModule, setActiveModule, capabilities } = useStudio();
  const modules = moduleRegistry.list();

  return (
    <aside className="sidebar">
      <div>
        <div className="brand-header">
          <div className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L20 9.5L12 22L4 9.5L12 2Z"
                stroke="#D4AF64"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M4 9.5H20M12 2L8.5 9.5L12 22L15.5 9.5L12 2Z"
                stroke="#D4AF64"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <div className="brand-title">AL-JAWHAR</div>
            <div className="brand-sub">Production Studio</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Studio Systems">
          {modules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              className={`nav-item ${activeModule === mod.id ? 'active' : ''}`}
              onClick={() => setActiveModule(mod.id)}
            >
              <span className="nav-item-left">
                {ICONS[mod.id]}
                <span className="nav-item-label">{mod.name}</span>
              </span>
              <span className="phase-tag">
                {mod.status === 'active'
                  ? 'LIVE'
                  : mod.status === 'architecture-ready'
                    ? 'PREP'
                    : mod.phase.replace('Phase ', 'P')}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Host Bridge</span>
          <span className={`pill ${capabilities?.cepConnected ? 'ok' : 'gold'}`}>
            {capabilities?.cepConnected ? 'AE CEP' : 'Preview'}
          </span>
        </div>
        <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
          {capabilities?.cepConnected
            ? `${capabilities.hostReleaseYear ?? capabilities.hostApp} (${capabilities.hostVersionRaw})`
            : 'AEFT >= 22.0 Target'}
        </div>
      </div>
    </aside>
  );
};
