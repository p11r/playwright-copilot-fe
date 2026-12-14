export type PieceColor = 'white' | 'black';
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export interface Piece {
  color: PieceColor;
  type: PieceType;
  symbol: string;
  label: string;
}

export interface Move {
  from: string;
  to: string;
  promotion?: Exclude<PieceType, 'king' | 'pawn'>;
}

export interface CastlingRights {
  whiteKingSide: boolean;
  whiteQueenSide: boolean;
  blackKingSide: boolean;
  blackQueenSide: boolean;
}

export interface Position {
  pieces: Partial<Record<string, Piece>>;
  activeColor: PieceColor;
  castling?: CastlingRights;
  enPassantTarget?: string;
  halfmoveClock?: number;
  fullmoveNumber?: number;
}

const INITIAL_PIECES: Record<string, Piece> = {
  a1: { color: 'white', type: 'rook', symbol: '♖', label: 'weißer Turm' },
  b1: { color: 'white', type: 'knight', symbol: '♘', label: 'weißer Springer' },
  c1: { color: 'white', type: 'bishop', symbol: '♗', label: 'weißer Läufer' },
  d1: { color: 'white', type: 'queen', symbol: '♕', label: 'weiße Dame' },
  e1: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
  f1: { color: 'white', type: 'bishop', symbol: '♗', label: 'weißer Läufer' },
  g1: { color: 'white', type: 'knight', symbol: '♘', label: 'weißer Springer' },
  h1: { color: 'white', type: 'rook', symbol: '♖', label: 'weißer Turm' },
  a2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  b2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  c2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  d2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  e2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  f2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  g2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  h2: { color: 'white', type: 'pawn', symbol: '♙', label: 'weißer Bauer' },
  a8: { color: 'black', type: 'rook', symbol: '♜', label: 'schwarzer Turm' },
  b8: { color: 'black', type: 'knight', symbol: '♞', label: 'schwarzer Springer' },
  c8: { color: 'black', type: 'bishop', symbol: '♝', label: 'schwarzer Läufer' },
  d8: { color: 'black', type: 'queen', symbol: '♛', label: 'schwarze Dame' },
  e8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
  f8: { color: 'black', type: 'bishop', symbol: '♝', label: 'schwarzer Läufer' },
  g8: { color: 'black', type: 'knight', symbol: '♞', label: 'schwarzer Springer' },
  h8: { color: 'black', type: 'rook', symbol: '♜', label: 'schwarzer Turm' },
  a7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  b7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  c7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  d7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  e7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  f7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  g7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
  h7: { color: 'black', type: 'pawn', symbol: '♟', label: 'schwarzer Bauer' },
};

export function createInitialPosition(): Position {
  return {
    pieces: { ...INITIAL_PIECES },
    activeColor: 'white',
    castling: {
      whiteKingSide: true,
      whiteQueenSide: true,
      blackKingSide: true,
      blackQueenSide: true,
    },
    halfmoveClock: 0,
    fullmoveNumber: 1,
  };
}

export function toFen(position: Position): string {
  const ranks: string[] = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    let rankFen = '';
    let emptySquares = 0;

    for (const file of 'abcdefgh') {
      const piece = position.pieces[`${file}${rank}`];
      if (!piece) {
        emptySquares += 1;
        continue;
      }

      if (emptySquares > 0) {
        rankFen += emptySquares;
        emptySquares = 0;
      }
      rankFen += pieceToFen(piece);
    }

    if (emptySquares > 0) {
      rankFen += emptySquares;
    }
    ranks.push(rankFen);
  }

  return [
    ranks.join('/'),
    position.activeColor === 'white' ? 'w' : 'b',
    castlingToFen(position.castling),
    position.enPassantTarget ?? '-',
    position.halfmoveClock ?? 0,
    position.fullmoveNumber ?? 1,
  ].join(' ');
}

