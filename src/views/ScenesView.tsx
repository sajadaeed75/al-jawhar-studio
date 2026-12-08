import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  FolderPlus,
  Microscope,
  Play,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
  Upload,
  BookmarkPlus,
} from 'lucide-react';
import { MotionPreviewCanvas } from '../components/MotionPreviewCanvas';
import type { ActiveCompInspection } from '../core/bridge/HostBridge';
import { SCENE_CATEGORIES, type JawharSceneManifest, type SceneCategory } from '../core/scenes/scene.schema';
import { validateSceneManifest, type SceneValidationResult } from '../core/scenes/scene.validator';
import { useStudio } from '../core/StudioContext';

interface BuildSceneResult {
  compName: string;
  sceneId: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  numLayers: number;
  totalKeyframes: number;
}

const INITIAL_FIVE_CATEGORIES = SCENE_CATEGORIES.slice(0, 5);

export const ScenesView: React.FC = () => {
  const { sceneCatalog, collectionStore, hostBridge, capabilities } = useStudio();

  const [queryText, setQueryText] = useState('');
  const [category, setCategory] = useState<SceneCategory | 'all'>('all');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [collections, setCollections] = useState(() => collectionStore.list());

  const matchedScenes = useMemo(
    () =>
      sceneCatalog.search(
        {
          text: queryText,
          category,
          collectionId: selectedCollectionId || undefined,
        },
        collections
      ),
    [sceneCatalog, queryText, category, selectedCollectionId, collections]
  );

  const [selectedId, setSelectedId] = useState<string>(() => matchedScenes[0]?.id ?? 'jawhar-product-showcase');
  const selectedScene: JawharSceneManifest | undefined =
    sceneCatalog.getById(selectedId) ?? matchedScenes[0];

  const [badgeText, setBadgeText] = useState(selectedScene?.slots.text[0]?.defaultValue ?? '');
  const [headlineText, setHeadlineText] = useState(selectedScene?.slots.text[1]?.defaultValue ?? '');
  const [ctaText, setCtaText] = useState(selectedScene?.slots.text[2]?.defaultValue ?? '');
  const [accentHex, setAccentHex] = useState(selectedScene?.slots.colors[0]?.defaultHex ?? '#D4AF64');
  const [bgPrimaryHex, setBgPrimaryHex] = useState(selectedScene?.slots.colors[1]?.defaultHex ?? '#181C26');
  const [bgSecondaryHex, setBgSecondaryHex] = useState(selectedScene?.slots.colors[2]?.defaultHex ?? '#07080B');
  const [glowAmount, setGlowAmount] = useState<number>(
    Number(selectedScene?.slots.effects[0]?.defaultValue ?? 45)
  );
  const [resolution, setResolution] = useState<'1920x1080' | '1080x1920' | '1080x1080' | '3840x2160'>('1920x1080');
  const [fps, setFps] = useState<number>(selectedScene?.composition.fps ?? 30);
  const [durationSeconds, setDurationSeconds] = useState<number>(
    selectedScene?.composition.durationSeconds ?? 7
  );
  const [mediaFilePath, setMediaFilePath] = useState<string>('');

  const [building, setBuilding] = useState(false);
  const [updatingActive, setUpdatingActive] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [showAdvancedTools, setShowAdvancedTools] = useState(false);
  const [compInspection, setCompInspection] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [manifestDraft, setManifestDraft] = useState(() =>
    selectedScene ? JSON.stringify(selectedScene, null, 2) : '{}'
  );
  const [validationResult, setValidationResult] = useState<SceneValidationResult | null>(null);

  const selectScene = (scene: JawharSceneManifest) => {
    setSelectedId(scene.id);
    setBadgeText(scene.slots.text[0]?.defaultValue ?? '');
    setHeadlineText(scene.slots.text[1]?.defaultValue ?? '');
    setCtaText(scene.slots.text[2]?.defaultValue ?? '');
    setAccentHex(scene.slots.colors[0]?.defaultHex ?? '#D4AF64');
    setBgPrimaryHex(scene.slots.colors[1]?.defaultHex ?? '#181C26');
    setBgSecondaryHex(scene.slots.colors[2]?.defaultHex ?? '#07080B');
    setGlowAmount(Number(scene.slots.effects[0]?.defaultValue ?? 45));
    setFps(scene.composition.fps);
    setDurationSeconds(scene.composition.durationSeconds);
    setManifestDraft(JSON.stringify(scene, null, 2));
    setActionFeedback(null);
  };

  const handleBuildInAe = async () => {
    if (!selectedScene) return;
    setBuilding(true);
    setActionFeedback(null);
    const [wStr, hStr] = resolution.split('x');
    const res = await hostBridge.call<BuildSceneResult>('buildJawharScene', {
      sceneId: selectedScene.id,
      width: Number(wStr),
      height: Number(hStr),
      fps,
      durationSeconds,
      badgeText,
      headlineText,
      ctaText,
      accentHex,
      bgPrimaryHex,
      bgSecondaryHex,
      glowAmount,
      mediaFilePath: mediaFilePath || null,
    });
    if (res.ok && res.data) {
      setActionFeedback({
        ok: true,
        text: `Built native comp "${res.data.compName}" (${res.data.numLayers} layers, ${res.data.totalKeyframes} keyframes, ${res.data.width}x${res.data.height} @ ${res.data.fps}fps) in ${res.meta.durationMs}ms.`,
      });
    } else {
      setActionFeedback({
        ok: false,
        text: `${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Failed to build scene'}`,
      });
    }
    setBuilding(false);
  };

  const handleUpdateActiveScene = async () => {
    setUpdatingActive(true);
    setActionFeedback(null);
    const res = await hostBridge.call<{ compName: string; updatedCount: number; updatedFields: string[] }>(
      'updateActiveSceneControls',
      {
        badgeText,
        headlineText,
        ctaText,
        accentHex,
        bgPrimaryHex,
        bgSecondaryHex,
        glowAmount,
      }
    );
    if (res.ok && res.data) {
      setActionFeedback({
        ok: true,
        text: `Updated ${res.data.updatedCount} controls/text slots in active comp "${res.data.compName}".`,
      });
    } else {
      setActionFeedback({
        ok: false,
        text: `${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Unable to update active scene'}`,
      });
    }
    setUpdatingActive(false);
  };

  const handlePickMedia = async () => {
    const res = await hostBridge.call<{ selected: boolean; path: string | null; name: string | null }>(
      'pickMediaFile'
    );
    if (res.ok && res.data?.selected && res.data.path) {
      setMediaFilePath(res.data.path);
    } else if (!res.ok) {
      setActionFeedback({
        ok: false,
        text: `${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Media picker unavailable'}`,
      });
    }
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    collectionStore.create(newCollectionName);
    setCollections(collectionStore.list());
    setNewCollectionName('');
  };

  const handleAddSelectedToCollection = (collectionId: string) => {
    if (!selectedScene) return;
    collectionStore.addScene(collectionId, selectedScene.id);
    setCollections(collectionStore.list());
  };

  const handleDeleteCollection = (id: string) => {
    collectionStore.remove(id);
    if (selectedCollectionId === id) setSelectedCollectionId('');
    setCollections(collectionStore.list());
  };

  const handleInspectActiveComp = async () => {
    setInspecting(true);
    const res = await hostBridge.call<ActiveCompInspection>('inspectActiveComp');
    if (res.ok && res.data) {
      setCompInspection(JSON.stringify(res.data, null, 2));
    } else {
      setCompInspection(`${res.error?.code ?? 'ERR'}: ${res.error?.message ?? 'Unable to inspect comp'}`);
    }
    setInspecting(false);
  };

  const handleValidateDraft = () => {
    try {
      const parsed = JSON.parse(manifestDraft);
      setValidationResult(validateSceneManifest(parsed));
    } catch (err) {
      setValidationResult({
        valid: false,
        issues: [{ field: 'json', message: err instanceof Error ? err.message : 'Invalid JSON' }],
      });
    }
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Jawhar Scenes — Native Editable Composition Library</div>
            <div className="card-subtitle">
              5 original scenes with real keyframes, organized layer groups, replaceable text/media precomps, and 01_CTRL_MASTER controls.
            </div>
          </div>
          <span className="pill ok">{sceneCatalog.count()} Native Scenes Ready</span>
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
              placeholder="Search scenes by title, tag, or category..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as SceneCategory | 'all')}
            >
              <option value="all">All Initial Categories (5)</option>
              {INITIAL_FIVE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn"
              onClick={() => setShowAdvancedTools(!showAdvancedTools)}
            >
              <Microscope size={14} />
              {showAdvancedTools ? 'Hide Inspector' : 'Inspector & Validator'}
            </button>
          </div>
        </div>

        <div className="grid-3">
          {matchedScenes.map((scene) => {
            const isSelected = selectedScene?.id === scene.id;
            return (
              <div
                key={scene.id}
                onClick={() => selectScene(scene)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') selectScene(scene);
                }}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: isSelected ? 'var(--accent-gold-dim)' : 'var(--bg-elevated)',
                  border: `1px solid ${isSelected ? 'var(--border-gold)' : 'var(--border-hairline)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                }}
              >
                <MotionPreviewCanvas
                  mode="scene"
                  sceneId={scene.id}
                  accentHex={isSelected ? accentHex : scene.slots.colors[0]?.defaultHex ?? '#D4AF64'}
                  bgPrimaryHex={isSelected ? bgPrimaryHex : scene.slots.colors[1]?.defaultHex ?? '#181C26'}
                  bgSecondaryHex={isSelected ? bgSecondaryHex : scene.slots.colors[2]?.defaultHex ?? '#07080B'}
                  badgeText={isSelected ? badgeText : scene.slots.text[0]?.defaultValue ?? ''}
                  headlineText={isSelected ? headlineText : scene.slots.text[1]?.defaultValue ?? ''}
                  ctaText={isSelected ? ctaText : scene.slots.text[2]?.defaultValue ?? ''}
                  height={130}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 12.5 }}>{scene.title}</strong>
                  <span className="pill">{scene.composition.fps}fps</span>
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {scene.description}
                </p>
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {scene.composition.keyframeTracks.length} keyframed tracks · {scene.composition.layerGroups.length} layer groups · {scene.composition.durationSeconds}s
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedScene && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Live Composition Preview & Build</div>
                <div className="card-subtitle">
                  {selectedScene.title} ({selectedScene.composition.entryCompName})
                </div>
              </div>
              <span className={`pill ${capabilities?.cepConnected ? 'ok' : 'gold'}`}>
                {capabilities?.cepConnected ? 'Live AE Ready' : 'Preview Mode'}
              </span>
            </div>

            <MotionPreviewCanvas
              mode="scene"
              sceneId={selectedScene.id}
              accentHex={accentHex}
              bgPrimaryHex={bgPrimaryHex}
              bgSecondaryHex={bgSecondaryHex}
              badgeText={badgeText}
              headlineText={headlineText}
              ctaText={ctaText}
              height={210}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleBuildInAe()}
                disabled={building}
              >
                <Play size={14} />
                {building ? 'Building Native Comp...' : 'Build Editable Scene in AE'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleUpdateActiveScene()}
                disabled={updatingActive}
              >
                <RefreshCw size={14} />
                {updatingActive ? 'Updating...' : 'Update Active AE Scene'}
              </button>
            </div>

            {actionFeedback && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  background: actionFeedback.ok ? 'var(--status-ok-dim)' : 'var(--status-warn-dim)',
                  border: `1px solid ${
                    actionFeedback.ok ? 'rgba(52,211,153,0.35)' : 'rgba(245,158,11,0.35)'
                  }`,
                  color: actionFeedback.ok ? 'var(--status-ok)' : 'var(--status-warn)',
                }}
              >
                {actionFeedback.text}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sliders size={15} color="#D4AF64" />
                <div>
                  <div className="card-title">Replaceable Slots & Timing Controls</div>
                  <div className="card-subtitle">Applied directly to AE text, media & 01_CTRL_MASTER</div>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="card-subtitle">Overline / Tag</label>
                <input className="input" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} />
              </div>
              <div>
                <label className="card-subtitle">CTA / Price / Note</label>
                <input className="input" value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="card-subtitle">Main Headline</label>
              <input className="input" value={headlineText} onChange={(e) => setHeadlineText(e.target.value)} />
            </div>

            <div className="grid-3">
              <div>
                <label className="card-subtitle">Accent Color</label>
                <input
                  type="color"
                  className="input"
                  style={{ height: 34, padding: 2 }}
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value)}
                />
              </div>
              <div>
                <label className="card-subtitle">BG Primary</label>
                <input
                  type="color"
                  className="input"
                  style={{ height: 34, padding: 2 }}
                  value={bgPrimaryHex}
                  onChange={(e) => setBgPrimaryHex(e.target.value)}
                />
              </div>
              <div>
                <label className="card-subtitle">BG Deep</label>
                <input
                  type="color"
                  className="input"
                  style={{ height: 34, padding: 2 }}
                  value={bgSecondaryHex}
                  onChange={(e) => setBgSecondaryHex(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label className="card-subtitle">Resolution</label>
                <select
                  className="select"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as typeof resolution)}
                >
                  <option value="1920x1080">1920x1080 (HD)</option>
                  <option value="1080x1920">1080x1920 (9:16)</option>
                  <option value="1080x1080">1080x1080 (1:1)</option>
                  <option value="3840x2160">3840x2160 (4K)</option>
                </select>
              </div>
              <div>
                <label className="card-subtitle">Frame Rate</label>
                <select className="select" value={fps} onChange={(e) => setFps(Number(e.target.value))}>
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </div>
              <div>
                <label className="card-subtitle">Duration ({durationSeconds}s)</label>
                <input
                  type="range"
                  min={4}
                  max={15}
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Number(e.target.value))}
                  style={{ width: '100%', marginTop: 8 }}
                />
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="card-subtitle">Glow Intensity ({glowAmount})</label>
                <input
                  type="range"
                  min={0}
                  max={120}
                  value={glowAmount}
                  onChange={(e) => setGlowAmount(Number(e.target.value))}
                  style={{ width: '100%', marginTop: 8 }}
                />
              </div>
              <div>
                <label className="card-subtitle">Media Placeholder File (Optional)</label>
                <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                  <input
                    className="input"
                    placeholder="Drop in AE or browse file..."
                    value={mediaFilePath}
                    onChange={(e) => setMediaFilePath(e.target.value)}
                  />
                  <button type="button" className="btn" onClick={() => void handlePickMedia()}>
                    <Upload size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">User Scene Collections ({collections.length})</div>
            <div className="card-subtitle">Save & organize favorite Jawhar Scenes persistently</div>
          </div>
          {selectedCollectionId && (
            <button type="button" className="btn" onClick={() => setSelectedCollectionId('')}>
              Show All Scenes
            </button>
          )}
        </div>

        <form onSubmit={handleCreateCollection} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="New collection name (e.g. Perfume Campaign)..."
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!newCollectionName.trim()}>
            <FolderPlus size={14} />
            Create Collection
          </button>
        </form>

        {collections.length > 0 && (
          <div className="kv-list">
            {collections.map((col) => (
              <div key={col.id} className="kv-row">
                <button
                  type="button"
                  className="btn"
                  style={{
                    padding: '4px 10px',
                    borderColor: selectedCollectionId === col.id ? 'var(--border-gold)' : undefined,
                  }}
                  onClick={() =>
                    setSelectedCollectionId(selectedCollectionId === col.id ? '' : col.id)
                  }
                >
                  {col.name} ({col.sceneIds.length})
                </button>
                <div style={{ display: 'flex', gap: 6 }}>
                  {selectedScene && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleAddSelectedToCollection(col.id)}
                    >
                      <BookmarkPlus size={13} />
                      Add Selected
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    aria-label={`Delete ${col.name}`}
                    onClick={() => handleDeleteCollection(col.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdvancedTools && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">AE Composition Inspector (ES3 Bridge)</div>
                <div className="card-subtitle">Inspect layers & Expression Controls inside AE</div>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => void handleInspectActiveComp()}
                disabled={inspecting}
              >
                <Microscope size={14} />
                {inspecting ? 'Inspecting...' : 'Inspect Active Comp'}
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
                maxHeight: 210,
                overflow: 'auto',
                whiteSpace: 'pre-wrap',
              }}
            >
              {compInspection ?? 'Click "Inspect Active Comp" inside After Effects to audit active layers.'}
            </pre>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Scene Manifest Schema v2.0 Validator</div>
                <div className="card-subtitle">Validates selected or custom scene manifest JSON</div>
              </div>
              <button className="btn btn-primary" onClick={handleValidateDraft}>
                Validate Manifest JSON
              </button>
            </div>
            <textarea
              className="textarea"
              rows={8}
              value={manifestDraft}
              onChange={(e) => setManifestDraft(e.target.value)}
            />
            {validationResult && (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  fontSize: 12,
                  background: validationResult.valid ? 'var(--status-ok-dim)' : 'var(--status-err-dim)',
                  color: validationResult.valid ? 'var(--status-ok)' : 'var(--status-err)',
                }}
              >
                {validationResult.valid ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={14} /> Manifest strictly conforms to Jawhar Scenes Schema v2.0.
                  </span>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={14} /> Validation failed ({validationResult.issues.length} issue(s))
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
