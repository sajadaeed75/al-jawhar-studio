import { CSInterfaceAdapter } from './CSInterface';
import type { ErrorBus } from '../errors/ErrorBus';

export interface BridgeErrorDetail {
  code: string;
  message: string;
  line: number | null;
}

export interface BridgeEnvelope<T = unknown> {
  ok: boolean;
  data: T | null;
  error: BridgeErrorDetail | null;
  meta: {
    requestId: string;
    action: string;
    durationMs: number;
    runtime: 'cep' | 'browser-preview';
  };
}

export interface HostInfoPayload {
  appName: string;
  version: string;
  buildName: string;
  buildNumber: number;
  isoLanguage: string;
  os: string;
  projectOpen: boolean;
  projectFile: string | null;
  numItems: number;
  effectsCount: number;
}

export interface ActiveProjectSummary {
  hasProject: boolean;
  file: string | null;
  numItems: number;
  activeCompName: string | null;
}

export interface CompLayerSummary {
  index: number;
  name: string;
  kind: string;
  enabled: boolean;
  locked: boolean;
  inPoint: number;
  outPoint: number;
  effects: Array<{ name: string; matchName: string; enabled: boolean }>;
}

export interface ActiveCompInspection {
  hasActiveComp: boolean;
  comp: {
    name: string;
    width: number;
    height: number;
    frameRate: number;
    duration: number;
    numLayers: number;
    truncated: boolean;
    layers: CompLayerSummary[];
  } | null;
}

interface QueuedTask<T> {
  id: string;
  action: string;
  payload: unknown;
  timeoutMs: number;
  resolve: (value: BridgeEnvelope<T>) => void;
}

const DEFAULT_TIMEOUT_MS = 8000;

export class HostBridge {
  private readonly cs: CSInterfaceAdapter;
  private readonly errorBus: ErrorBus;
  private queue: Array<QueuedTask<unknown>> = [];
  private processing = false;
  private seq = 0;

  constructor(errorBus: ErrorBus, cs = new CSInterfaceAdapter()) {
    this.errorBus = errorBus;
    this.cs = cs;
  }

  public isConnectedToAfterEffects(): boolean {
    return this.cs.isCepRuntime();
  }

  public getAdapter(): CSInterfaceAdapter {
    return this.cs;
  }

  public getQueueDepth(): number {
    return this.queue.length;
  }

  /**
   * Serializes every ExtendScript call through a FIFO queue so concurrent
   * UI operations cannot collide inside After Effects' single-threaded JS engine.
   */
  public call<T = unknown>(
    action: string,
    payload: Record<string, unknown> = {},
    timeoutMs = DEFAULT_TIMEOUT_MS
  ): Promise<BridgeEnvelope<T>> {
    this.seq += 1;
    const requestId = `req_${Date.now()}_${this.seq}`;

    return new Promise((resolve) => {
      this.queue.push({
        id: requestId,
        action,
        payload,
        timeoutMs,
        resolve: resolve as (value: BridgeEnvelope<unknown>) => void,
      });
      void this.drain();
    });
  }

  private async drain(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const task = this.queue.shift()!;
      const result = await this.executeTask(task);
      task.resolve(result);
    }

    this.processing = false;
  }

  private async executeTask(task: QueuedTask<unknown>): Promise<BridgeEnvelope<unknown>> {
    const start = performance.now();

    if (!this.cs.isCepRuntime()) {
      const durationMs = Math.round(performance.now() - start);
      const envelope: BridgeEnvelope<unknown> = {
        ok: false,
        data: null,
        error: {
          code: 'ERR_HOST_UNAVAILABLE',
          message:
            'After Effects CEP host is not attached (running in standalone browser preview). Load AL-JAWHAR inside After Effects 2022+ to execute live ExtendScript actions.',
          line: null,
        },
        meta: {
          requestId: task.id,
          action: task.action,
          durationMs,
          runtime: 'browser-preview',
        },
      };
      this.errorBus.capture({
        code: 'ERR_HOST_UNAVAILABLE',
        source: 'HostBridge',
        severity: 'warning',
        message: `Skipped "${task.action}" — CEP host not attached.`,
        context: { requestId: task.id },
      });
      return envelope;
    }

    const escapedAction = JSON.stringify(task.action);
    const escapedPayload = JSON.stringify(JSON.stringify(task.payload ?? {}));
    const script = `ALJAWHAR.dispatch(${escapedAction}, ${escapedPayload})`;

    try {
      const raw = await this.withTimeout(this.cs.evalScript(script), task.timeoutMs, task.action);
      const durationMs = Math.round(performance.now() - start);

      if (!raw || raw === 'EvalScript error.') {
        const errDetail: BridgeErrorDetail = {
          code: 'ERR_EVALSCRIPT_FAILED',
          message: raw || 'Empty response from After Effects ExtendScript engine.',
          line: null,
        };
        this.errorBus.capture({
          code: errDetail.code,
          source: 'ExtendScript',
          severity: 'error',
          message: errDetail.message,
          context: { action: task.action, requestId: task.id },
        });
        return {
          ok: false,
          data: null,
          error: errDetail,
          meta: { requestId: task.id, action: task.action, durationMs, runtime: 'cep' },
        };
      }

      const parsed = JSON.parse(raw) as {
        ok: boolean;
        data: unknown;
        error: BridgeErrorDetail | null;
      };

      if (!parsed.ok && parsed.error) {
        this.errorBus.capture({
          code: parsed.error.code,
          source: 'ExtendScript',
          severity: 'error',
          message: parsed.error.message,
          context: { action: task.action, line: parsed.error.line, requestId: task.id },
        });
      }

      return {
        ok: parsed.ok,
        data: parsed.data,
        error: parsed.error,
        meta: { requestId: task.id, action: task.action, durationMs, runtime: 'cep' },
      };
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      const message = err instanceof Error ? err.message : String(err);
      const isTimeout = message.includes('timed out');
      const code = isTimeout ? 'ERR_BRIDGE_TIMEOUT' : 'ERR_BRIDGE_PARSE';

      this.errorBus.capture({
        code,
        source: 'HostBridge',
        severity: 'error',
        message,
        context: { action: task.action, requestId: task.id },
      });

      return {
        ok: false,
        data: null,
        error: { code, message, line: null },
        meta: { requestId: task.id, action: task.action, durationMs, runtime: 'cep' },
      };
    }
  }

  private withTimeout<T>(promise: Promise<T>, ms: number, action: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`HostBridge action "${action}" timed out after ${ms}ms`));
      }, ms);
      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }
}
