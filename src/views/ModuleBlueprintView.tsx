import React from 'react';
import type { StudioModuleDefinition } from '../core/modules/ModuleRegistry';
import { useStudio } from '../core/StudioContext';

interface Props {
  moduleDef: StudioModuleDefinition;
}

export const ModuleBlueprintView: React.FC<Props> = ({ moduleDef }) => {
  const { capabilities } = useStudio();

  const checkCapabilityLive = (cap: string): string => {
    if (!capabilities) return 'Checking...';
    if (cap === 'CEP Node.js') return capabilities.nodeAvailable ? 'Available' : 'Requires AE CEP Runtime';
    if (cap === 'Web Audio API') return capabilities.webAudioSupported ? 'Supported' : 'Unsupported';
    if (cap === 'ExtendScript') return capabilities.cepConnected ? 'Connected' : 'Requires AE CEP Runtime';
    if (cap === 'ONNX Runtime / Sidecar') return 'Sidecar Architecture Planned';
    if (cap === 'FFmpeg Sidecar') return 'External Binary Integration Planned';
    if (cap === 'Explicit User Key / Local Endpoint') return 'Opt-In Disabled by Default';
    return 'Registered';
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">{moduleDef.name}</div>
          <div className="card-subtitle">{moduleDef.subtitle}</div>
        </div>
        <span className="pill gold">
          {moduleDef.phase} • {moduleDef.status}
        </span>
      </div>

      <p style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>{moduleDef.description}</p>

      <div
        style={{
          padding: 14,
          borderRadius: 10,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 10, fontSize: 12 }}>
          Registered Capability Dependencies
        </div>
        <div className="kv-list">
          {moduleDef.capabilitiesRequired.map((cap) => (
            <div key={cap} className="kv-row">
              <span className="kv-key">{cap}</span>
              <span className="kv-val">{checkCapabilityLive(cap)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="empty-state">
        <strong style={{ fontSize: 13 }}>Scheduled for {moduleDef.phase}</strong>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 520 }}>
          This module is cleanly registered in <code>ModuleRegistry</code> with isolated boundaries.
          Per project governance, implementation begins only after Phase 1 foundation approval and
          Jawhar Scenes completion.
        </p>
      </div>
    </div>
  );
};