export function fromFen(fen: string): Position {
  const fields = fen.trim().split(/\s+/);
  if (fields.length !== 6) {
    throw new Error('FEN must contain six fields');
  }

  const [placement, activeColor, castling, enPassantTarget, halfmove, fullmove] = fields;
  const pieces: Partial<Record<string, Piece>> = {};
  const ranks = placement.split('/');
  if (ranks.length !== 8) {
    throw new Error('FEN piece placement must contain eight ranks');
  }

  ranks.forEach((rankData, rankIndex) => {
    let fileIndex = 0;
    for (const symbol of rankData) {
      if (/^[1-8]$/.test(symbol)) {
        fileIndex += Number(symbol);
        continue;
      }

      const piece = pieceFromFen(symbol);
      if (!piece || fileIndex >= 8) {
        throw new Error('Invalid FEN piece placement');
      }

      pieces[`${'abcdefgh'[fileIndex]}${8 - rankIndex}`] = piece;
      fileIndex += 1;
    }

    if (fileIndex !== 8) {
      throw new Error('Invalid FEN rank width');
    }
  });

  if (activeColor !== 'w' && activeColor !== 'b') {
    throw new Error('Invalid FEN active color');
  }
  if (
    (castling !== '-' && !/^[KQkq]+$/.test(castling)) ||
    new Set(castling).size !== castling.length
  ) {
    throw new Error('Invalid FEN castling rights');
  }
  if (enPassantTarget !== '-' && !/^[a-h][36]$/.test(enPassantTarget)) {
    throw new Error('Invalid FEN en passant target');
  }
  if (!/^(0|[1-9]\d*)$/.test(halfmove) || !/^[1-9]\d*$/.test(fullmove)) {
    throw new Error('Invalid FEN move counters');
  }

  return {
    pieces,
    activeColor: activeColor === 'w' ? 'white' : 'black',
    castling: castlingFromFen(castling),
    enPassantTarget: enPassantTarget === '-' ? undefined : enPassantTarget,
    halfmoveClock: Number(halfmove),
    fullmoveNumber: Number(fullmove),
  };
}

export function formatMove(position: Position, move: Move): string {
  const source = position.pieces[move.from];
  if (!source) {
    throw new Error(`Missing piece at ${move.from}`);
  }

  const target = position.pieces[move.to];
  const isCastling = source.type === 'king' && Math.abs(move.to.charCodeAt(0) - move.from.charCodeAt(0)) === 2;
  if (isCastling) {
    return move.to[0] === 'g' ? 'O-O' : 'O-O-O';
  }

  const isEnPassant = source.type === 'pawn' && position.enPassantTarget === move.to && !target;
  const isCapture = Boolean(target) || isEnPassant;
  let notation = isCapture
    ? source.type === 'pawn'
      ? `${move.from[0]}x${move.to}`
      : `${pieceLetter(source)}x${move.to}`
    : move.to;

  if (source.type === 'pawn' && ['1', '8'].includes(move.to[1])) {
    notation += `=${pieceLetter({ ...source, type: move.promotion ?? 'queen' })}`;
  }

  return notation;
}

function pieceLetter(piece: Piece): string {
  return { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '' }[piece.type];
}

