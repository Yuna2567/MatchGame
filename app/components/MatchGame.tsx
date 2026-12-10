"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ICONS, TILE_DEFS, type TileType } from "./icons";
import { sound } from "../lib/sound";

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.5 1-1.5 2.2" />
      <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function SpeakerOnIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor">
      <path d="M4 9v6h4l5 4V5L8 9H4z" strokeWidth={1.5} strokeLinejoin="round" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" strokeWidth={2} strokeLinecap="round" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

function SpeakerOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor">
      <path d="M4 9v6h4l5 4V5L8 9H4z" strokeWidth={1.5} strokeLinejoin="round" fill="currentColor" />
      <line x1="16" y1="9" x2="21" y2="14" strokeWidth={2} strokeLinecap="round" />
      <line x1="21" y1="9" x2="16" y2="14" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

function UndoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 7 3 11l4 4" />
      <path d="M3 11h11a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}

function ShuffleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7h3.5c2 0 3 1 4.5 3" />
      <path d="M3 17h3.5c2 0 3-1 4.5-3" />
      <path d="M14 7h3c1.4 0 2.3.5 3 1.5" />
      <path d="M14 17h3c1.4 0 2.3-.5 3-1.5" />
      <path d="M18 5l2.5 2.5L18 10" />
      <path d="M18 14l2.5 2.5L18 19" />
    </svg>
  );
}

function StorageIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8l9-4 9 4-9 4-9-4z" />
      <path d="M3 8v8l9 4 9-4V8" />
      <path d="M12 12v8" />
    </svg>
  );
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M6 4.5v15l13-7.5-13-7.5z" />
    </svg>
  );
}

interface Tile {
  uid: string;
  type: TileType;
}

interface BoardTile extends Tile {
  layer: number;
  x: number;
  y: number;
}

interface BoardShape {
  cols0: number;
  rows0: number;
}

interface Snapshot {
  board: BoardTile[];
  tray: Tile[];
  storage: Tile[];
  score: number;
}

const TRAY_SIZE = 7;
const START_USES = 3;
const STORAGE_SLOTS = START_USES;
const STORAGE_OVERFLOW_PEEK_PX = 8;

type PowerType = "undo" | "shuffle" | "storage";
type VideoRewardTarget = PowerType | "revive";
// Pulled from the user's YouTube playlist (youtube.com/playlist?list=PLL0R6F8StDbo);
// one is picked at random each time the reward modal opens.
const REWARD_VIDEO_IDS = [
  "nBT7hCa4oHQ", "uZ7uow0TMq8", "dWcMER-b7Vc", "Xt7oKRZ9Ycg", "1HGMWIIRlPk",
  "411GBGtv6Ww", "DZl_hIX6qu8", "NieQaYoWvOw", "Yo1JNEi9okQ", "RvYXde0YXXk",
  "3jBsGZDZ8jc", "I4D19G2RzD4", "s6yIRga9IDI", "urhDiwtSKFo", "phNJP83dO3o",
  "t0Px7pjIsT8", "b7WRSTAd464", "6pBsYGBmC5o", "1RFDo6Cz_zk", "XI7N1CbS6UI",
  "l8lXVfUxkjE", "QEhyThpgKYQ", "hnqJ2lYY0xE", "5ZaKyCnDfxk", "YtoVj4xZDsM",
  "NtvXZGuGIyM", "UjJw2nN_5iU", "2N2aCTsQCyI", "MiLlA_suj_I", "GiNlS328ldo",
  "HlIMeNuBSeY", "8EksH0RuG2A", "xvUd1zwt5QU", "WVOBZKIFuag", "FnMqmZghXOU",
  "Vx6aGmQ5rG0", "1gl8AiMOqaw", "jYa3dOevrzQ", "geptEqxyc2I", "pf3rp9cPOhY",
  "Pc2bYazD80I", "DzIzvGvfbU0", "m49TjGRPNYg", "L4_Q2H0pLaM", "rZ8qpDTD428",
  "S1FRdezGpJ4", "D93hN1VNCto", "Knwuc_wXQyg", "ROA4d5KcStM", "Qcfok2Ikhfk",
  "SOT_z2kVJjk", "i9fKDKrerBQ", "5lwDpkdiRLo", "sEpVBrN0JiM", "xP-Lrs4jboI",
  "etyTbitMT8E", "xvn5OLx9C14", "IRBNZHgoiqk", "ZTK_N2JmIBo", "NSdO1yD1fQg",
  "v1W2fJfaK_4", "nRFJZFpum9Y", "U1D4IRNKQEU", "jIdqfrr6gNI", "Xzgk4K84dWI",
  "FE6LwV2FUZA", "GVVXqTCydDg", "aXVpHBdPeWI", "g9uePjly6Z0", "i4b-poRkV9g",
  "pwUE7zC5nro", "xe8s0HIk75E", "tXjJW_Y00gs", "yroKoK_NHFU", "eDwZJ8DNO_g",
  "akC0DDSCsMc", "KxjL7Z-Vx9c", "2ffzmm2ikFs", "L35ZyO4aS2g",
];
const REWARD_VIDEO_SKIP_OPTIONS = [5, 10, 15];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Tile pixel size is driven entirely by the column count (cols0), and the
// board's on-screen footprint by both cols0/rows0 — both freeze at level 3,
// so the game frame stops growing for good. Difficulty keeps climbing purely
// through layer count (stack thickness) instead, which — thanks to the
// alternating grid in generatePositions — can grow forever without ever
// needing a bigger footprint.
const BOARD_COLS_CAP = 6;
const BOARD_ROWS_CAP = 5;
const LAYERS_CAP = 60;

