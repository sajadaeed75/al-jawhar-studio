import { SYSTEM_PATH } from '../bridge/CSInterface';
import type { HostBridge, HostInfoPayload } from '../bridge/HostBridge';

export interface HostCapabilities {
  runtime: 'cep' | 'browser-preview';
  cepConnected: boolean;
  hostApp: string;
  hostVersionRaw: string | null;
  hostReleaseYear: string | null;
  isSupportedAeVersion: boolean;
  cepExtensionPath: string | null;
  userDataPath: string | null;
  nodeAvailable: boolean;
  nodeVersion: string | null;
  webAudioSupported: boolean;
  wasmSupported: boolean;
  platform: string;
  extendScriptInfo: HostInfoPayload | null;
}

export function mapAeVersionToReleaseYear(versionStr: string | null): string | null {
  if (!versionStr) return null;
  const major = parseInt(versionStr.split('.')[0], 10);
  if (Number.isNaN(major)) return null;
  if (major === 22) return 'After Effects 2022';
  if (major === 23) return 'After Effects 2023';
  if (major === 24) return 'After Effects 2024';
  if (major === 25) return 'After Effects 2025';
  if (major >= 26) return `After Effects ${2000 + major}`;
  return `After Effects v${major} (Legacy)`;
}

export function isAeVersionSupported(versionStr: string | null): boolean {
  if (!versionStr) return false;
  const major = parseInt(versionStr.split('.')[0], 10);
  return !Number.isNaN(major) && major >= 22;
}

export class HostDetector {
  private readonly bridge: HostBridge;

  constructor(bridge: HostBridge) {
    this.bridge = bridge;
  }

  public async detect(): Promise<HostCapabilities> {
    const adapter = this.bridge.getAdapter();
    const cepConnected = adapter.isCepRuntime();
    const hostEnv = adapter.getHostEnvironment();

    const winWithNode = window as unknown as {
      process?: { versions?: { node?: string }; platform?: string };
    };
    const nodeVersion = winWithNode.process?.versions?.node ?? null;

    let extendScriptInfo: HostInfoPayload | null = null;
    if (cepConnected) {
      const res = await this.bridge.call<HostInfoPayload>('getHostInfo');
      if (res.ok && res.data) {
        extendScriptInfo = res.data;
      }
    }

    const versionRaw = extendScriptInfo?.version ?? hostEnv?.appVersion ?? null;
    const webAudioSupported =
      typeof window !== 'undefined' &&
      (typeof window.AudioContext !== 'undefined' ||
        typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined');
    const wasmSupported = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';

    return {
      runtime: cepConnected ? 'cep' : 'browser-preview',
      cepConnected,
      hostApp: extendScriptInfo?.appName ?? hostEnv?.appName ?? 'Standalone Browser Preview',
      hostVersionRaw: versionRaw,
      hostReleaseYear: mapAeVersionToReleaseYear(versionRaw),
      isSupportedAeVersion: cepConnected ? isAeVersionSupported(versionRaw) : false,
      cepExtensionPath: adapter.getSystemPath(SYSTEM_PATH.EXTENSION),
      userDataPath: adapter.getSystemPath(SYSTEM_PATH.USER_DATA),
      nodeAvailable: nodeVersion !== null,
      nodeVersion,
      webAudioSupported,
      wasmSupported,
      platform: winWithNode.process?.platform ?? navigator.platform ?? 'unknown',
      extendScriptInfo,
    };
  }
}
