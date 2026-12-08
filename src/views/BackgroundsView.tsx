import React, { useMemo, useState } from 'react';
import { Layers, Play, Search, Sliders } from 'lucide-react';
import { MotionPreviewCanvas } from '../components/MotionPreviewCanvas';
import { BACKGROUND_CATEGORIES, type BackgroundCategory, type BackgroundPreset } from '../core/backgrounds/background.schema';
import { JAWHAR_BACKGROUNDS_V1 } from '../core/backgrounds/backgroundLibrary';
import { useStudio } from '../core/StudioContext';

interface BuildBackgroundResult {
  compName: string;
  backgroundId: string;
  placedIntoActiveComp: boolean;
  targetCompName: string;
  width: number;
  height: number;
  duration: number;
  numLayers: number;
  totalKeyframes: number;
}

export const BackgroundsView: React.FC = () => {
  const { hostBridge, capabilities } = useStudio();

  const [queryText, setQueryText] = useState('');
  const [category, setCategory] = useState<BackgroundCategory | 'all'>('all');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return JAWHAR_BACKGROUNDS_V1.filter((bg) => {
      if (category !== 'all' && bg.category !== category) return false;
      if (q.length > 0) {
        const hay = [bg.title, bg.description, bg.category, ...bg.tags].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [queryText, category]);

  const [selectedId, setSelectedId] = useState<string>(JAWHAR_BACKGROUNDS_V1[0].id);
  const selectedBg: BackgroundPreset =
    JAWHAR_BACKGROUNDS_V1.find((b) => b.id === selectedId) ?? JAWHAR_BACKGROUNDS_V1[0];

  const [primaryHex, setPrimaryHex] = useState(selectedBg.defaultColors.primary);
  const [secondaryHex, setSecondaryHex] = useState(selectedBg.defaultColors.secondary);
  const [accentHex, setAccentHex] = useState(selectedBg.defaultColors.accent);
  const [speed, setSpeed] = useState(selectedBg.defaultSpeed);
  const [intensity, setIntensity] = useState(selectedBg.defaultIntensity);
  const [durationSeconds, setDurationSeconds] = useState(selectedBg.defaultDurationSeconds);
  const [insertIntoActiveComp, setInsertIntoActiveComp] = useState(false);

  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const selectBackground = (bg: BackgroundPreset) => {
    setSelectedId(bg.id);
    setPrimaryHex(bg.defaultColors.primary);
    setSecondaryHex(bg.defaultColors.secondary);
    setAccentHex(bg.defaultColors.accent);
    setSpeed(bg.defaultSpeed);
    setIntensity(bg.defaultIntensity);
    setDurationSeconds(bg.defaultDurationSeconds);
    setFeedback(null);
  };

  const handleCreateInAe = async () => {
    setCreating(true);
    setFeedback(null);
    const res = await hostBridge.call<BuildBackgroundResult>('buildBackground', {
      backgroundId: selectedBg.id,
      compName: selectedBg.compName,
      primaryHex,
      secondaryHex,
      accentHex,
      speed,
      intensity,
      durationSeconds,
      insertIntoActiveComp,
    });

    if (res.ok && res.data) {
      setFeedback({
        ok: true,
        text: res.data.placedIntoActiveComp
          ? `Inserted "${res.data.compName}" at bottom of active comp "${res.data.targetCompName}" (${res.data.numLayers} native layers, ${res.data.totalKeyframes} keyframes).`
          : `Created standalone editable comp "${res.data.compName}" (${res.data.numLayers} native layers, ${res.data.totalKeyframes} keyframes).`,
      });
    } else {
      setFeedback({
        ok: false,
        text: `${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Failed to create background'}`,
      });
    }
    setCreating(false);
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Background Studio — Native Editable AE Backdrops</div>
            <div className="card-subtitle">
              10 original animated backgrounds built with native After Effects layers, shapes, masks, and expression controls.
            </div>
          </div>
          <span className="pill ok">{JAWHAR_BACKGROUNDS_V1.length} Backgrounds Ready</span>
        </div>

        <div className="grid-2">
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 30 }}
              placeholder="Search gradients, smoke, particles, tech..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value as BackgroundCategory | 'all')}
          >
            <option value="all">All 8 Background Categories</option>
            {BACKGROUND_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid-3">
          {filtered.map((bg) => {
            const isSelected = selectedBg.id === bg.id;
            return (
              <div
                key={bg.id}
                onClick={() => selectBackground(bg)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') selectBackground(bg);
                }}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: isSelected ? 'var(--accent-gold-dim)' : 'var(--bg-elevated)',
                  border: `1px solid ${isSelected ? 'var(--border-gold)' : 'var(--border-hairline)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <MotionPreviewCanvas
                  mode="background"
                  backgroundId={bg.id}
                  primaryHex={isSelected ? primaryHex : bg.defaultColors.primary}
                  secondaryHex={isSelected ? secondaryHex : bg.defaultColors.secondary}
                  accentHex={isSelected ? accentHex : bg.defaultColors.accent}
                  speed={isSelected ? speed : bg.defaultSpeed}
                  height={120}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 12.5 }}>{bg.title}</strong>
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{bg.description}</p>
                <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {bg.nativeAeTechnique}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">{selectedBg.title} — Live Preview</div>
              <div className="card-subtitle">{selectedBg.nativeAeTechnique}</div>
            </div>
            <span className={`pill ${capabilities?.cepConnected ? 'ok' : 'gold'}`}>
              {capabilities?.cepConnected ? 'Live AE Ready' : 'Preview Mode'}
            </span>
          </div>

          <MotionPreviewCanvas
            mode="background"
            backgroundId={selectedBg.id}
            primaryHex={primaryHex}
            secondaryHex={secondaryHex}
            accentHex={accentHex}
            speed={speed}
            height={195}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleCreateInAe()}
              disabled={creating}
            >
              <Play size={14} />
              {creating
                ? 'Creating Background...'
                : insertIntoActiveComp
                  ? 'Insert Into Active Comp'
                  : 'Create Standalone Background Comp'}
            </button>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={insertIntoActiveComp}
                onChange={(e) => setInsertIntoActiveComp(e.target.checked)}
              />
              <Layers size={13} />
              Insert directly into active AE comp
            </label>
          </div>

          {feedback && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 12,
                background: feedback.ok ? 'var(--status-ok-dim)' : 'var(--status-warn-dim)',
                border: `1px solid ${
                  feedback.ok ? 'rgba(52,211,153,0.35)' : 'rgba(245,158,11,0.35)'
                }`,
                color: feedback.ok ? 'var(--status-ok)' : 'var(--status-warn)',
              }}
            >
              {feedback.text}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sliders size={15} color="#D4AF64" />
              <div>
                <div className="card-title">Background Parameters</div>
                <div className="card-subtitle">Generates 01_BG_CTRL_MASTER inside After Effects</div>
              </div>
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label className="card-subtitle">Primary Tone</label>
              <input
                type="color"
                className="input"
                style={{ height: 34, padding: 2 }}
                value={primaryHex}
                onChange={(e) => setPrimaryHex(e.target.value)}
              />
            </div>
            <div>
              <label className="card-subtitle">Secondary Tone</label>
              <input
                type="color"
                className="input"
                style={{ height: 34, padding: 2 }}
                value={secondaryHex}
                onChange={(e) => setSecondaryHex(e.target.value)}
              />
            </div>
            <div>
              <label className="card-subtitle">Accent / Glow</label>
              <input
                type="color"
                className="input"
                style={{ height: 34, padding: 2 }}
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label className="card-subtitle">Motion Speed ({speed.toFixed(1)}x)</label>
              <input
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                style={{ width: '100%', marginTop: 8 }}
              />
            </div>
            <div>
              <label className="card-subtitle">Intensity ({intensity})</label>
              <input
                type="range"
                min={10}
                max={100}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                style={{ width: '100%', marginTop: 8 }}
              />
            </div>
            <div>
              <label className="card-subtitle">Duration ({durationSeconds}s)</label>
              <input
                type="range"
                min={5}
                max={30}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                style={{ width: '100%', marginTop: 8 }}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