function levelShape(level: number) {
  // Footprint (and therefore tile size and the game frame's on-screen
  // height) is the same fixed size on every level, from level 1 onward.
  // Only layer count — stack thickness — grows with the level.
  const cols0 = BOARD_COLS_CAP;
  const rows0 = BOARD_ROWS_CAP;
  const layers = Math.min(LAYERS_CAP, 2 + (level - 1));
  return { cols0, rows0, layers: Math.max(2, layers) };
}

// Grows an irregular, organic blob of up to `count` cells inside a cols x rows
// window via random flood-fill — gives each layer its own random silhouette
// instead of a neat centered rectangle, so the stack doesn't look like a
// uniform pyramid.
function randomBlob(
  cols: number,
  rows: number,
  count: number,
  style: "round" | "snake" = "round",
  blocked: Set<number> = new Set()
): { i: number; j: number }[] {
  const target = Math.max(1, Math.min(cols * rows, count));
  const key = (i: number, j: number) => i * rows + j;
  let startI = Math.floor(Math.random() * cols);
  let startJ = Math.floor(Math.random() * rows);
  for (let attempt = 0; attempt < cols * rows && blocked.has(key(startI, startJ)); attempt++) {
    startI = Math.floor(Math.random() * cols);
    startJ = Math.floor(Math.random() * rows);
  }
  const visited = new Set<number>(blocked);
  visited.add(key(startI, startJ));
  const cells = [{ i: startI, j: startJ }];
  const frontier = [{ i: startI, j: startJ }];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (cells.length < target && frontier.length > 0) {
    // "round" picks a random growing point each step (compact, blobby mounds);
    // "snake" always keeps extending the newest point (winding, branch-like
    // tendrils) — mixing both styles across layers varies the arrangement.
    const idx = style === "snake" ? frontier.length - 1 : Math.floor(Math.random() * frontier.length);
    const cur = frontier[idx];
    let grew = false;
    for (const [di, dj] of shuffle(dirs)) {
      const ni = cur.i + di;
      const nj = cur.j + dj;
      if (ni >= 0 && ni < cols && nj >= 0 && nj < rows && !visited.has(key(ni, nj))) {
        visited.add(key(ni, nj));
        cells.push({ i: ni, j: nj });
        frontier.push({ i: ni, j: nj });
        grew = true;
        break;
      }
    }
    if (!grew) frontier.splice(idx, 1);
  }
  return cells;
}

// Occasionally grows two separate blobs instead of one, so a layer can come
// out as a split/branching shape instead of always a single round mound —
// more silhouette variety from the same generator.
function randomBlobMulti(
  cols: number,
  rows: number,
  count: number,
  seeds: number,
  blocked: Set<number> = new Set()
): { i: number; j: number }[] {
  const style = Math.random() < 0.5 ? "snake" : "round";
  if (seeds <= 1) return randomBlob(cols, rows, count, style, blocked);
  const perSeed = Math.max(1, Math.round(count / seeds));
  const seen = new Set<number>();
  const all: { i: number; j: number }[] = [];
  for (let s = 0; s < seeds; s++) {
    const want = s === seeds - 1 ? Math.max(1, count - all.length) : perSeed;
    // Each seed can pick its own growth style too, so a split layer often
    // mixes a round mound with a winding tendril rather than two clones.
    const seedStyle = Math.random() < 0.5 ? "snake" : "round";
    for (const cell of randomBlob(cols, rows, want, seedStyle, blocked)) {
      const key = cell.i * rows + cell.j;
      if (!seen.has(key)) {
        seen.add(key);
        all.push(cell);
      }
    }
  }
  return all;
}