function pieceToFen(piece: Piece): string {
  const symbols: Record<PieceColor, Record<PieceType, string>> = {
    white: { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: 'P' },
    black: { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' },
  };
  return symbols[piece.color][piece.type];
}

function pieceFromFen(symbol: string): Piece | undefined {
  const pieces: Record<string, [PieceColor, PieceType, string, string]> = {
    K: ['white', 'king', '♔', 'weißer König'],
    Q: ['white', 'queen', '♕', 'weiße Dame'],
    R: ['white', 'rook', '♖', 'weißer Turm'],
    B: ['white', 'bishop', '♗', 'weißer Läufer'],
    N: ['white', 'knight', '♘', 'weißer Springer'],
    P: ['white', 'pawn', '♙', 'weißer Bauer'],
    k: ['black', 'king', '♚', 'schwarzer König'],
    q: ['black', 'queen', '♛', 'schwarze Dame'],
    r: ['black', 'rook', '♜', 'schwarzer Turm'],
    b: ['black', 'bishop', '♝', 'schwarzer Läufer'],
    n: ['black', 'knight', '♞', 'schwarzer Springer'],
    p: ['black', 'pawn', '♟', 'schwarzer Bauer'],
  };
  const data = pieces[symbol];
  return data
    ? { color: data[0], type: data[1], symbol: data[2], label: data[3] }
    : undefined;
}

function castlingToFen(castling?: CastlingRights): string {
  if (!castling) {
    return '-';
  }

  const rights = [
    castling.whiteKingSide ? 'K' : '',
    castling.whiteQueenSide ? 'Q' : '',
    castling.blackKingSide ? 'k' : '',
    castling.blackQueenSide ? 'q' : '',
  ].join('');
  return rights || '-';
}

function castlingFromFen(castling: string): CastlingRights {
  return {
    whiteKingSide: castling.includes('K'),
    whiteQueenSide: castling.includes('Q'),
    blackKingSide: castling.includes('k'),
    blackQueenSide: castling.includes('q'),
  };
}

export function isLegalMove(position: Position, move: Move): boolean {
  const source = position.pieces[move.from];
  const target = position.pieces[move.to];

  if (!source || source.color !== position.activeColor || target?.color === source.color) {
    return false;
  }

  if (!isPseudoLegalMove(position, move, source)) {
    return false;
  }

  return !isInCheck(applyMoveUnchecked(position, move), source.color);
}

export function isSquareAttacked(
  position: Position,
  square: string,
  byColor: PieceColor,
): boolean {
  const targetFile = square.charCodeAt(0);
  const targetRank = Number(square[1]);

  return Object.entries(position.pieces).some(([from, piece]) => {
    if (!piece || piece.color !== byColor) {
      return false;
    }

    return canPieceAttack(position, from, square, piece, targetFile, targetRank);
  });
}

export function isInCheck(position: Position, color: PieceColor): boolean {
  const kingSquare = Object.entries(position.pieces).find(
    ([, piece]) => piece?.color === color && piece.type === 'king',
  )?.[0];

  return kingSquare ? isSquareAttacked(position, kingSquare, oppositeColor(color)) : false;
}

export function isCheckmate(position: Position, color: PieceColor): boolean {
  return isInCheck(position, color) && !hasLegalMove(position, color);
}

export function isStalemate(position: Position, color: PieceColor): boolean {
  return !isInCheck(position, color) && !hasLegalMove(position, color);
}

function hasLegalMove(position: Position, color: PieceColor): boolean {
  const positionForColor = position.activeColor === color ? position : { ...position, activeColor: color };

  for (const [from, piece] of Object.entries(positionForColor.pieces)) {
    if (!piece || piece.color !== color) {
      continue;
    }

    for (const to of boardSquares()) {
      if (isLegalMove(positionForColor, { from, to })) {
        return true;
      }
    }
  }

  return false;
}

function boardSquares(): string[] {
  const squares: string[] = [];

  for (const file of 'abcdefgh') {
    for (let rank = 1; rank <= 8; rank += 1) {
      squares.push(`${file}${rank}`);
    }
  }

  return squares;
}

function isPseudoLegalMove(position: Position, move: Move, source: Piece): boolean {
  const target = position.pieces[move.to];
  const fromFile = move.from.charCodeAt(0);
  const fromRank = Number(move.from[1]);
  const toFile = move.to.charCodeAt(0);
  const toRank = Number(move.to[1]);
  const direction = source.color === 'white' ? 1 : -1;
  const fileDelta = toFile - fromFile;
  const rankDelta = toRank - fromRank;

  if (source.type === 'knight') {
    return (
      (Math.abs(fileDelta) === 1 && Math.abs(rankDelta) === 2) ||
      (Math.abs(fileDelta) === 2 && Math.abs(rankDelta) === 1)
    );
  }

  if (source.type === 'king') {
    if (Math.abs(fileDelta) === 2) {
      return isCastlingMove(position, move, source);
    }

    return Math.max(Math.abs(fileDelta), Math.abs(rankDelta)) === 1;
  }

  if (source.type === 'pawn') {
    if (fileDelta === 0 && rankDelta === direction && !target) {
      return true;
    }

    if (
      fileDelta === 0 &&
      rankDelta === direction * 2 &&
      fromRank === (source.color === 'white' ? 2 : 7) &&
      !target &&
      !position.pieces[`${move.from[0]}${fromRank + direction}`]
    ) {
      return true;
    }

    return (
      (Boolean(target) || position.enPassantTarget === move.to) &&
      Math.abs(fileDelta) === 1 &&
      rankDelta === direction
    );
  }

  const isDiagonal = Math.abs(fileDelta) === Math.abs(rankDelta);
  const isStraight = fileDelta === 0 || rankDelta === 0;
  const followsMovement =
    source.type === 'bishop'
      ? isDiagonal
      : source.type === 'rook'
        ? isStraight
        : isDiagonal || isStraight;

  return followsMovement && isPathClear(position, fromFile, fromRank, toFile, toRank);
}

function isCastlingMove(position: Position, move: Move, king: Piece): boolean {
  const rank = king.color === 'white' ? '1' : '8';
  if (move.from !== `e${rank}` || move.to[1] !== rank || !position.castling) {
    return false;
  }

  const kingSide = move.to === `g${rank}`;
  const queenSide = move.to === `c${rank}`;
  if (!kingSide && !queenSide) {
    return false;
  }

  const rights =
    king.color === 'white'
      ? kingSide
        ? position.castling.whiteKingSide
        : position.castling.whiteQueenSide
      : kingSide
        ? position.castling.blackKingSide
        : position.castling.blackQueenSide;
  const rookFile = kingSide ? 'h' : 'a';
  const rook = position.pieces[`${rookFile}${rank}`];
  if (!rights || rook?.color !== king.color || rook.type !== 'rook') {
    return false;
  }

  const emptyFiles = kingSide ? ['f', 'g'] : ['b', 'c', 'd'];
  if (emptyFiles.some((file) => position.pieces[`${file}${rank}`])) {
    return false;
  }

  const opponent = oppositeColor(king.color);
  const transitSquare = kingSide ? `f${rank}` : `d${rank}`;
  return (
    !isInCheck(position, king.color) &&
    !isSquareAttacked(position, transitSquare, opponent) &&
    !isSquareAttacked(position, move.to, opponent)
  );
}

function canPieceAttack(
  position: Position,
  from: string,
  to: string,
  piece: Piece,
  targetFile: number,
  targetRank: number,
): boolean {
  const fromFile = from.charCodeAt(0);
  const fromRank = Number(from[1]);
  const fileDelta = targetFile - fromFile;
  const rankDelta = targetRank - fromRank;

  if (piece.type === 'pawn') {
    const direction = piece.color === 'white' ? 1 : -1;
    return Math.abs(fileDelta) === 1 && rankDelta === direction;
  }

  if (piece.type === 'knight') {
    return (
      (Math.abs(fileDelta) === 1 && Math.abs(rankDelta) === 2) ||
      (Math.abs(fileDelta) === 2 && Math.abs(rankDelta) === 1)
    );
  }

  if (piece.type === 'king') {
    return Math.max(Math.abs(fileDelta), Math.abs(rankDelta)) === 1;
  }

  const isDiagonal = Math.abs(fileDelta) === Math.abs(rankDelta);
  const isStraight = fileDelta === 0 || rankDelta === 0;
  const followsMovement =
    piece.type === 'bishop'
      ? isDiagonal
      : piece.type === 'rook'
        ? isStraight
        : isDiagonal || isStraight;

  return followsMovement && isPathClear(position, fromFile, fromRank, targetFile, targetRank);
}

function isPathClear(
  position: Position,
  fromFile: number,
  fromRank: number,
  toFile: number,
  toRank: number,
): boolean {
  const fileStep = Math.sign(toFile - fromFile);
  const rankStep = Math.sign(toRank - fromRank);
  let file = fromFile + fileStep;
  let rank = fromRank + rankStep;

  while (file !== toFile || rank !== toRank) {
    if (position.pieces[`${String.fromCharCode(file)}${rank}`]) {
      return false;
    }

    file += fileStep;
    rank += rankStep;
  }

  return true;
}

export function applyMove(position: Position, move: Move): Position {
  if (!isLegalMove(position, move)) {
    throw new Error(`Illegal move: ${move.from}-${move.to}`);
  }

  return applyMoveUnchecked(position, move);
}

function applyMoveUnchecked(position: Position, move: Move): Position {
  const pieces = { ...position.pieces };
  const source = pieces[move.from];
  if (!source) {
    return position;
  }

  const isCastling = source.type === 'king' && Math.abs(move.to.charCodeAt(0) - move.from.charCodeAt(0)) === 2;
  if (isCastling) {
    const rank = move.from[1];
    const kingSide = move.to[0] === 'g';
    const rookFrom = `${kingSide ? 'h' : 'a'}${rank}`;
    const rookTo = `${kingSide ? 'f' : 'd'}${rank}`;
    pieces[rookTo] = pieces[rookFrom];
    delete pieces[rookFrom];
  }

  if (source.type === 'pawn' && position.enPassantTarget === move.to && !pieces[move.to]) {
    delete pieces[`${move.to[0]}${Number(move.to[1]) + (source.color === 'white' ? -1 : 1)}`];
  }

  delete pieces[move.from];
  pieces[move.to] = promotedPiece(source, move);

  return {
    pieces,
    activeColor: oppositeColor(position.activeColor),
    castling: updateCastlingRights(position, move, source),
    enPassantTarget:
      source.type === 'pawn' && Math.abs(Number(move.to[1]) - Number(move.from[1])) === 2
        ? `${move.from[0]}${(Number(move.from[1]) + Number(move.to[1])) / 2}`
        : undefined,
    halfmoveClock:
      source.type === 'pawn' || position.pieces[move.to]
        ? 0
        : (position.halfmoveClock ?? 0) + 1,
    fullmoveNumber:
      position.activeColor === 'black'
        ? (position.fullmoveNumber ?? 1) + 1
        : position.fullmoveNumber ?? 1,
  };
}

function promotedPiece(source: Piece, move: Move): Piece {
  if (source.type !== 'pawn' || !['1', '8'].includes(move.to[1])) {
    return source;
  }

  const type = move.promotion ?? 'queen';
  const symbols: Record<Exclude<PieceType, 'king' | 'pawn'>, string> = {
    queen: source.color === 'white' ? '♕' : '♛',
    rook: source.color === 'white' ? '♖' : '♜',
    bishop: source.color === 'white' ? '♗' : '♝',
    knight: source.color === 'white' ? '♘' : '♞',
  };
  const names: Record<Exclude<PieceType, 'king' | 'pawn'>, string> = {
    queen: 'Dame',
    rook: 'Turm',
    bishop: 'Läufer',
    knight: 'Springer',
  };

  return {
    color: source.color,
    type,
    symbol: symbols[type],
    label: `${source.color === 'white' ? 'weiße' : 'schwarze'} ${names[type]}`,
  };
}

function updateCastlingRights(position: Position, move: Move, source: Piece): CastlingRights | undefined {
  if (!position.castling) {
    return undefined;
  }

  const rights = { ...position.castling };
  if (source.type === 'king') {
    rights[`${source.color}KingSide` as 'whiteKingSide' | 'blackKingSide'] = false;
    rights[`${source.color}QueenSide` as 'whiteQueenSide' | 'blackQueenSide'] = false;
  }

  const rookRights: Record<string, keyof CastlingRights> = {
    a1: 'whiteQueenSide',
    h1: 'whiteKingSide',
    a8: 'blackQueenSide',
    h8: 'blackKingSide',
  };
  const movedRookRight = rookRights[move.from];
  const capturedRookRight = rookRights[move.to];
  if (source.type === 'rook' && movedRookRight) {
    rights[movedRookRight] = false;
  }
  if (capturedRookRight) {
    rights[capturedRookRight] = false;
  }

  return rights;
}

function oppositeColor(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}
