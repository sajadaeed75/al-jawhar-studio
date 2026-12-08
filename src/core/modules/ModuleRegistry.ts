export type StudioModuleId =
  | 'hub'
  | 'scenes'
  | 'audio'
  | 'cutout'
  | 'backgrounds'
  | 'vfx'
  | 'ai'
  | 'diagnostics';

export type ModuleStatus = 'active' | 'architecture-ready' | 'planned';

export interface StudioModuleDefinition {
  id: StudioModuleId;
  name: string;
  subtitle: string;
  phase: string;
  status: ModuleStatus;
  capabilitiesRequired: string[];
  bridgeNamespaces: string[];
  description: string;
}

export class ModuleRegistry {
  private readonly modules = new Map<StudioModuleId, StudioModuleDefinition>();

  public register(definition: StudioModuleDefinition): void {
    if (this.modules.has(definition.id)) {
      throw new Error(`Duplicate module registration: "${definition.id}"`);
    }
    this.modules.set(definition.id, definition);
  }

  public get(id: StudioModuleId): StudioModuleDefinition | undefined {
    return this.modules.get(id);
  }

  public list(): StudioModuleDefinition[] {
    return Array.from(this.modules.values());
  }

  public countByStatus(): Record<ModuleStatus, number> {
    const counts: Record<ModuleStatus, number> = {
      active: 0,
      'architecture-ready': 0,
      planned: 0,
    };
    for (const mod of this.modules.values()) {
      counts[mod.status] += 1;
    }
    return counts;
  }
}

export function createDefaultModuleRegistry(): ModuleRegistry {
  const registry = new ModuleRegistry();

  registry.register({
    id: 'hub',
    name: 'Studio Hub',
    subtitle: 'Host telemetry & system overview',
    phase: 'Phase 1',
    status: 'active',
    capabilitiesRequired: ['HostBridge', 'HostDetector'],
    bridgeNamespaces: ['ping', 'getHostInfo', 'getActiveProjectSummary'],
    description:
      'Central command surface verifying After Effects host compatibility, CEP runtime health, and registered studio modules.',
  });

  registry.register({
    id: 'scenes',
    name: 'Jawhar Scenes',
    subtitle: '5 native editable AE commercial scenes',
    phase: 'Milestone 1',
    status: 'active',
    capabilitiesRequired: ['ExtendScript', 'AssetManager', 'SceneCatalog', 'CollectionStore'],
    bridgeNamespaces: ['inspectActiveComp', 'buildJawharScene', 'updateActiveSceneControls', 'pickMediaFile'],
    description:
      'Signature feature: native editable After Effects compositions with real keyframes, organized layers, replaceable text/media slots, and color/effect controls.',
  });

  registry.register({
    id: 'audio',
    name: 'Audio Studio',
    subtitle: 'Silence cutter & audio enhancement',
    phase: 'Phase 3',
    status: 'planned',
    capabilitiesRequired: ['CEP Node.js', 'FFmpeg Sidecar', 'Web Audio API'],
    bridgeNamespaces: [],
    description:
      'Precision audio trimming, LUFS normalization, EQ/dynamics enhancement, and waveform preview before importing stems into AE compositions.',
  });

  registry.register({
    id: 'cutout',
    name: 'Cutout Lab',
    subtitle: 'Local alpha matting & subject isolation',
    phase: 'Phase 4',
    status: 'planned',
    capabilitiesRequired: ['CEP Node.js', 'ONNX Runtime / Sidecar'],
    bridgeNamespaces: [],
    description:
      'Offline neural subject segmentation outputting clean 32-bit RGBA mattes directly into the active After Effects project.',
  });

  registry.register({
    id: 'backgrounds',
    name: 'Background Studio',
    subtitle: '10 native editable AE backgrounds',
    phase: 'Milestone 1',
    status: 'active',
    capabilitiesRequired: ['AssetManager', 'ExtendScript'],
    bridgeNamespaces: ['buildBackground'],
    description:
      'Original gradient, luxury dark, abstract, glow, dust, smoke, geometric, and tech backgrounds built with native AE layers, shapes, masks, and effects.',
  });

  registry.register({
    id: 'vfx',
    name: 'VFX & Look',
    subtitle: 'Presets, glow & finishing stacks',
    phase: 'Phase 6',
    status: 'planned',
    capabilitiesRequired: ['ExtendScript'],
    bridgeNamespaces: [],
    description:
      'Modular visual effects chains, adjustment stacks, and color finishing presets built on native After Effects effects.',
  });

  registry.register({
    id: 'ai',
    name: 'AI Studio',
    subtitle: 'Optional opt-in generation (BYOK)',
    phase: 'Phase 7',
    status: 'planned',
    capabilitiesRequired: ['Explicit User Key / Local Endpoint'],
    bridgeNamespaces: [],
    description:
      'Strictly optional generative asset adapter. Disabled by default with zero automatic external or paid API calls.',
  });

  registry.register({
    id: 'diagnostics',
    name: 'Diagnostics',
    subtitle: 'Bridge latency, errors & asset roots',
    phase: 'Phase 1',
    status: 'active',
    capabilitiesRequired: ['ErrorBus', 'HostBridge', 'AssetManager'],
    bridgeNamespaces: ['ping', 'getHostInfo'],
    description:
      'Live ExtendScript ping/latency verification, centralized error log inspector, and canonical asset storage map.',
  });

  return registry;
}