// With many layers sharing just 2 alternating grids, the same spot could
// otherwise get picked again and again by pure chance, burying a tile under
// so many same-position layers above it that it never visibly peeks out at
// all. Capping how many tiles can ever occupy one spot (per parity) keeps
// every covered tile showing at least some sliver of itself.
const MAX_STACK_AT_POSITION = 2;

function generatePositions(cols0: number, rows0: number, layers: number, level: number) {
  const positions: { layer: number; x: number; y: number }[] = [];
  const usageCount = new Map<string, number>();
  // Higher levels allow more fragmented layers (more separate mounds per
  // layer instead of one blob) — a distinct, harder-to-read pattern on top
  // of the size/type difficulty, without changing the board's silhouette.
  const maxSeeds = Math.min(4, 1 + Math.floor((level - 1) / 3));
  for (let k = 0; k < layers; k++) {
    // Even layers sit on the same cols0 x rows0 grid every time; odd layers
    // sit on a grid shifted by half a tile (one fewer cell each way) so they
    // nestle between the layer below's cells. Alternating between just these
    // two fixed grids — instead of shrinking the window every layer — means
    // the footprint never has to grow no matter how many layers stack up.
    const parity = k % 2;
    const cols = parity === 0 ? cols0 : cols0 - 1;
    const rows = parity === 0 ? rows0 : rows0 - 1;
    if (cols < 1 || rows < 1) break;
    // Since the footprint no longer grows with level, difficulty has to ramp
    // up some other way at the start too — early levels fill much less of
    // the fixed board (fewer tiles, easier), climbing to the denser range
    // used today by around level 10, where it levels off.
    const rampT = Math.min(1, (level - 1) / 9);
    const baseMin = 0.55 + rampT * 0.33;
    const baseMax = 0.75 + rampT * 0.25;
    const upperMin = 0.15 + rampT * 0.15;
    const upperMax = 0.45 + rampT * 0.5;
    const fillRatio = k === 0 ? baseMin + Math.random() * (baseMax - baseMin) : upperMin + Math.random() * (upperMax - upperMin);
    const targetCount = Math.max(1, Math.round(cols * rows * fillRatio));
    const seedCap = Math.min(maxSeeds, Math.max(1, Math.floor((cols * rows) / 6)));
    const seeds = k >= 2 && seedCap > 1 && Math.random() < 0.55 ? 1 + Math.floor(Math.random() * seedCap) : 1;

    const blocked = new Set<number>();
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if ((usageCount.get(`${parity}:${i}:${j}`) ?? 0) >= MAX_STACK_AT_POSITION) {
          blocked.add(i * rows + j);
        }
      }
    }

    const blob = randomBlobMulti(cols, rows, targetCount, seeds, blocked);
    const offset = parity === 0 ? 1 : 2;
    blob.forEach(({ i, j }) => {
      const usageKey = `${parity}:${i}:${j}`;
      usageCount.set(usageKey, (usageCount.get(usageKey) ?? 0) + 1);
      positions.push({ layer: k, x: 2 * i + offset, y: 2 * j + offset });
    });
  }
  return positions;
}

let uidCounter = 0;

function trimToCount<T extends { layer: number }>(allPositions: T[], usedTotal: number): T[] {
  const excess = allPositions.length - usedTotal;
  if (excess <= 0) return allPositions;

  const byLayer = new Map<number, number[]>();
  allPositions.forEach((p, idx) => {
    const list = byLayer.get(p.layer) ?? [];
    list.push(idx);
    byLayer.set(p.layer, list);
  });

  const maxLayer = Math.max(...byLayer.keys());
  const toRemove = new Set<number>();
  let remaining = excess;
  for (let l = maxLayer; l >= 0 && remaining > 0; l--) {
    const idxs = shuffle(byLayer.get(l) ?? []);
    for (const idx of idxs) {
      if (remaining <= 0) break;
      toRemove.add(idx);
      remaining--;
    }
  }
  return allPositions.filter((_, idx) => !toRemove.has(idx));
}

function buildLevelBoard(level: number): { tiles: BoardTile[]; shape: BoardShape } {
  const { cols0, rows0, layers } = levelShape(level);
  const allPositions = generatePositions(cols0, rows0, layers, level);
  const totalSlots = allPositions.length;
  const maxTypes = TILE_DEFS.length;
  const desiredTypes = Math.min(maxTypes, 5 + Math.floor((level - 1) / 2));

  let numTypes = desiredTypes;
  let perType = 0;
  for (; numTypes >= 3; numTypes--) {
    const candidate = Math.floor(totalSlots / numTypes / 3) * 3;
    if (candidate >= 3) {
      perType = candidate;
      break;
    }
  }
  if (perType < 3) {
    numTypes = 3;
    perType = 3;
  }

  const usedTotal = perType * numTypes;
  const positions = shuffle(trimToCount(allPositions, usedTotal));
  const types = shuffle(TILE_DEFS.slice(0, numTypes).flatMap((def) => Array(perType).fill(def.id) as TileType[]));

  const tiles = positions.map((p, i) => ({
    uid: `t${level}-${uidCounter++}`,
    type: types[i],
    layer: p.layer,
    x: p.x,
    y: p.y,
  }));

  return { tiles, shape: { cols0, rows0 } };
}

