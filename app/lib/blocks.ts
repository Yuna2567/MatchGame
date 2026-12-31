// Rules for 福氣方塊, the falling-block game. Pure functions on plain data so
// the component only has to run the clock and draw.

export const COLS = 10;
export const ROWS = 20;

/** 0 is empty; 1..7 is the kind of piece that left the block there. */
export type Board = number[][];

export interface Piece {
  kind: number;
  /** Square matrix of 0/1, or 2 for a 福 block; rotating turns the whole matrix. */
  cells: number[][];
  x: number;
  y: number;
}

const SHAPES: number[][][] = [
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
];

export const KIND_COUNT = SHAPES.length;

/** 長輩模式: a small well with big blocks, and only the four easiest pieces. */
export const EASY_COLS = 6;
export const EASY_ROWS = 12;
const EASY_KINDS = [1, 2, 6, 7];

export function emptyBoard(cols = COLS, rows = ROWS): Board {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

export function shapeOf(kind: number): number[][] {
  return SHAPES[kind - 1];
}

/** All seven kinds in random order, so no kind is starved for long. */
export function newBag(random: () => number = Math.random, easy = false): number[] {
  const bag = easy ? [...EASY_KINDS] : Array.from({ length: KIND_COUNT }, (_, i) => i + 1);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

/**
 * A new piece at the top middle, its first filled row on the top row. With
 * `fu`, one of its blocks is a 福 block: a full row it helps to fill scores extra.
 */
export function spawn(kind: number, fu = false, cols = COLS): Piece {
  let cells = shapeOf(kind);
  if (fu) {
    // Copy before marking: the shape tables are shared.
    let seen = 0;
    cells = cells.map((row) => row.map((v) => (v && ++seen === 2 ? 2 : v)));
  }
  const firstRow = cells.findIndex((row) => row.some(Boolean));
  return { kind, cells, x: Math.floor((cols - cells.length) / 2), y: -firstRow };
}

export function rotate(cells: number[][]): number[][] {
  const n = cells.length;
  return cells.map((_, r) => cells.map((_, c) => cells[n - 1 - c][r]));
}

/** Cells above the top edge are allowed, so pieces can turn as they enter. */
export function fits(board: Board, p: Piece): boolean {
  for (let r = 0; r < p.cells.length; r++) {
    for (let c = 0; c < p.cells.length; c++) {
      if (!p.cells[r][c]) continue;
      const x = p.x + c;
      const y = p.y + r;
      if (x < 0 || x >= board[0].length || y >= board.length) return false;
      if (y >= 0 && board[y][x]) return false;
    }
  }
  return true;
}

export function moved(board: Board, p: Piece, dx: number, dy: number): Piece | null {
  const next = { ...p, x: p.x + dx, y: p.y + dy };
  return fits(board, next) ? next : null;
}

// Nudges tried in order when a turn is blocked by a wall or another block.
const KICKS: [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [-2, 0],
  [2, 0],
  [0, -1],
];

export function rotated(board: Board, p: Piece): Piece | null {
  const cells = rotate(p.cells);
  for (const [dx, dy] of KICKS) {
    const next = { ...p, cells, x: p.x + dx, y: p.y + dy };
    if (fits(board, next)) return next;
  }
  return null;
}

/** Where the piece would land if dropped straight down. */
export function dropped(board: Board, p: Piece): Piece {
  let cur = p;
  for (let next = moved(board, cur, 0, 1); next; next = moved(board, cur, 0, 1)) cur = next;
  return cur;
}

/**
 * Writes the piece into the board and clears full rows. `toppedOut` is true
 * when part of the piece is left above the top edge: the stack has reached
 * the top and the game is over. `fuRows` are the cleared rows that hold a 福 block
 * just landed.
 */
export function lock(
  board: Board,
  p: Piece
): { board: Board; cleared: number[]; toppedOut: boolean; fuRows: number[] } {
  const next = board.map((row) => [...row]);
  let toppedOut = false;
  const fuRows: number[] = [];
  p.cells.forEach((row, r) =>
    row.forEach((filled, c) => {
      if (!filled) return;
      const y = p.y + r;
      if (y < 0) toppedOut = true;
      else {
        next[y][p.x + c] = p.kind;
        if (filled === 2) fuRows.push(y);
      }
    })
  );
  const cleared = next.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
  const kept = next.filter((_, y) => !cleared.includes(y));
  const fresh = Array.from({ length: cleared.length }, () => Array(board[0].length).fill(0));
  return { board: [...fresh, ...kept], cleared, toppedOut, fuRows: fuRows.filter((y) => cleared.includes(y)) };
}

const LINE_POINTS = [0, 100, 300, 500, 800];

export function linePoints(lines: number, level: number): number {
  return LINE_POINTS[Math.min(lines, 4)] * level;
}

export const LINES_PER_LEVEL = 10;

export function levelFor(lines: number): number {
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

/**
 * Milliseconds per row of falling. Each level is faster than the last, and it
 * also creeps up a little within a level. Every third level starts with a
 * short breather that is a touch slower before it catches up.
 */
export function fallInterval(level: number, linesIntoLevel = 0): number {
  const base = 850 * Math.pow(0.85, level - 1);
  const creep = 1 - 0.02 * Math.min(linesIntoLevel, LINES_PER_LEVEL);
  const breather = level % 3 === 0 && linesIntoLevel < 3 ? 1.15 : 1;
  return Math.max(90, Math.round(base * creep * breather));
}

/** Extra points for each full row that a 福 block helped to fill. */
export const FU_BONUS = 100;

/** Pieces before the first 福 block can show up, and the chance after that. */
export const FU_AFTER = 6;
export const FU_CHANCE = 0.1;

/** Whether the next piece carries a 福 block. Event handlers / game loop only. */
export const rollFu = (piecesSoFar: number, random: () => number = Math.random) =>
  piecesSoFar >= FU_AFTER && random() < FU_CHANCE;
