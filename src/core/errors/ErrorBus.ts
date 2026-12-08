export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface StudioErrorEntry {
  id: string;
  timestamp: string;
  code: string;
  source: string;
  severity: ErrorSeverity;
  message: string;
  context?: Record<string, unknown>;
}

export interface ErrorCaptureInput {
  code: string;
  source: string;
  severity: ErrorSeverity;
  message: string;
  context?: Record<string, unknown>;
}

type Listener = (entries: ReadonlyArray<StudioErrorEntry>) => void;

const MAX_LOG_ENTRIES = 200;

export class ErrorBus {
  private entries: StudioErrorEntry[] = [];
  private listeners = new Set<Listener>();
  private counter = 0;

  public capture(input: ErrorCaptureInput): StudioErrorEntry {
    this.counter += 1;
    const entry: StudioErrorEntry = {
      id: `err_${Date.now()}_${this.counter}`,
      timestamp: new Date().toISOString(),
      code: input.code,
      source: input.source,
      severity: input.severity,
      message: input.message,
      context: input.context,
    };

    this.entries = [entry, ...this.entries].slice(0, MAX_LOG_ENTRIES);
    this.emit();
    return entry;
  }

  public getEntries(): ReadonlyArray<StudioErrorEntry> {
    return this.entries;
  }

  public clear(): void {
    this.entries = [];
    this.emit();
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.entries);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public exportDiagnosticReport(extraMeta: Record<string, unknown> = {}): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        product: 'AL-JAWHAR Studio',
        count: this.entries.length,
        meta: extraMeta,
        entries: this.entries,
      },
      null,
      2
    );
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.entries);
    }
  }
}
