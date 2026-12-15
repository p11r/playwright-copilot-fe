import { Component, computed, inject, InjectionToken, OnDestroy, signal } from '@angular/core';
import {
  applyMove,
  createInitialPosition,
  isCheckmate,
  isInCheck,
  isLegalMove,
  isStalemate,
  formatMove,
  toFen,
  type Move,
  type Piece,
  type Position,
} from './chess/chess';
import {
  StockfishEngineClient,
  STOCKFISH_ELO_VALUES,
  type StockfishElo,
  type EngineClient,
  type EngineStatus,
} from './engine/engine';

export const ENGINE_CLIENT_FACTORY = new InjectionToken<() => EngineClient>(
  'ENGINE_CLIENT_FACTORY',
  {
    factory: () => () => new StockfishEngineClient(),
  },
);

interface Square {
  name: string;
  color: 'light' | 'dark';
  piece?: Piece;
}

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnDestroy {
  protected readonly position = signal<Position>(createInitialPosition());
  protected readonly squares = computed(() => this.createBoard(this.position()));
  protected readonly selectedSquare = signal<string | null>(null);
  protected readonly activeColor = computed(() => this.position().activeColor);
  protected readonly moves = signal<string[]>([]);
  protected readonly invalidMove = signal(false);
  protected readonly confirmingRestart = signal(false);
  protected readonly engineStatus = signal<EngineStatus>('loading');
  protected readonly engineResult = signal<string | null>(null);
  protected readonly engineElo = signal<StockfishElo>(1400);
  protected readonly engineEloValues = STOCKFISH_ELO_VALUES;
  private readonly engineFactory = inject(ENGINE_CLIENT_FACTORY);
  private engineClient?: EngineClient;
  private analysisVersion = 0;
  protected readonly gameStatus = computed(() => {
    const position = this.position();
    const colorLabel = position.activeColor === 'white' ? 'Weiß' : 'Schwarz';

    if (this.invalidMove()) {
      return 'Ungültiger Zug';
    }

    if (isCheckmate(position, position.activeColor)) {
      return `Schachmatt: ${colorLabel} verliert`;
    }

    if (isStalemate(position, position.activeColor)) {
      return 'Patt';
    }

    if (isInCheck(position, position.activeColor)) {
      return `Schach: ${colorLabel} am Zug`;
    }

    return `${colorLabel} am Zug`;
  });

  constructor() {
    try {
      this.engineClient = this.engineFactory();
      this.engineStatus.set(this.engineClient.status);
      this.engineClient.onStatusChange((status) => this.engineStatus.set(status));
    } catch {
      this.engineStatus.set('error');
    }
  }

  ngOnDestroy(): void {
    this.engineClient?.dispose();
  }

  private createBoard(position: Position): Square[] {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const squares: Square[] = [];

    for (let rank = 8; rank >= 1; rank -= 1) {
      for (let fileIndex = 0; fileIndex < files.length; fileIndex += 1) {
        const file = files[fileIndex];
        const name = `${file}${rank}`;
        squares.push({
          name,
          color: (fileIndex + rank) % 2 === 0 ? 'light' : 'dark',
          piece: position.pieces[name],
        });
      }
    }

    return squares;
  }

  protected selectSquare(name: string): void {
    const position = this.position();
    if (
      this.engineStatus() === 'analyzing' ||
      position.activeColor !== 'white' ||
      isCheckmate(position, position.activeColor) ||
      isStalemate(position, position.activeColor)
    ) {
      return;
    }

    const selected = this.selectedSquare();
    const square = this.squares().find((candidate) => candidate.name === name);

    if (!selected) {
      if (square?.piece?.color === this.activeColor()) {
        this.selectedSquare.set(name);
        this.invalidMove.set(false);
      }
      return;
    }

    if (selected === name) {
      this.selectedSquare.set(null);
      return;
    }

    const move: Move = { from: selected, to: name };
    if (isLegalMove(this.position(), move)) {
      const notation = formatMove(this.position(), move);
      this.analysisVersion += 1;
      this.position.update((position) => applyMove(position, move));
      this.moves.update((moves) => [...moves, notation]);
      this.selectedSquare.set(null);
      this.invalidMove.set(false);
      this.playEngineMove();
      return;
    }

    this.invalidMove.set(true);
    this.selectedSquare.set(square?.piece?.color === this.activeColor() ? name : null);
  }

  protected requestRestart(): void {
    this.confirmingRestart.set(true);
  }

  protected cancelRestart(): void {
    this.confirmingRestart.set(false);
  }

  protected confirmRestart(): void {
    this.analysisVersion += 1;
    this.engineClient?.cancel();
    this.position.set(createInitialPosition());
    this.moves.set([]);
    this.selectedSquare.set(null);
    this.invalidMove.set(false);
    this.engineResult.set(null);
    this.confirmingRestart.set(false);
  }

  protected setEngineElo(elo: StockfishElo): void {
    this.engineElo.set(elo);
    this.engineClient?.setElo(elo);
  }

  protected changeEngineElo(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (STOCKFISH_ELO_VALUES.includes(value as StockfishElo)) {
      this.setEngineElo(value as StockfishElo);
    }
  }

  protected pieceAsset(piece: Piece): string {
    const typeCode = {
      king: 'K',
      queen: 'Q',
      rook: 'R',
      bishop: 'B',
      knight: 'N',
      pawn: 'P',
    }[piece.type];
    return `pieces/cburnett/${piece.color === 'white' ? 'w' : 'b'}${typeCode}.svg`;
  }

  protected analyzePosition(): void {
    if (!this.engineClient || this.engineStatus() === 'analyzing') {
      return;
    }

    const requestVersion = ++this.analysisVersion;
    this.engineResult.set(null);
    this.engineClient
      .analyze(toFen(this.position()))
      .then((analysis) => {
        if (requestVersion !== this.analysisVersion) {
          return;
        }

        this.engineResult.set(
          analysis.bestMove ? `Bester Zug: ${analysis.bestMove}` : 'Bester Zug: keiner',
        );
      })
      .catch((error: unknown) => {
        if (requestVersion !== this.analysisVersion) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
        this.engineResult.set(`Analysefehler: ${message}`);
      });
  }

  private playEngineMove(): void {
    const client = this.engineClient;
    if (!client || this.position().activeColor !== 'black') {
      return;
    }

    const requestVersion = ++this.analysisVersion;
    client
      .analyze(toFen(this.position()))
      .then((analysis) => {
        if (requestVersion !== this.analysisVersion || this.position().activeColor !== 'black') {
          return;
        }

        const move = this.parseEngineMove(analysis.bestMove);
        if (!move || !isLegalMove(this.position(), move)) {
          this.engineStatus.set('error');
          return;
        }

        const notation = formatMove(this.position(), move);
        this.position.update((position) => applyMove(position, move));
        this.moves.update((moves) => [...moves, notation]);
        this.selectedSquare.set(null);
        this.invalidMove.set(false);
      })
      .catch(() => {
        if (requestVersion === this.analysisVersion) {
          this.engineStatus.set('error');
        }
      });
  }

  private parseEngineMove(bestMove: string | null): Move | null {
    if (!bestMove || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(bestMove)) {
      return null;
    }

    const move: Move = {
      from: bestMove.slice(0, 2),
      to: bestMove.slice(2, 4),
    };
    const promotion = bestMove[4];
    if (promotion) {
      move.promotion = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[promotion] as
        'queen' | 'rook' | 'bishop' | 'knight';
    }
    return move;
  }
}
