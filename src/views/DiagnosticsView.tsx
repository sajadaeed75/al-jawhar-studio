import React, { useState } from 'react';
import { Download, Radio, Trash2 } from 'lucide-react';
import { useStudio } from '../core/StudioContext';
import type { ErrorSeverity } from '../core/errors/ErrorBus';

export const DiagnosticsView: React.FC = () => {
  const { errorBus, errors, hostBridge, capabilities, assetManager } = useStudio();
  const [severityFilter, setSeverityFilter] = useState<ErrorSeverity | 'all'>('all');
  const [pingLog, setPingLog] = useState<string>('No bridge ping executed yet.');

  const filtered =
    severityFilter === 'all' ? errors : errors.filter((e) => e.severity === severityFilter);

  const handleTestBridge = async () => {
    const res = await hostBridge.call('getActiveProjectSummary');
    setPingLog(JSON.stringify(res, null, 2));
  };

  const handleExportReport = () => {
    const json = errorBus.exportDiagnosticReport({ capabilities });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-jawhar-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Bridge Envelope & Queue Test</div>
              <div className="card-subtitle">Tests serialized ExtendScript dispatch & timeout handling</div>
            </div>
            <button className="btn btn-primary" onClick={() => void handleTestBridge()}>
              <Radio size={13} />
              Dispatch Test Call
            </button>
          </div>
          <pre
            className="mono"
            style={{
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 8,
              padding: 12,
              fontSize: 11,
              color: 'var(--text-secondary)',
              maxHeight: 180,
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
            }}
          >
            {pingLog}
          </pre>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Asset Management Architecture</div>
              <div className="card-subtitle">Canonical asset roots & cache retention policies</div>
            </div>
          </div>
          <div className="kv-list">
            {assetManager.getRoots().map((root) => (
              <div key={root.category} className="kv-row">
                <span className="kv-key">
                  <strong style={{ color: 'var(--text-primary)' }}>{root.category}</strong> (
                  {root.retentionPolicy})
                </span>
                <span className="kv-val">{root.relativeDir}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Centralized ErrorBus Log ({filtered.length})</div>
            <div className="card-subtitle">Captures UI, Bridge, ExtendScript, and Asset errors</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="select"
              style={{ width: 130 }}
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as ErrorSeverity | 'all')}
            >
              <option value="all">All Severities</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
              <option value="critical">Critical</option>
            </select>
            <button className="btn" onClick={handleExportReport}>
              <Download size={13} />
              Export JSON
            </button>
            <button className="btn" onClick={() => errorBus.clear()}>
              <Trash2 size={13} />
              Clear
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '8px 0' }}>
            No diagnostic events matching current filter.
          </div>
        ) : (
          <div className="kv-list">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>
                    [{entry.source}] {entry.code}
                  </span>
                  <span
                    className={`pill ${
                      entry.severity === 'error' || entry.severity === 'critical'
                        ? 'err'
                        : entry.severity === 'warning'
                          ? 'warn'
                          : 'ok'
                    }`}
                  >
                    {entry.severity}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {entry.message}
                </div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                  {entry.timestamp}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
