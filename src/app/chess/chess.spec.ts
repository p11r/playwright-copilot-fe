import {
  applyMove,
  createInitialPosition,
  isInCheck,
  isCheckmate,
  isLegalMove,
  isStalemate,
  isSquareAttacked,
  fromFen,
  formatMove,
  toFen,
  type Move,
  type Position,
} from './chess';

describe('chess domain', () => {
  it('allows a white pawn to move one or two squares from its starting rank', () => {
    const position = createInitialPosition();

    expect(isLegalMove(position, { from: 'e2', to: 'e3' })).toBe(true);
    expect(isLegalMove(position, { from: 'e2', to: 'e4' })).toBe(true);
  });

  it('rejects a pawn move through an occupied square', () => {
    const position = createInitialPosition();
    const blockedPosition = {
      ...position,
      pieces: { ...position.pieces, e3: position.pieces['e7'] },
    };

    expect(isLegalMove(blockedPosition, { from: 'e2', to: 'e4' })).toBe(false);
  });

  it('applies a legal move and changes the side to move', () => {
    const position = createInitialPosition();
    const move: Move = { from: 'e2', to: 'e4' };

    const nextPosition = applyMove(position, move);

    expect(nextPosition.pieces['e2']).toBeUndefined();
    expect(nextPosition.pieces['e4']).toEqual(position.pieces['e2']);
    expect(nextPosition.activeColor).toBe('black');
  });

  it('rejects a move when it is not the active side’s turn', () => {
    const position = { ...createInitialPosition(), activeColor: 'black' as const };

    expect(isLegalMove(position, { from: 'e2', to: 'e4' })).toBe(false);
  });

  it('allows a pawn to capture an opposing piece diagonally', () => {
    const initial = createInitialPosition();
    const position: Position = {
      ...initial,
      pieces: {
        ...initial.pieces,
        d5: initial.pieces['d7'],
      },
    };

    expect(isLegalMove(position, { from: 'e2', to: 'd3' })).toBe(false);
    expect(
      isLegalMove(
        { ...position, pieces: { ...position.pieces, e4: position.pieces['e2'] }, activeColor: 'white' },
        { from: 'e4', to: 'd5' },
      ),
    ).toBe(true);
  });

  it('formats captures distinctly from quiet moves', () => {
    const position = createInitialPosition();
    const afterAdvance = applyMove(position, { from: 'e2', to: 'e4' });
    const capturePosition: Position = {
      ...afterAdvance,
      pieces: {
        ...afterAdvance.pieces,
        d5: afterAdvance.pieces['d7'],
        d7: undefined,
      },
      activeColor: 'white',
    };

    expect(formatMove(position, { from: 'e2', to: 'e4' })).toBe('e4');
    expect(formatMove(capturePosition, { from: 'e4', to: 'd5' })).toBe('exd5');
  });

  it('allows knight moves and rejects a blocked rook move', () => {
    const position = createInitialPosition();

    expect(isLegalMove(position, { from: 'b1', to: 'c3' })).toBe(true);
    expect(isLegalMove(position, { from: 'a1', to: 'a3' })).toBe(false);
  });

  it('detects sliding, knight, and pawn attacks', () => {
    const position: Position = {
      pieces: {
        e4: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
        e8: { color: 'black', type: 'rook', symbol: '♜', label: 'schwarzer Turm' },
        c3: { color: 'black', type: 'knight', symbol: '♞', label: 'schwarzer Springer' },
        d5: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
      },
      activeColor: 'white',
    };

    expect(isSquareAttacked(position, 'e4', 'black')).toBe(true);
    expect(isSquareAttacked(position, 'e4', 'white')).toBe(false);
    expect(isSquareAttacked(position, 'b5', 'black')).toBe(true);
    expect(isSquareAttacked(position, 'e4', 'black')).toBe(true);
  });

  it('detects when a king is in check', () => {
    const position: Position = {
      pieces: {
        e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
        e8: { color: 'black', type: 'rook', symbol: '♜', label: 'schwarzer Turm' },
      },
      activeColor: 'white',
    };

    expect(isInCheck(position, 'white')).toBe(true);
    expect(isInCheck(position, 'black')).toBe(false);
  });

  it('rejects a move that leaves the moving side king in check', () => {
    const position: Position = {
      pieces: {
        e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
        e2: { color: 'white', type: 'rook', symbol: '♖', label: 'weißer Turm' },
        e8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
        e7: { color: 'black', type: 'rook', symbol: '♜', label: 'schwarzer Turm' },
      },
      activeColor: 'white',
    };

    expect(isLegalMove(position, { from: 'e2', to: 'd2' })).toBe(false);
  });

  it('detects checkmate and stalemate', () => {
    const checkmate: Position = {
      pieces: {
        h8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
        g7: { color: 'white', type: 'queen', symbol: '♕', label: 'weiße Dame' },
        f6: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
      },
      activeColor: 'black',
    };
    const stalemate: Position = {
      pieces: {
        h8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
        f7: { color: 'white', type: 'queen', symbol: '♕', label: 'weiße Dame' },
        f6: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
      },
      activeColor: 'black',
    };

    expect(isCheckmate(checkmate, 'black')).toBe(true);
    expect(isStalemate(checkmate, 'black')).toBe(false);
    expect(isCheckmate(stalemate, 'black')).toBe(false);
    expect(isStalemate(stalemate, 'black')).toBe(true);
  });

  it('allows and applies king-side castling', () => {
    const position: Position = {
      pieces: {
        e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
        h1: { color: 'white', type: 'rook', symbol: '♖', label: 'weißer Turm' },
        e8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
      },
      activeColor: 'white',
      castling: {
        whiteKingSide: true,
        whiteQueenSide: false,
        blackKingSide: false,
        blackQueenSide: false,
      },
    };

    expect(isLegalMove(position, { from: 'e1', to: 'g1' })).toBe(true);
    const nextPosition = applyMove(position, { from: 'e1', to: 'g1' });

    expect(nextPosition.pieces['g1']?.type).toBe('king');
    expect(nextPosition.pieces['f1']?.type).toBe('rook');
    expect(nextPosition.castling?.whiteKingSide).toBe(false);
  });

  it('allows and applies en passant', () => {
    const position: Position = {
      pieces: {
        e5: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
        d5: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
        e8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
        e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
      },
      activeColor: 'white',
      enPassantTarget: 'd6',
    };

    expect(isLegalMove(position, { from: 'e5', to: 'd6' })).toBe(true);
    const nextPosition = applyMove(position, { from: 'e5', to: 'd6' });

    expect(nextPosition.pieces['d6']?.color).toBe('white');
    expect(nextPosition.pieces['d5']).toBeUndefined();
  });

  it('promotes a pawn when it reaches the back rank', () => {
    const position: Position = {
      pieces: {
        a7: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
        e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
        e8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
      },
      activeColor: 'white',
    };

    expect(isLegalMove(position, { from: 'a7', to: 'a8', promotion: 'knight' })).toBe(true);
    const nextPosition = applyMove(position, { from: 'a7', to: 'a8', promotion: 'knight' });

    expect(nextPosition.pieces['a8']?.type).toBe('knight');
    expect(nextPosition.pieces['a8']?.color).toBe('white');
  });

  it('serializes the initial position as standard FEN', () => {
    expect(toFen(createInitialPosition())).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    );
  });

  it('parses and round-trips FEN state', () => {
    const fen = 'r3k2r/ppp2ppp/2nppn2/8/4P3/2N2N2/PPPP1PPP/R3K2R b KQkq e3 4 7';

    expect(toFen(fromFen(fen))).toBe(fen);
  });

  it('updates FEN counters and en passant after a move', () => {
    const nextPosition = applyMove(createInitialPosition(), { from: 'e2', to: 'e4' });

    expect(toFen(nextPosition)).toBe(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
    );
  });

  it('rejects malformed FEN input', () => {
    expect(() => fromFen('8/8/8/8/8/8/8/8 w - -')).toThrow();
    expect(() => fromFen('8/8/8/8/8/8/8/8 x - - 0 1')).toThrow();
  });
});
