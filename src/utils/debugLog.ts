export type DebugLogLevel = 'info' | 'warn' | 'error';

export interface DebugLogEntry {
  id: number;
  time: string;
  level: DebugLogLevel;
  source: string;
  message: string;
}

type Listener = (entries: DebugLogEntry[]) => void;

class DebugLogger {
  private entries: DebugLogEntry[] = [];
  private listeners = new Set<Listener>();
  private nextId = 1;
  private installed = false;

  public installGlobalHandlers(): void {
    if (this.installed || typeof window === 'undefined') return;
    this.installed = true;

    window.addEventListener('error', (event) => {
      this.log(
        'error',
        'window.error',
        `${event.message}${event.filename ? ` (${event.filename.split('/').pop()}:${event.lineno})` : ''}`
      );
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason =
        event.reason instanceof Error ? event.reason.message : String(event.reason);
      this.log('error', 'unhandledrejection', reason);
    });

    this.log('info', 'app', 'Debug logger initialized');
  }

  public log(level: DebugLogLevel, source: string, message: string): void {
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    this.entries = [
      { id: this.nextId++, time, level, source, message },
      ...this.entries,
    ].slice(0, 120);
    this.emit();
  }

  public info(source: string, message: string): void {
    this.log('info', source, message);
  }

  public warn(source: string, message: string): void {
    this.log('warn', source, message);
  }

  public error(source: string, message: string): void {
    this.log('error', source, message);
  }

  public getEntries(): DebugLogEntry[] {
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

  private emit(): void {
    this.listeners.forEach((l) => l(this.entries));
  }
}

export const debugLogger = new DebugLogger();
