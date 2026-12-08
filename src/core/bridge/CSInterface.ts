/**
 * Native Adobe CEP runtime bridge wrapper.
 * Works inside Adobe After Effects CEP (CSXS 11/12) and safely degrades
 * when loaded in a standalone browser for UI development/preview.
 */

export interface CEPHostEnvironment {
  appName: string;
  appVersion: string;
  appLocale: string;
  isAppOnline: boolean;
  appId: string;
  appSkinInfo?: {
    panelBackgroundColor?: {
      color?: { red: number; green: number; blue: number; alpha: number };
    };
  };
}

interface AdobeCepGlobal {
  evalScript: (script: string, callback?: (result: string) => void) => void;
  getHostEnvironment: () => string;
  getSystemPath: (pathType: string) => string;
  getExtensionId: () => string;
}

declare global {
  interface Window {
    __adobe_cep__?: AdobeCepGlobal;
  }
}

export const SYSTEM_PATH = {
  USER_DATA: 'userData',
  COMMON_FILES: 'commonFiles',
  MY_DOCUMENTS: 'myDocuments',
  EXTENSION: 'extension',
  HOST_APPLICATION: 'hostApplication',
} as const;

export class CSInterfaceAdapter {
  public isCepRuntime(): boolean {
    return typeof window !== 'undefined' && typeof window.__adobe_cep__ !== 'undefined';
  }

  public getHostEnvironment(): CEPHostEnvironment | null {
    if (!this.isCepRuntime()) return null;
    try {
      const raw = window.__adobe_cep__!.getHostEnvironment();
      return JSON.parse(raw) as CEPHostEnvironment;
    } catch {
      return null;
    }
  }

  public getSystemPath(pathType: string): string | null {
    if (!this.isCepRuntime()) return null;
    try {
      return window.__adobe_cep__!.getSystemPath(pathType);
    } catch {
      return null;
    }
  }

  public getExtensionId(): string {
    if (!this.isCepRuntime()) return 'com.aljawhar.studio.preview';
    try {
      return window.__adobe_cep__!.getExtensionId();
    } catch {
      return 'com.aljawhar.studio.panel';
    }
  }

  public evalScript(script: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.isCepRuntime()) {
        reject(new Error('CEP runtime (__adobe_cep__) is not available in browser preview mode.'));
        return;
      }
      try {
        window.__adobe_cep__!.evalScript(script, (result: string) => {
          resolve(result);
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }
}
