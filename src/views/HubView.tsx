import React, { useState } from 'react';
import { RefreshCw, Radio, ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import { useStudio } from '../core/StudioContext';

export const HubView: React.FC = () => {
  const {
    capabilities,
    detectingHost,
    refreshHostCapabilities,
    hostBridge,
    moduleRegistry,
    setActiveModule,
    errors,
  } = useStudio();

  const [pingResult, setPingResult] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  const modules = moduleRegistry.list();
  const statusCounts = moduleRegistry.countByStatus();

  const handlePing = async () => {
    setPinging(true);
    const res = await hostBridge.call('ping', { clientTime: Date.now() });
    if (res.ok) {
      setPingResult(`OK (${res.meta.durationMs} ms) — ${JSON.stringify(res.data)}`);
    } else {
      setPingResult(`${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Failed'}`);
    }
    setPinging(false);
  };

  return (
    <>
      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Host Environment</span>
            <span className={`pill ${capabilities?.cepConnected ? 'ok' : 'gold'}`}>
              {capabilities?.cepConnected ? 'Connected' : 'Browser Preview'}
            </span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Host App</span>
              <span className="kv-val">{capabilities?.hostReleaseYear ?? capabilities?.hostApp ?? '—'}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">AE Version</span>
              <span className="kv-val">{capabilities?.hostVersionRaw ?? 'Not attached'}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">CEP Node.js</span>
              <span className="kv-val">
                {capabilities?.nodeAvailable ? `v${capabilities.nodeVersion}` : 'Unavailable in browser'}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => void refreshHostCapabilities()} disabled={detectingHost}>
              <RefreshCw size={13} />
              {detectingHost ? 'Detecting...' : 'Re-detect Host'}
            </button>
            <button className="btn btn-primary" onClick={() => void handlePing()} disabled={pinging}>
              <Radio size={13} />
              {pinging ? 'Pinging...' : 'Ping Bridge'}
            </button>
          </div>
          {pingResult && (
            <div
              className="mono"
              style={{
                fontSize: 11,
                padding: '8px 10px',
                borderRadius: 6,
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {pingResult}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Active AE Project</span>
            <span className="pill">
              {capabilities?.extendScriptInfo?.projectOpen ? 'Project Open' : 'Standby'}
            </span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Project File</span>
              <span className="kv-val">
                {capabilities?.extendScriptInfo?.projectFile ?? 'No live AE project attached'}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Project Items</span>
              <span className="kv-val">{capabilities?.extendScriptInfo?.numItems ?? 0}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Installed Effects</span>
              <span className="kv-val">{capabilities?.extendScriptInfo?.effectsCount ?? '—'}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Studio Readiness</span>
            <span className="pill ok">Milestone 1 Active</span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Active Systems</span>
              <span className="kv-val">{statusCounts.active}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Planned Systems</span>
              <span className="kv-val">{statusCounts.planned}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Diagnostic Events</span>
              <span className="kv-val">{errors.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Registered Creative Systems</div>
            <div className="card-subtitle">
              Modular system registry aligned with Master Product Specification v2.0
            </div>
          </div>
        </div>

        <div className="grid-2">
          {modules.map((mod) => (
            <div
              key={mod.id}
              style={{
                padding: 14,
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{mod.name}</span>
                  <span
                    className={`pill ${
                      mod.status === 'active'
                        ? 'ok'
                        : mod.status === 'architecture-ready'
                          ? 'gold'
                          : ''
                    }`}
                  >
                    {mod.status === 'active' ? (
                      <CheckCircle2 size={11} />
                    ) : (
                      <Clock size={11} />
                    )}
                    {mod.phase} • {mod.status}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                  {mod.description}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {mod.capabilitiesRequired.join(' · ')}
                </span>
                <button className="btn" onClick={() => setActiveModule(mod.id)}>
                  Open
                  <ArrowUpRight size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