function isCovered(tile: BoardTile, board: BoardTile[]): boolean {
  return board.some((t) => t.layer > tile.layer && Math.abs(t.x - tile.x) < 2 && Math.abs(t.y - tile.y) < 2);
}

function countRemaining(board: BoardTile[], tray: Tile[], storage: Tile[]) {
  return board.length + tray.length + storage.length;
}

// Matches always clear exactly 3 of a kind, so a type can only ever reach 0
// if its total (across board + tray + storage) is a multiple of 3. If it
// ever isn't, the level has become impossible to finish — this is a safety
// net so that case surfaces as a loss (with the revive option) instead of
// leaving the player stuck with no feedback.
function isDeadlocked(board: BoardTile[], tray: Tile[], storage: Tile[]): boolean {
  const counts: Partial<Record<TileType, number>> = {};
  const add = (t: Tile) => {
    counts[t.type] = (counts[t.type] ?? 0) + 1;
  };
  board.forEach(add);
  tray.forEach(add);
  storage.forEach(add);
  return Object.values(counts).some((c) => (c ?? 0) % 3 !== 0);
}

export default function MatchGame() {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [shape, setShape] = useState<BoardShape>({ cols0: 4, rows0: 3 });
  const [tray, setTray] = useState<Tile[]>([]);
  const [storage, setStorage] = useState<Tile[]>([]);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [usesLeft, setUsesLeft] = useState({ undo: START_USES, shuffle: START_USES, storage: START_USES });
  const [videoRewardFor, setVideoRewardFor] = useState<VideoRewardTarget | null>(null);
  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState<"playing" | "won" | "lost">("playing");
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [ready, setReady] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Board shuffling uses Math.random(), so it must only run on the client
  // after mount rather than during the initial (prerenderable) render.
  useEffect(() => {
    const initial = buildLevelBoard(1);
    setBoard(initial.tiles);
    setShape(initial.shape);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const play = (fn: () => void) => {
    if (!muted) fn();
  };

  function startLevel(nextLevel: number, resetScore: boolean) {
    const next = buildLevelBoard(nextLevel);
    setLevel(nextLevel);
    setBoard(next.tiles);
    setShape(next.shape);
    setTray([]);
    setStorage([]);
    setHistory([]);
    setUsesLeft({ undo: START_USES, shuffle: START_USES, storage: START_USES });
    setGameStatus("playing");
    if (resetScore) setScore(0);
  }

  function pushHistory() {
    setHistory((h) => [...h, { board: [...board], tray: [...tray], storage: [...storage], score }].slice(-20));
  }

  function applyTrayResult(newBoard: BoardTile[], newTray: Tile[], newStorage: Tile[]) {
    const counts: Partial<Record<TileType, number>> = {};
    newTray.forEach((t) => {
      counts[t.type] = (counts[t.type] ?? 0) + 1;
    });
    const matchedType = (Object.keys(counts) as TileType[]).find((k) => (counts[k] ?? 0) >= 3);

    let finalTray = newTray;
    if (matchedType) {
      let removed = 0;
      finalTray = [];
      for (const t of newTray) {
        if (t.type === matchedType && removed < 3) {
          removed++;
          continue;
        }
        finalTray.push(t);
      }
      setScore((s) => s + 30);
      play(sound.match);
    } else {
      play(sound.click);
    }

    setBoard(newBoard);
    setTray(finalTray);
    setStorage(newStorage);

    const remaining = countRemaining(newBoard, finalTray, newStorage);
    if (remaining === 0) {
      setGameStatus("won");
      play(sound.win);
    } else if (finalTray.length >= TRAY_SIZE || isDeadlocked(newBoard, finalTray, newStorage)) {
      setGameStatus("lost");
      play(sound.lose);
    }
  }

  function handleTileClick(tile: BoardTile) {
    if (gameStatus !== "playing") return;
    if (isCovered(tile, board)) return;
    if (tray.length >= TRAY_SIZE) {
      play(sound.error);
      return;
    }
    pushHistory();
    const newBoard = board.filter((t) => t.uid !== tile.uid);
    applyTrayResult(newBoard, [...tray, { uid: tile.uid, type: tile.type }], storage);
  }

  function handleStorageRetrieve(uid: string) {
    if (gameStatus !== "playing") return;
    const tile = storage.find((t) => t.uid === uid);
    if (!tile) return;
    if (tray.length >= TRAY_SIZE) {
      play(sound.error);
      return;
    }
    pushHistory();
    applyTrayResult(board, [...tray, tile], storage.filter((t) => t.uid !== uid));
  }

  function handleStorageButton() {
    if (gameStatus !== "playing") return;
    if (usesLeft.storage <= 0 || tray.length === 0 || storage.length >= STORAGE_SLOTS) return;
    pushHistory();
    const first = tray[0];
    setTray(tray.slice(1));
    setStorage((s) => [...s, first]);
    setUsesLeft((u) => ({ ...u, storage: u.storage - 1 }));
    play(sound.click);
  }

  function handleShuffle() {
    if (gameStatus !== "playing") return;
    if (usesLeft.shuffle <= 0) return;
    pushHistory();
    const flatTypes = shuffle(board.map((t) => t.type));
    let i = 0;
    const newBoard = board.map((t) => ({ ...t, type: flatTypes[i++] }));
    setBoard(newBoard);
    setUsesLeft((u) => ({ ...u, shuffle: u.shuffle - 1 }));
    play(sound.click);
  }

  function handleUndo() {
    if (gameStatus === "won") return;
    if (usesLeft.undo <= 0) return;
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setTray(prev.tray);
    setStorage(prev.storage);
    setScore(prev.score);
    setGameStatus("playing");
    setUsesLeft((u) => ({ ...u, undo: u.undo - 1 }));
    play(sound.click);
  }

  // When a power-up has run out, clicking it offers a bonus use in exchange
  // for watching a short video instead of just going gray.
  function handlePowerClick(type: PowerType) {
    if (usesLeft[type] <= 0) {
      setVideoRewardFor(type);
      return;
    }
    if (type === "undo") handleUndo();
    else if (type === "shuffle") handleShuffle();
    else handleStorageButton();
  }

  function handleVideoRewardComplete() {
    const type = videoRewardFor;
    if (type === "revive") {
      // A full tray is what causes a loss. The "revive" only moves the
      // frontmost 3 stuck tiles into storage — just enough to bring the
      // tray back under its limit — the rest stay in the tray exactly as
      // they were, so nothing is lost or needlessly shuffled around.
      const moved = tray.slice(0, 3);
      setStorage((s) => [...s, ...moved]);
      setTray(tray.slice(3));
      setGameStatus("playing");
      play(sound.click);
    } else if (type) {
      setUsesLeft((u) => ({ ...u, [type]: u[type] + 1 }));
    }
    setVideoRewardFor(null);
  }

  function handleBackToHome() {
    if (typeof window !== "undefined") {
      const ok = window.confirm("要返回首頁嗎？目前的進度將會重置。");
      if (!ok) return;
    }
    startLevel(1, true);
    setGameStarted(false);
  }

  const remainingCount = countRemaining(board, tray, storage);

  if (!ready) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-100">
        <p className="text-lg font-bold text-slate-700">喜氣對對碰載入中...</p>
      </div>
    );
  }

  if (!gameStarted) {
    return (
      <div className="min-h-screen w-full touch-manipulation select-none bg-slate-100">
        <div className="flex min-h-screen w-full items-center justify-center p-3 sm:p-6">
          <StartScreen onStart={() => setGameStarted(true)} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full touch-manipulation select-none bg-slate-100">
      <div className="flex min-h-screen w-full items-center justify-center p-3 sm:p-6">
        <div
          className="flex w-full max-w-sm flex-col rounded-3xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:p-6"
          style={{
            marginTop: "max(0.75rem, env(safe-area-inset-top))",
            marginBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          {/* top bar */}
          <header className="flex items-center">
            <button
              onClick={handleBackToHome}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95"
              aria-label="返回首頁"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
          </header>

          {/* status bar: score, level, help/mute all in one conventional row */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 py-1.5 pr-3 pl-1.5">
              <span className="h-6 w-6">
                <ICONS.praying_hands className="h-full w-full" />
              </span>
              <span className="text-sm font-bold text-slate-800">{score}</span>
            </div>
            <div className="rounded-full bg-amber-500 px-6 py-2">
              <p className="text-base font-bold whitespace-nowrap text-white">第 {level} 關</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowHelp(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95"
                aria-label="玩法"
              >
                <QuestionIcon className="h-5 w-5" />
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95"
                aria-label="音效開關"
              >
                {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* board */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <p className="mb-3 flex items-center justify-center gap-1 text-sm font-bold text-slate-600">
              <span className="text-amber-500">◈</span> 剩餘方塊 {remainingCount}
            </p>
            <PyramidBoard shape={shape} board={board} onTileClick={handleTileClick} disabled={gameStatus !== "playing"} />
          </div>

          {/* storage row — 3 independent slots, each just the one tile it actually holds */}
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 pb-2 pt-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500">
              <StorageIcon className="h-5 w-5" />
            </span>
            <div className="flex items-end gap-2">
              {/* 3 columns. Tiles are dealt round-robin across them (1st tile
                  -> column 0, 2nd -> column 1, 3rd -> column 2, 4th -> column
                  0 again, ...), so any overflow spreads out evenly instead of
                  piling onto one column. */}
              {Array.from({ length: STORAGE_SLOTS }, (_, col) =>
                storage.filter((_, idx) => idx % STORAGE_SLOTS === col)
              ).map((column, col) => {
                const bottomTile = column[0];
                const stacked = column.slice(1);
                const Icon = bottomTile ? ICONS[bottomTile.type] : null;
                const clickable = !!bottomTile && gameStatus === "playing" && tray.length < TRAY_SIZE;
                return (
                  <div key={col} className="relative h-11 w-11">
                    <button
                      onClick={() => bottomTile && handleStorageRetrieve(bottomTile.uid)}
                      disabled={!clickable}
                      className={`absolute inset-x-0 bottom-0 flex h-11 items-center justify-center rounded-lg border p-1 transition active:scale-95 ${
                        bottomTile
                          ? "border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 disabled:hover:bg-white"
                          : "border-dashed border-slate-300 bg-white"
                      }`}
                      aria-label={bottomTile ? "取出保管的方塊" : "空的保管欄"}
                    >
                      {Icon && <Icon className="h-full w-full" />}
                    </button>
                    {stacked.length > 0 && (() => {
                      // Regardless of how many tiles are actually stacked
                      // here, only ever show a single peek sliver on top —
                      // just enough to hint "there's more underneath"
                      // without the column growing taller and taller.
                      const topTile = stacked[stacked.length - 1];
                      const StackedIcon = ICONS[topTile.type];
                      const stackedClickable = gameStatus === "playing" && tray.length < TRAY_SIZE;
                      return (
                        <button
                          key={topTile.uid}
                          onClick={() => stackedClickable && handleStorageRetrieve(topTile.uid)}
                          disabled={!stackedClickable}
                          style={{ bottom: `${STORAGE_OVERFLOW_PEEK_PX}px`, zIndex: 1 }}
                          className="absolute inset-x-0 flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white p-1 shadow-sm transition active:scale-95 disabled:opacity-60"
                          aria-label="取出保管的方塊"
                        >
                          <StackedIcon className="h-full w-full" />
                        </button>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>

          {/* tray */}
          <div className="mt-3 rounded-2xl bg-sky-600 p-2.5 sm:p-3">
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: TRAY_SIZE }).map((_, i) => {
                const tile = tray[i];
                const Icon = tile ? ICONS[tile.type] : null;
                return (
                  <div
                    key={i}
                    className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-white p-1"
                  >
                    {Icon ? (
                      <Icon className="h-full w-full" />
                    ) : (
                      <svg viewBox="0 0 100 100" className="h-1/2 w-1/2 opacity-20">
                        <circle cx="50" cy="58" r="11" fill="#0369a1" />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* power-ups */}
          <div className="mt-3 grid grid-cols-3 gap-3">
            <PowerButton
              label="取消"
              count={usesLeft.undo}
              gradientClass="bg-slate-500 border-slate-600"
              icon={<UndoIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("undo")}
              disabled={gameStatus === "won" || (usesLeft.undo > 0 && history.length === 0)}
            />
            <PowerButton
              label="洗牌"
              count={usesLeft.shuffle}
              gradientClass="bg-sky-500 border-sky-600"
              icon={<ShuffleIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("shuffle")}
              disabled={gameStatus !== "playing"}
            />
            <PowerButton
              label="保管"
              count={usesLeft.storage}
              gradientClass="bg-amber-500 border-amber-600"
              icon={<StorageIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("storage")}
              disabled={
                gameStatus !== "playing" ||
                (usesLeft.storage > 0 && (tray.length === 0 || storage.length >= STORAGE_SLOTS))
              }
            />
          </div>

          {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
          {gameStatus !== "playing" && (
            <ResultModal
              status={gameStatus}
              score={score}
              onRestart={() => (gameStatus === "won" ? startLevel(level + 1, false) : startLevel(1, true))}
              onWatchRevive={() => setVideoRewardFor("revive")}
            />
          )}
          {videoRewardFor && (
            <RewardedVideoModal
              message={
                videoRewardFor === "revive" ? "看完影片，清空收集欄繼續挑戰！" : "看完影片，再賺一次道具使用次數！"
              }
              onComplete={handleVideoRewardComplete}
              onClose={() => setVideoRewardFor(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <div
      className="relative flex w-full max-w-sm flex-col items-center overflow-hidden rounded-3xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-200"
      style={{
        marginTop: "max(0.75rem, env(safe-area-inset-top))",
        marginBottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
    >
      {/* soft glow + scattered tile icons for a playful first impression */}
      <div className="absolute top-8 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-sky-100" />
      <span className="absolute top-6 -left-3 h-10 w-10 rotate-[-12deg] opacity-80">
        <ICONS.heart className="h-full w-full" />
      </span>
      <span className="absolute top-16 -right-2 h-9 w-9 rotate-[14deg] opacity-80">
        <ICONS.coin className="h-full w-full" />
      </span>
      <span className="absolute bottom-28 left-1 h-8 w-8 rotate-[10deg] opacity-70">
        <ICONS.lotus_flower className="h-full w-full" />
      </span>
      <span className="absolute right-3 bottom-36 h-8 w-8 rotate-[-10deg] opacity-70">
        <ICONS.zongzi className="h-full w-full" />
      </span>

      <span className="relative z-10 mt-2 h-28 w-28 animate-bounce">
        <ICONS.goat className="h-full w-full" />
      </span>

      <h1 className="relative z-10 mt-4 text-3xl font-extrabold text-slate-800">喜氣對對碰</h1>
      <p className="relative z-10 mt-2 text-sm font-semibold text-slate-500">消消看，集滿功德過關！</p>

      <button
        onClick={onStart}
        className="relative z-10 mt-8 w-full rounded-full bg-amber-500 py-3.5 text-lg font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-amber-600 hover:shadow-lg active:translate-y-0 active:scale-95"
      >
        開始遊戲
      </button>
    </div>
  );
}

function PyramidBoard({
  shape,
  board,
  onTileClick,
  disabled,
}: {
  shape: BoardShape;
  board: BoardTile[];
  onTileClick: (tile: BoardTile) => void;
  disabled: boolean;
}) {
  // maxX/maxY come from the level's original shape, fixed for the whole
  // level — never recomputed from the shrinking live `board` — so tiles
  // never re-center/shift as neighboring tiles get cleared. Bigger levels
  // just mean a bigger maxX/maxY, so tiles naturally scale down a little
  // and stack more densely, like the reference screenshot.
  const maxX = 2 * shape.cols0;
  const maxY = 2 * shape.rows0;
  const sorted = [...board].sort((a, b) => a.layer - b.layer);

  return (
    <div className="relative mx-auto w-full" style={{ aspectRatio: `${maxX} / ${maxY}` }}>
      {sorted.map((tile) => {
        const Icon = ICONS[tile.type];
        const covered = isCovered(tile, board);
        const left = ((tile.x - 1) / maxX) * 100;
        const top = ((tile.y - 1) / maxY) * 100;
        const size = (2 / maxX) * 100;
        const sizeY = (2 / maxY) * 100;
        return (
          <button
            key={tile.uid}
            onClick={() => !covered && onTileClick(tile)}
            disabled={disabled || covered}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${size}%`,
              height: `${sizeY}%`,
              zIndex: tile.layer + 1,
            }}
            className={`absolute flex items-center justify-center rounded-lg border p-[2%] shadow-sm transition ${
              covered
                ? "border-slate-200 bg-slate-100"
                : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md active:translate-y-0 active:scale-95 disabled:opacity-60"
            }`}
          >
            <Icon className={`h-full w-full ${covered ? "grayscale opacity-60" : ""}`} />
          </button>
        );
      })}
    </div>
  );
}

function PowerButton({
  label,
  count,
  icon,
  onClick,
  disabled,
  gradientClass,
}: {
  label: string;
  count: number;
  icon: ReactNode;
  onClick: () => void;
  disabled: boolean;
  gradientClass: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative flex flex-col items-center gap-1 rounded-xl border py-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md hover:brightness-110 active:translate-y-0 active:opacity-80 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm disabled:hover:brightness-100 ${gradientClass}`}
    >
      <span className="flex h-8 w-8 items-center justify-center text-white">{icon}</span>
      <span className="text-xs font-bold text-white drop-shadow">{label}</span>
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
          {count}
        </span>
      ) : (
        !disabled && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white ring-2 ring-white">
            <PlayIcon className="h-2.5 w-2.5" />
          </span>
        )
      )}
    </button>
  );
}

function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <h2 className="mb-3 text-center text-xl font-extrabold text-blue-900">玩法說明</h2>
        <ul className="mb-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-blue-800">
          <li>盤面上所有方塊都看得見圖案，但只有「沒有被壓住」的方塊才能點擊。</li>
          <li>點擊可點的方塊，圖案會收進下方的收集欄。</li>
          <li>收集欄湊滿 3 個相同圖案即可消除，獲得功德分數。</li>
          <li>收集欄最多放 7 個方塊，放滿還沒消除就挑戰失敗。</li>
          <li>「取消」：撤銷上一次方塊的移動（包含因此消除的分數）。</li>
          <li>「洗牌」：重新打亂盤面剩餘圖案。</li>
          <li>「保管」：把收集欄的方塊暫放到保管欄，最多 {STORAGE_SLOTS} 格，之後點擊保管欄的方塊即可再取出。</li>
          <li>清空所有方塊即可過關！</li>
        </ul>
        <div className="grid grid-cols-4 gap-3">
          {TILE_DEFS.map((def) => {
            const Icon = ICONS[def.id];
            return (
              <div key={def.id} className="flex flex-col items-center gap-1">
                <div className="h-10 w-10">
                  <Icon className="h-full w-full" />
                </div>
                <span className="text-center text-[10px] leading-tight text-blue-600">{def.name}</span>
              </div>
            );
          })}
        </div>
        <button onClick={onClose} className="mt-4 w-full rounded-2xl bg-sky-600 py-2 font-bold text-white transition hover:bg-sky-700 active:scale-95">
          關閉
        </button>
      </div>
    </div>
  );
}

function ResultModal({
  status,
  score,
  onRestart,
  onWatchRevive,
}: {
  status: "won" | "lost";
  score: number;
  onRestart: () => void;
  onWatchRevive: () => void;
}) {
  const won = status === "won";
  const Icon = won ? ICONS.lotus_flower : ICONS.ripple;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6">
      <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto mb-3 h-16 w-16">
          <Icon className="h-full w-full" />
        </div>
        <h2 className="text-2xl font-extrabold text-blue-900">{won ? "功德圓滿！" : "挑戰失敗"}</h2>
        <p className="mt-1 text-sm text-blue-600">{won ? "恭喜清空本關所有方塊" : "收集欄已經放滿了"}</p>
        <p className="mt-3 text-lg font-bold text-blue-800">功德分數：{score}</p>
        {!won && (
          <button
            onClick={onWatchRevive}
            className="mt-5 w-full rounded-2xl bg-gradient-to-b from-rose-400 to-rose-500 py-3 text-base font-bold text-white shadow-md transition hover:brightness-105 hover:shadow-lg active:translate-y-0.5"
          >
            看影片復活，繼續挑戰
          </button>
        )}
        <button
          onClick={onRestart}
          className={`w-full rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 py-3 text-base font-bold text-white shadow-md transition hover:brightness-105 hover:shadow-lg active:translate-y-0.5 ${won ? "mt-5" : "mt-2.5"}`}
        >
          {won ? "下一關" : "回到第 1 關重新開始"}
        </button>
      </div>
    </div>
  );
}

function RewardedVideoModal({
  message,
  onComplete,
  onClose,
}: {
  message: string;
  onComplete: () => void;
  onClose: () => void;
}) {
  // Picked once when the modal opens (not on every re-render from the countdown).
  const [videoId] = useState(() => REWARD_VIDEO_IDS[Math.floor(Math.random() * REWARD_VIDEO_IDS.length)]);
  const [secondsLeft, setSecondsLeft] = useState(
    () => REWARD_VIDEO_SKIP_OPTIONS[Math.floor(Math.random() * REWARD_VIDEO_SKIP_OPTIONS.length)]
  );

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const canSkip = secondsLeft <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-2xl bg-white p-4 text-center shadow-xl">
        <p className="mb-2 text-sm font-bold text-slate-700">{message}</p>
        <div className="mx-auto aspect-[9/16] w-full max-w-[220px] overflow-hidden rounded-xl bg-black">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1`}
            title="獎勵影片"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <button
          onClick={() => canSkip && onComplete()}
          disabled={!canSkip}
          className="mt-4 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white transition hover:brightness-105 active:translate-y-0.5 disabled:opacity-50"
        >
          {canSkip ? "跳過並領取獎勵" : `請稍候 ${secondsLeft} 秒…`}
        </button>
        <button onClick={onClose} className="mt-2 w-full text-xs text-slate-400">
          取消
        </button>
      </div>
    </div>
  );
}
