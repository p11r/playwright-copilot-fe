export type EngineStatus = 'loading' | 'ready' | 'analyzing' | 'cancelled' | 'error';

export type EngineScore =
  | { kind: 'cp'; value: number }
  | { kind: 'mate'; value: number };

export interface EngineAnalysis {
  bestMove: string | null;
  score?: EngineScore;
  principalVariation?: string[];
}

export interface EngineClient {
  readonly status: EngineStatus;
  onStatusChange(listener: (status: EngineStatus) => void): () => void;
  analyze(fen: string, depth?: number): Promise<EngineAnalysis>;
  cancel(): void;
  dispose(): void;
}

const STOCKFISH_WORKER_PATH = 'stockfish/stockfish-19-lite-single.js';

export function resolveStockfishWorkerUrl(baseUrl: string): string {
  return new URL(STOCKFISH_WORKER_PATH, baseUrl).toString();
}

export interface WorkerLike {
  onmessage: ((event: { data: string }) => void) | null;
  onerror: ((event: { message: string }) => void) | null;
  postMessage(message: string): void;
  terminate(): void;
}

export type UciMessage =
  | { type: 'uciok' }
  | { type: 'readyok' }
  | { type: 'info'; score?: EngineScore; principalVariation?: string[] }
  | { type: 'bestmove'; bestMove: string | null }
  | { type: 'unknown'; line: string };

export function parseUciLine(line: string): UciMessage {
  const trimmed = line.trim();
  if (trimmed === 'uciok') {
    return { type: 'uciok' };
  }
  if (trimmed === 'readyok') {
    return { type: 'readyok' };
  }

  const bestMove = /^bestmove\s+(\S+|none)/.exec(trimmed);
  if (bestMove) {
    return { type: 'bestmove', bestMove: bestMove[1] === 'none' ? null : bestMove[1] };
  }

  if (trimmed.startsWith('info ')) {
    const score = parseScore(trimmed);
    const pvMatch = /\spv\s+(.+)$/.exec(trimmed);
    return {
      type: 'info',
      score,
      principalVariation: pvMatch?.[1].trim().split(/\s+/),
    };
  }

  return { type: 'unknown', line: trimmed };
}

function parseScore(line: string): EngineScore | undefined {
  const scoreMatch = /\sscore\s+(cp|mate)\s+(-?\d+)/.exec(line);
  if (!scoreMatch) {
    return undefined;
  }

  return {
    kind: scoreMatch[1] as 'cp' | 'mate',
    value: Number(scoreMatch[2]),
  };
}

export class StockfishEngineClient implements EngineClient {
  private readonly worker: WorkerLike;
  private currentStatus: EngineStatus = 'loading';
  private pending:
    | {
        resolve: (analysis: EngineAnalysis) => void;
        reject: (error: Error) => void;
        analysis: EngineAnalysis;
      }
    | undefined;
  private statusListeners = new Set<(status: EngineStatus) => void>();

  constructor(
    workerFactory: () => WorkerLike = () =>
      new Worker(resolveStockfishWorkerUrl(document.baseURI)) as unknown as WorkerLike,
  ) {
    try {
      this.worker = workerFactory();
      this.worker.onmessage = (event) => this.handleMessage(event.data);
      this.worker.onerror = (event) => {
        this.rejectPending(new Error(event.message || 'Stockfish worker failed'));
        this.setStatus('error');
      };
      this.worker.postMessage('uci');
    } catch (error) {
      this.worker = {
        onmessage: null,
        onerror: null,
        postMessage: () => {},
        terminate: () => {},
      };
      this.setStatus('error');
      throw error;
    }
  }

  get status(): EngineStatus {
    return this.currentStatus;
  }

  onStatusChange(listener: (status: EngineStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  analyze(fen: string, depth = 12): Promise<EngineAnalysis> {
    if (
      this.currentStatus !== 'ready' &&
      this.currentStatus !== 'cancelled' &&
      this.currentStatus !== 'analyzing'
    ) {
      return Promise.reject(new Error(`Engine is not ready: ${this.currentStatus}`));
    }

    if (this.currentStatus === 'analyzing') {
      this.worker.postMessage('stop');
    }
    this.rejectPending(new Error('Analysis superseded'));
    const analysis: EngineAnalysis = { bestMove: null };
    const promise = new Promise<EngineAnalysis>((resolve, reject) => {
      this.pending = { resolve, reject, analysis };
    });

    this.setStatus('analyzing');
    this.worker.postMessage(`position fen ${fen}`);
    this.worker.postMessage(`go depth ${depth}`);
    return promise;
  }

  cancel(): void {
    if (this.currentStatus !== 'analyzing') {
      return;
    }

    this.worker.postMessage('stop');
    this.rejectPending(new Error('Analysis cancelled'));
    this.setStatus('cancelled');
  }

  dispose(): void {
    this.rejectPending(new Error('Engine disposed'));
    this.worker.terminate();
    this.statusListeners.clear();
  }

  private handleMessage(line: string): void {
    const message = parseUciLine(line);
    if (message.type === 'uciok') {
      this.worker.postMessage('isready');
      return;
    }
    if (message.type === 'readyok') {
      this.setStatus('ready');
      return;
    }
    if (message.type === 'info' && this.pending) {
      this.pending.analysis.score = message.score;
      this.pending.analysis.principalVariation = message.principalVariation;
      return;
    }
    if (message.type === 'bestmove' && this.pending) {
      this.pending.analysis.bestMove = message.bestMove;
      const pending = this.pending;
      this.pending = undefined;
      pending.resolve(pending.analysis);
      this.setStatus('ready');
    }
  }

  private rejectPending(error: Error): void {
    if (!this.pending) {
      return;
    }

    const pending = this.pending;
    this.pending = undefined;
    pending.reject(error);
  }

  private setStatus(status: EngineStatus): void {
    this.currentStatus = status;
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }
}

export class FakeEngineClient implements EngineClient {
  readonly status: EngineStatus = 'ready';
  private statusListeners = new Set<(status: EngineStatus) => void>();

  constructor(private readonly result: EngineAnalysis = { bestMove: null }) {}

  onStatusChange(listener: (status: EngineStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  analyze(_fen: string, _depth = 12): Promise<EngineAnalysis> {
    return Promise.resolve({ ...this.result });
  }

  cancel(): void {}

  dispose(): void {
    this.statusListeners.clear();
  }
}
