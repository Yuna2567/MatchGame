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

function GridIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </svg>
  );
}

function DotsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19" cy="12" r="2.2" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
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

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// One single board per level — it just gets bigger/denser (tiles scale down
// a little to fit) as the level climbs, instead of splitting into separate
// groups. Capped high enough that it keeps growing for many levels.
const BOARD_COLS_CAP = 9;
const BOARD_ROWS_CAP = 8;

function levelShape(level: number) {
  const cols0 = Math.min(BOARD_COLS_CAP, 4 + Math.floor((level - 1) / 2));
  const rows0 = Math.min(BOARD_ROWS_CAP, 3 + Math.floor((level - 1) / 2));
  const layers = Math.min(cols0, rows0, 2 + Math.floor((level - 1) / 2));
  return { cols0, rows0, layers: Math.max(2, layers) };
}

// Grows an irregular, organic blob of up to `count` cells inside a cols x rows
// window via random flood-fill — gives each layer its own random silhouette
// instead of a neat centered rectangle, so the stack doesn't look like a
// uniform pyramid.
function randomBlob(cols: number, rows: number, count: number): { i: number; j: number }[] {
  const target = Math.max(1, Math.min(cols * rows, count));
  const key = (i: number, j: number) => i * rows + j;
  const startI = Math.floor(Math.random() * cols);
  const startJ = Math.floor(Math.random() * rows);
  const visited = new Set<number>([key(startI, startJ)]);
  const cells = [{ i: startI, j: startJ }];
  const frontier = [{ i: startI, j: startJ }];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (cells.length < target && frontier.length > 0) {
    const idx = Math.floor(Math.random() * frontier.length);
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

function generatePositions(cols0: number, rows0: number, layers: number) {
  const positions: { layer: number; x: number; y: number }[] = [];
  for (let k = 0; k < layers; k++) {
    const cols = cols0 - k;
    const rows = rows0 - k;
    if (cols < 1 || rows < 1) break;
    // The base layer stays solid (a full floor to build on); higher layers
    // only partially fill their window, with a randomized fill amount and a
    // randomized starting point, so the overall silhouette varies a lot.
    const fillRatio = k === 0 ? 1 : 0.45 + Math.random() * 0.4;
    const targetCount = Math.max(1, Math.round(cols * rows * fillRatio));
    const blob = randomBlob(cols, rows, targetCount);
    blob.forEach(({ i, j }) => positions.push({ layer: k, x: 2 * i + 1 + k, y: 2 * j + 1 + k }));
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
  const allPositions = generatePositions(cols0, rows0, layers);
  const totalSlots = allPositions.length;
  const maxTypes = TILE_DEFS.length;
  const desiredTypes = Math.min(maxTypes, 4 + Math.floor((level - 1) / 2));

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

export default function MatchGame() {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [shape, setShape] = useState<BoardShape>({ cols0: 4, rows0: 3 });
  const [tray, setTray] = useState<Tile[]>([]);
  const [storage, setStorage] = useState<Tile[]>([]);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [usesLeft, setUsesLeft] = useState({ undo: START_USES, shuffle: START_USES, storage: START_USES });
  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState<"playing" | "won" | "lost">("playing");
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [ready, setReady] = useState(false);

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
    } else if (finalTray.length >= TRAY_SIZE) {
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
    const last = tray[tray.length - 1];
    setTray(tray.slice(0, -1));
    setStorage((s) => [...s, last]);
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

  function handleReset() {
    if (typeof window !== "undefined") {
      const ok = window.confirm("要重新開始遊戲嗎？將回到第 1 關，分數也會歸零。");
      if (!ok) return;
    }
    startLevel(1, true);
  }

  const remainingCount = countRemaining(board, tray, storage);

  if (!ready) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-gradient-to-b from-pink-200 via-fuchsia-200 to-sky-200">
        <p className="text-lg font-bold text-fuchsia-900">功德對對碰載入中...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full touch-manipulation select-none bg-gradient-to-b from-pink-200 via-fuchsia-200 to-sky-200">
      <div
        className="mx-auto flex min-h-screen w-full max-w-md flex-col px-3 sm:px-4"
        style={{
          paddingTop: "max(1rem, env(safe-area-inset-top))",
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        {/* top bar */}
        <header className="flex items-center justify-between">
          <button
            onClick={handleReset}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-fuchsia-600 shadow active:scale-95"
            aria-label="返回"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-fuchsia-600 shadow" aria-label="關卡選單">
              <GridIcon className="h-[18px] w-[18px]" />
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-fuchsia-600 shadow" aria-label="更多">
              <DotsIcon className="h-5 w-5" />
            </button>
            <button
              onClick={handleReset}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-fuchsia-600 shadow active:scale-95"
              aria-label="重新開始"
            >
              <CloseIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        {/* board card, with score/level/help badges docked on its edges instead of a separate row */}
        <div className="relative mt-7 flex-1">
          <div className="absolute -top-5 left-1/2 z-20 -translate-x-1/2 rounded-full border-b-4 border-amber-600 bg-gradient-to-b from-amber-400 to-yellow-500 px-6 py-1.5 shadow-md">
            <p className="text-base font-extrabold whitespace-nowrap text-amber-900">第 {level} 關</p>
          </div>

          <div className="rounded-[2rem] border-4 border-pink-300/80 bg-white/90 p-3 pt-6 shadow-inner sm:p-4 sm:pt-7">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 rounded-full bg-fuchsia-50 py-1 pr-3 pl-1.5 shadow-sm">
                <span className="h-6 w-6">
                  <ICONS.coin className="h-full w-full" />
                </span>
                <span className="text-sm font-extrabold text-fuchsia-900">{score}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowHelp(true)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-fuchsia-50 text-fuchsia-600 shadow-sm active:scale-95"
                  aria-label="玩法"
                >
                  <QuestionIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setMuted((m) => !m)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-fuchsia-50 text-fuchsia-600 shadow-sm active:scale-95"
                  aria-label="音效開關"
                >
                  {muted ? <SpeakerOffIcon className="h-4 w-4" /> : <SpeakerOnIcon className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <p className="mb-3 flex items-center justify-center gap-1 text-sm font-bold text-fuchsia-800">
              <span className="text-pink-400">◈</span> 剩餘方塊 {remainingCount}
            </p>
            <PyramidBoard shape={shape} board={board} onTileClick={handleTileClick} disabled={gameStatus !== "playing"} />
          </div>

          {/* storage pouch docked on the board card's edge instead of its own full-width bar */}
          <div className="absolute -right-2 bottom-6 z-20 flex flex-col items-center gap-1.5 rounded-2xl border-2 border-amber-400/70 bg-white/95 p-1.5 shadow-md">
            <StorageIcon className="h-4 w-4 text-amber-600" />
            {Array.from({ length: STORAGE_SLOTS }).map((_, i) => {
              const tile = storage[i];
              const Icon = tile ? ICONS[tile.type] : null;
              const clickable = !!tile && gameStatus === "playing" && tray.length < TRAY_SIZE;
              return (
                <button
                  key={i}
                  onClick={() => tile && handleStorageRetrieve(tile.uid)}
                  disabled={!clickable}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 p-1 transition active:scale-95 ${
                    tile
                      ? "border-amber-500 bg-gradient-to-b from-[#fffaf0] to-[#f3deb8] shadow disabled:opacity-60"
                      : "border-dashed border-amber-300/60 bg-amber-50/40"
                  }`}
                  aria-label={tile ? "取出保管的方塊" : "空的保管欄"}
                >
                  {Icon && <Icon className="h-full w-full" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* tray — fanned out like a hand of cards instead of a flat row */}
        <div className="relative mt-6 h-24 sm:h-28">
          {Array.from({ length: TRAY_SIZE }).map((_, i) => {
            const tile = tray[i];
            const Icon = tile ? ICONS[tile.type] : null;
            const t = (i - (TRAY_SIZE - 1) / 2) / ((TRAY_SIZE - 1) / 2);
            const leftPct = 50 + t * 42;
            const topPct = 30 + t * t * 55;
            const rotateDeg = t * 14;
            return (
              <div
                key={i}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: `translate(-50%, -50%) rotate(${rotateDeg}deg)`,
                  zIndex: 10 - Math.abs(i - (TRAY_SIZE - 1) / 2),
                }}
                className="absolute flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border-2 border-purple-800/80 bg-white p-1.5 shadow-lg sm:h-16 sm:w-16"
              >
                {Icon ? (
                  <Icon className="h-full w-full" />
                ) : (
                  <svg viewBox="0 0 100 100" className="h-1/2 w-1/2 opacity-20">
                    <circle cx="50" cy="58" r="11" fill="#86198f" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>

        {/* spacer so the floating action buttons never sit on top of the tray */}
        <div className="h-56" />

        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
        {gameStatus !== "playing" && (
          <ResultModal
            status={gameStatus}
            score={score}
            onRestart={() => (gameStatus === "won" ? startLevel(level + 1, false) : startLevel(1, true))}
          />
        )}
      </div>

      {/* floating power-up cluster, pinned to a corner instead of a fixed bottom row */}
      <div
        className="fixed right-4 z-30 flex flex-col gap-3"
        style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <PowerButton
          label="取消"
          count={usesLeft.undo}
          gradientClass="bg-gradient-to-b from-orange-400 to-orange-500 border-orange-700"
          icon={<UndoIcon className="h-5 w-5" />}
          onClick={handleUndo}
          disabled={usesLeft.undo <= 0 || history.length === 0}
        />
        <PowerButton
          label="洗牌"
          count={usesLeft.shuffle}
          gradientClass="bg-gradient-to-b from-pink-400 to-fuchsia-500 border-fuchsia-700"
          icon={<ShuffleIcon className="h-5 w-5" />}
          onClick={handleShuffle}
          disabled={usesLeft.shuffle <= 0 || gameStatus !== "playing"}
        />
        <PowerButton
          label="保管"
          count={usesLeft.storage}
          gradientClass="bg-gradient-to-b from-amber-400 to-yellow-500 border-yellow-700"
          icon={<StorageIcon className="h-5 w-5" />}
          onClick={handleStorageButton}
          disabled={gameStatus !== "playing" || usesLeft.storage <= 0 || tray.length === 0 || storage.length >= STORAGE_SLOTS}
        />
      </div>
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
            className={`absolute flex items-center justify-center rounded-lg border-2 p-[2%] shadow-md transition ${
              covered
                ? "border-amber-300/70 bg-[#f6e8c8]"
                : "border-amber-700/70 bg-gradient-to-b from-[#fffaf0] to-[#f3deb8] active:scale-95 disabled:opacity-60"
            }`}
          >
            {!covered && <span className="absolute left-[8%] top-[8%] h-[8%] w-[8%] rounded-full bg-white/80" />}
            <Icon className={`h-full w-full drop-shadow-sm ${covered ? "grayscale opacity-60" : ""}`} />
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
      className={`relative flex h-14 w-14 items-center justify-center rounded-full border-b-4 shadow-lg transition active:translate-y-0.5 active:border-b-2 disabled:opacity-50 ${gradientClass}`}
    >
      <span className="absolute right-full mr-2 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-gray-700 shadow">
        {label}
      </span>
      <span className="flex h-6 w-6 items-center justify-center text-white">{icon}</span>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
          {count}
        </span>
      )}
    </button>
  );
}

function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-3xl border-4 border-pink-300 bg-pink-50 p-5 shadow-2xl"
      >
        <h2 className="mb-3 text-center text-xl font-extrabold text-fuchsia-900">玩法說明</h2>
        <ul className="mb-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fuchsia-800">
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
                <span className="text-center text-[10px] leading-tight text-fuchsia-600">{def.name}</span>
              </div>
            );
          })}
        </div>
        <button onClick={onClose} className="mt-4 w-full rounded-2xl bg-fuchsia-500 py-2 font-bold text-white active:scale-95">
          關閉
        </button>
      </div>
    </div>
  );
}

function ResultModal({ status, score, onRestart }: { status: "won" | "lost"; score: number; onRestart: () => void }) {
  const won = status === "won";
  const Icon = won ? ICONS.lotus_flower : ICONS.ripple;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6">
      <div className="w-full max-w-xs rounded-3xl border-4 border-pink-300 bg-gradient-to-b from-pink-50 to-pink-100 p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 h-16 w-16">
          <Icon className="h-full w-full" />
        </div>
        <h2 className="text-2xl font-extrabold text-fuchsia-900">{won ? "功德圓滿！" : "挑戰失敗"}</h2>
        <p className="mt-1 text-sm text-fuchsia-600">{won ? "恭喜清空本關所有方塊" : "收集欄已經放滿了，將從第 1 關重新開始"}</p>
        <p className="mt-3 text-lg font-bold text-fuchsia-800">功德分數：{score}</p>
        <button
          onClick={onRestart}
          className="mt-5 w-full rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 py-3 text-base font-bold text-white shadow-md active:translate-y-0.5"
        >
          {won ? "下一關" : "回到第 1 關再試一次"}
        </button>
      </div>
    </div>
  );
}
