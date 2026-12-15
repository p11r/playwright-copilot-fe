import {
  FakeEngineClient,
  StockfishEngineClient,
  parseUciLine,
  resolveStockfishWorkerUrl,
  type WorkerLike,
} from './engine';

class FakeWorker implements WorkerLike {
  readonly commands: string[] = [];
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;

  postMessage(message: string): void {
    this.commands.push(message);
  }

  terminate(): void {}

  emit(line: string): void {
    this.onmessage?.({ data: line });
  }
}

describe('stockfish engine adapter', () => {
  it('resolves the worker below the configured application base path', () => {
    expect(resolveStockfishWorkerUrl('https://p11r.github.io/playwright-copilot-fe/')).toBe(
      'https://p11r.github.io/playwright-copilot-fe/stockfish/stockfish-19-lite-single.js',
    );
  });

  it('provides a deterministic fake analysis adapter', async () => {
    const client = new FakeEngineClient({ bestMove: 'e2e4' });

    expect(client.status).toBe('ready');
    await expect(client.analyze('initial-position')).resolves.toEqual({
      bestMove: 'e2e4',
    });
  });

  it('parses UCI readiness, evaluation, and best move messages', () => {
    expect(parseUciLine('uciok')).toEqual({ type: 'uciok' });
    expect(parseUciLine('readyok')).toEqual({ type: 'readyok' });
    expect(parseUciLine('info depth 12 score cp 34 pv e2e4 e7e5')).toEqual({
      type: 'info',
      score: { kind: 'cp', value: 34 },
      principalVariation: ['e2e4', 'e7e5'],
    });
    expect(parseUciLine('bestmove e2e4')).toEqual({
      type: 'bestmove',
      bestMove: 'e2e4',
    });
  });

  it('transitions to ready and resolves a FEN analysis', async () => {
    const worker = new FakeWorker();
    const client = new StockfishEngineClient(() => worker);

    expect(client.status).toBe('loading');
    expect(worker.commands).toEqual(['uci']);

    worker.emit('uciok');
    worker.emit('readyok');
    expect(client.status).toBe('ready');

    const analysis = client.analyze('8/8/8/8/8/8/4K3/7k w - - 0 1', 8);
    expect(worker.commands).toEqual([
      'uci',
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 1400',
      'isready',
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 1400',
      'position fen 8/8/8/8/8/8/4K3/7k w - - 0 1',
      'go depth 8',
    ]);

    worker.emit('info depth 8 score cp 18 pv e2e3');
    worker.emit('bestmove e2e3');

    await expect(analysis).resolves.toEqual({
      bestMove: 'e2e3',
      score: { kind: 'cp', value: 18 },
      principalVariation: ['e2e3'],
    });
  });

  it('applies a changed ELO through UCI options', () => {
    const worker = new FakeWorker();
    const client = new StockfishEngineClient(() => worker);
    worker.emit('uciok');
    worker.emit('readyok');

    client.setElo(1800);

    expect(worker.commands.slice(-2)).toEqual([
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 1800',
    ]);
  });

  it('cancels stale analysis when a newer position is analyzed', async () => {
    const worker = new FakeWorker();
    const client = new StockfishEngineClient(() => worker);
    worker.emit('uciok');
    worker.emit('readyok');

    const first = client.analyze('position-one');
    const second = client.analyze('position-two');

    await expect(first).rejects.toThrow('Analysis superseded');
    expect(worker.commands).toContain('stop');

    worker.emit('bestmove e7e5');
    await expect(second).resolves.toEqual({
      bestMove: 'e7e5',
    });
  });
});
