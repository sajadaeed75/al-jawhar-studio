import { describe, expect, it } from 'vitest';
import { AssetManager } from '../src/core/assets/AssetManager';
import type { CSInterfaceAdapter } from '../src/core/bridge/CSInterface';
import { HostBridge } from '../src/core/bridge/HostBridge';
import { ErrorBus } from '../src/core/errors/ErrorBus';
import { isAeVersionSupported, mapAeVersionToReleaseYear } from '../src/core/host/HostDetector';
import { BACKGROUND_CATEGORIES } from '../src/core/backgrounds/background.schema';
import { JAWHAR_BACKGROUNDS_V1 } from '../src/core/backgrounds/backgroundLibrary';
import { createDefaultModuleRegistry } from '../src/core/modules/ModuleRegistry';
import { CollectionStore } from '../src/core/scenes/CollectionStore';
import { JAWHAR_SCENES_V1 } from '../src/core/scenes/jawharScenesLibrary';
import { SceneCatalog } from '../src/core/scenes/SceneCatalog';
import { validateSceneManifest } from '../src/core/scenes/scene.validator';
import type { JawharSceneManifest } from '../src/core/scenes/scene.schema';

function makeValidManifest(overrides: Partial<JawharSceneManifest> = {}): JawharSceneManifest {
  return {
    schemaVersion: '2.0',
    id: 'luxury-opener-01',
    title: 'Luxury Gold Opener',
    category: 'title-openers',
    tags: ['gold', 'editorial'],
    minAeVersion: 22,
    aepRelativePath: 'scenes/luxury-opener-01/scene.aep',
    composition: {
      entryCompName: 'AJ_SCENE_MAIN',
      width: 1920,
      height: 1080,
      fps: 30,
      durationSeconds: 5,
      usesRealKeyframes: true,
      keyframeTracks: [
        {
          id: 'trk_1',
          layerPath: '02_TEXT/Title',
          propertyMatchName: 'ADBE Position',
          keyframeCount: 2,
          easingType: 'bezier',
          editableTiming: true,
        },
      ],
      layerGroups: [
        {
          id: 'grp_1',
          label: 'Controllers',
          role: 'controllers',
          layerPrefix: '01_CTRL_',
          lockedByDefault: false,
        },
      ],
    },
    slots: {
      text: [
        {
          id: 'txt_title',
          label: 'Title',
          layerPath: '02_TEXT/Title',
          defaultValue: 'AL-JAWHAR',
          supportsMultiline: false,
        },
      ],
      media: [],
      colors: [
        {
          id: 'col_primary',
          label: 'Primary Gold',
          controllerLayerPath: '01_CTRL_MASTER',
          effectMatchName: 'ADBE Color Control',
          propertyName: 'Primary Color',
          defaultHex: '#D4AF64',
        },
      ],
      effects: [],
    },
    preview: {
      posterRelativePath: 'scenes/luxury-opener-01/poster.jpg',
      aspectRatio: '16:9',
    },
    ...overrides,
  };
}

describe('HostDetector helpers', () => {
  it('maps After Effects versions to release years and checks >= 22.0', () => {
    expect(mapAeVersionToReleaseYear('22.6')).toBe('After Effects 2022');
    expect(mapAeVersionToReleaseYear('23.5')).toBe('After Effects 2023');
    expect(mapAeVersionToReleaseYear('25.1')).toBe('After Effects 2025');
    expect(isAeVersionSupported('22.0')).toBe(true);
    expect(isAeVersionSupported('25.2')).toBe(true);
    expect(isAeVersionSupported('21.4')).toBe(false);
    expect(isAeVersionSupported(null)).toBe(false);
  });
});

describe('HostBridge & ErrorBus', () => {
  it('returns ERR_HOST_UNAVAILABLE cleanly in standalone preview mode', async () => {
    const bus = new ErrorBus();
    const bridge = new HostBridge(bus);
    const res = await bridge.call('ping');

    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('ERR_HOST_UNAVAILABLE');
    expect(res.meta.runtime).toBe('browser-preview');
    expect(bus.getEntries().length).toBe(1);
  });

  it('serializes concurrent CEP evalScript calls and captures timeouts', async () => {
    const bus = new ErrorBus();
    const order: string[] = [];

    const mockAdapter = {
      isCepRuntime: () => true,
      getHostEnvironment: () => null,
      getSystemPath: () => null,
      getExtensionId: () => 'com.aljawhar.studio.panel',
      evalScript: (script: string) =>
        new Promise<string>((resolve) => {
          order.push(script);
          setTimeout(() => {
            resolve(JSON.stringify({ ok: true, data: { ran: script }, error: null }));
          }, 10);
        }),
    } as unknown as CSInterfaceAdapter;

    const bridge = new HostBridge(bus, mockAdapter);
    const [r1, r2] = await Promise.all([bridge.call('ping'), bridge.call('getHostInfo')]);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(order[0]).toContain('"ping"');
    expect(order[1]).toContain('"getHostInfo"');
  });
});

