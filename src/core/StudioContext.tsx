import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AssetManager } from './assets/AssetManager';
import { HostBridge } from './bridge/HostBridge';
import { ErrorBus, type StudioErrorEntry } from './errors/ErrorBus';
import { HostDetector, type HostCapabilities } from './host/HostDetector';
import { createDefaultModuleRegistry, type ModuleRegistry, type StudioModuleId } from './modules/ModuleRegistry';
import { CollectionStore } from './scenes/CollectionStore';
import { JAWHAR_SCENES_V1 } from './scenes/jawharScenesLibrary';
import { SceneCatalog } from './scenes/SceneCatalog';

interface StudioContextValue {
  activeModule: StudioModuleId;
  setActiveModule: (id: StudioModuleId) => void;
  errorBus: ErrorBus;
  errors: ReadonlyArray<StudioErrorEntry>;
  hostBridge: HostBridge;
  hostDetector: HostDetector;
  capabilities: HostCapabilities | null;
  detectingHost: boolean;
  refreshHostCapabilities: () => Promise<void>;
  assetManager: AssetManager;
  moduleRegistry: ModuleRegistry;
  sceneCatalog: SceneCatalog;
  collectionStore: CollectionStore;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModule, setActiveModule] = useState<StudioModuleId>('hub');
  const [errors, setErrors] = useState<ReadonlyArray<StudioErrorEntry>>([]);
  const [capabilities, setCapabilities] = useState<HostCapabilities | null>(null);
  const [detectingHost, setDetectingHost] = useState(true);

  const services = useMemo(() => {
    const errorBus = new ErrorBus();
    const hostBridge = new HostBridge(errorBus);
    const hostDetector = new HostDetector(hostBridge);
    const moduleRegistry = createDefaultModuleRegistry();
    const sceneCatalog = new SceneCatalog();
    for (const scene of JAWHAR_SCENES_V1) {
      const check = sceneCatalog.registerManifest(scene);
      if (!check.valid) {
        errorBus.capture({
          code: 'ERR_SCENE_MANIFEST_INVALID',
          source: 'SceneCatalog',
          severity: 'error',
          message: `Built-in scene "${scene.id}" failed schema validation.`,
          context: { issues: check.issues },
        });
      }
    }
    const collectionStore = new CollectionStore();
    return { errorBus, hostBridge, hostDetector, moduleRegistry, sceneCatalog, collectionStore };
  }, []);

  const assetManager = useMemo(() => {
    return new AssetManager(
      capabilities?.cepExtensionPath ?? null,
      capabilities?.userDataPath ?? null
    );
  }, [capabilities?.cepExtensionPath, capabilities?.userDataPath]);

  const refreshHostCapabilities = async () => {
    setDetectingHost(true);
    try {
      const detected = await services.hostDetector.detect();
      setCapabilities(detected);
      services.errorBus.capture({
        code: 'HOST_DETECTED',
        source: 'HostDetector',
        severity: 'info',
        message: detected.cepConnected
          ? `Connected to ${detected.hostReleaseYear ?? detected.hostApp} (${detected.hostVersionRaw})`
          : 'Running in Standalone Browser Preview Mode (After Effects host not attached).',
      });
    } catch (err) {
      services.errorBus.capture({
        code: 'ERR_HOST_DETECTION',
        source: 'HostDetector',
        severity: 'error',
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setDetectingHost(false);
    }
  };

  useEffect(() => {
    const unsubscribe = services.errorBus.subscribe(setErrors);
    void refreshHostCapabilities();
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: StudioContextValue = {
    activeModule,
    setActiveModule,
    errorBus: services.errorBus,
    errors,
    hostBridge: services.hostBridge,
    hostDetector: services.hostDetector,
    capabilities,
    detectingHost,
    refreshHostCapabilities,
    assetManager,
    moduleRegistry: services.moduleRegistry,
    sceneCatalog: services.sceneCatalog,
    collectionStore: services.collectionStore,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