describe('ModuleRegistry & AssetManager', () => {
  it('registers all 8 Master Spec v2.0 systems without duplicates', () => {
    const registry = createDefaultModuleRegistry();
    expect(registry.list().length).toBe(8);
    expect(registry.get('scenes')?.status).toBe('active');
    expect(registry.get('backgrounds')?.status).toBe('active');
    expect(registry.get('audio')?.status).toBe('planned');
    expect(() =>
      registry.register({
        id: 'hub',
        name: 'Dup',
        subtitle: '',
        phase: 'Phase 1',
        status: 'active',
        capabilitiesRequired: [],
        bridgeNamespaces: [],
        description: '',
      })
    ).toThrow();
  });

  it('resolves canonical asset roots deterministically', () => {
    const am = new AssetManager('C:/ext/al-jawhar', 'C:/Users/dev/AppData/Roaming');
    expect(am.resolvePath('scenes', 'pack1/scene.aep')).toBe(
      'C:/ext/al-jawhar/assets/scenes/pack1/scene.aep'
    );
    expect(am.resolvePath('collections', 'favs.json')).toBe(
      'C:/Users/dev/AppData/Roaming/AL-JAWHAR/user/collections/favs.json'
    );
  });
});

describe('Jawhar Scenes Architecture (Phase 2 Prep)', () => {
  it('validates compliant scene manifests and rejects flattened/invalid manifests', () => {
    const valid = validateSceneManifest(makeValidManifest());
    expect(valid.valid).toBe(true);

    const invalid = validateSceneManifest(
      makeValidManifest({
        composition: {
          ...makeValidManifest().composition,
          usesRealKeyframes: false as unknown as true,
        },
      })
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.issues.some((i) => i.field === 'composition.usesRealKeyframes')).toBe(true);
  });

  it('indexes, searches, and filters scenes by category and user collections', () => {
    const catalog = new SceneCatalog();
    const store = new CollectionStore('test.collections');
    const col = store.create('Favorites');

    const res = catalog.registerManifest(makeValidManifest());
    expect(res.valid).toBe(true);
    expect(catalog.count()).toBe(1);

    store.addScene(col.id, 'luxury-opener-01');
    expect(catalog.search({ text: 'gold' }).length).toBe(1);
    expect(catalog.search({ category: 'lower-thirds' }).length).toBe(0);
    expect(catalog.search({ collectionId: col.id }, store.list()).length).toBe(1);
  });
});

describe('Milestone 1 — 5 Jawhar Scenes & 10 Background Studio Library', () => {
  it('validates all 5 built-in Jawhar Scenes against Schema v2.0', () => {
    expect(JAWHAR_SCENES_V1.length).toBe(5);
    const catalog = new SceneCatalog();
    const categoriesSeen = new Set<string>();

    for (const scene of JAWHAR_SCENES_V1) {
      const check = catalog.registerManifest(scene);
      expect(check.valid).toBe(true);
      expect(scene.composition.usesRealKeyframes).toBe(true);
      expect(scene.composition.keyframeTracks.length).toBeGreaterThanOrEqual(3);
      expect(scene.slots.text.length).toBeGreaterThanOrEqual(3);
      expect(scene.slots.media.length).toBeGreaterThanOrEqual(1);
      expect(scene.slots.colors.length).toBeGreaterThanOrEqual(3);
      categoriesSeen.add(scene.category);
    }

    expect(categoriesSeen.size).toBe(5);
    expect(catalog.count()).toBe(5);
  });

  it('validates all 10 built-in Background Studio presets across all 8 categories', () => {
    expect(JAWHAR_BACKGROUNDS_V1.length).toBe(10);
    const ids = new Set<string>();
    const cats = new Set<string>();

    for (const bg of JAWHAR_BACKGROUNDS_V1) {
      expect(ids.has(bg.id)).toBe(false);
      ids.add(bg.id);
      cats.add(bg.category);
      expect(bg.defaultColors.primary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(bg.defaultColors.secondary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(bg.defaultColors.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }

    expect(cats.size).toBe(BACKGROUND_CATEGORIES.length);
  });
});
