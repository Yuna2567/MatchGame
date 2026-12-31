"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import Tutorial, { type TourTarget } from "./Tutorial";
import { COLOR_MODES, ColorModeContext, ICONS, TILE_DEFS, TileFace, type ColorMode, type TileType } from "./icons";
import LeaderboardModal from "./LeaderboardModal";
import PrivacyModal from "./PrivacyModal";
import QuizModal from "./QuizModal";
import RankBadge from "./RankBadge";
import RegisterModal from "./RegisterModal";
import ShareModal from "./ShareModal";
import { PointsGained } from "./PointsGained";
import StampEarned from "./StampEarned";
import StartScreen from "./StartScreen";
import { Mark, Sparkle, TitlePill } from "./gameDeco";
import { QuestionIcon } from "./uiIcons";
import Link from "next/link";
import { BarIcon, BarIcons, Dialog, GameBar, GamePage, PauseButton, PauseSheet } from "./GameChrome";
import { ignoreGameKey } from "./KeyHint";
import {
  compareResults,
  formatSeconds,
  formatTools,
  parseChallenge,
  randomSeed,
  seededRandom,
  type Challenge,
  type LevelResult,
} from "../lib/challenge";
import { fetchBoard, submitResult, type BoardData } from "../lib/entries";
import { QUESTIONS } from "../lib/questions";
import { rankFor } from "../lib/rank";
import { earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import { COLOR_MODE_KEY, readPref, writePref } from "../lib/prefs";
import { sound } from "../lib/sound";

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

function BulbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.4 1.3 2.4h5c0-1 .5-1.7 1.3-2.4A6 6 0 0 0 12 3z" />
    </svg>
  );
}

const TUTORIAL_KEY = "matchgame:tutorial-done";
const QUESTION_KEY = "matchgame:next-question";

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

type PowerType = "undo" | "shuffle" | "storage" | "hint";
const POWER_NAMES: Record<PowerType, string> = { undo: "回上一步", shuffle: "洗牌", storage: "保管", hint: "提示" };
type RewardTarget = PowerType | "revive";
type RewardMethod = "video" | "quiz";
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
// Taken in turn, moving on only when a reward is actually claimed.
const REWARD_VIDEO_WAITS = [5, 10, 15];
const FULL_USES = { undo: START_USES, shuffle: START_USES, storage: START_USES, hint: START_USES };

// Every random choice below goes through this, so that buildLevelBoard can
// swap in a seeded generator and reproduce a shared board exactly.
let random: () => number = Math.random;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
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
  let startI = Math.floor(random() * cols);
  let startJ = Math.floor(random() * rows);
  for (let attempt = 0; attempt < cols * rows && blocked.has(key(startI, startJ)); attempt++) {
    startI = Math.floor(random() * cols);
    startJ = Math.floor(random() * rows);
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
    const idx = style === "snake" ? frontier.length - 1 : Math.floor(random() * frontier.length);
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
  const style = random() < 0.5 ? "snake" : "round";
  if (seeds <= 1) return randomBlob(cols, rows, count, style, blocked);
  const perSeed = Math.max(1, Math.round(count / seeds));
  const seen = new Set<number>();
  const all: { i: number; j: number }[] = [];
  for (let s = 0; s < seeds; s++) {
    const want = s === seeds - 1 ? Math.max(1, count - all.length) : perSeed;
    // Each seed can pick its own growth style too, so a split layer often
    // mixes a round mound with a winding tendril rather than two clones.
    const seedStyle = random() < 0.5 ? "snake" : "round";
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
    const fillRatio = k === 0 ? baseMin + random() * (baseMax - baseMin) : upperMin + random() * (upperMax - upperMin);
    const targetCount = Math.max(1, Math.round(cols * rows * fillRatio));
    const seedCap = Math.min(maxSeeds, Math.max(1, Math.floor((cols * rows) / 6)));
    const seeds = k >= 2 && seedCap > 1 && random() < 0.55 ? 1 + Math.floor(random() * seedCap) : 1;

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

function buildLevelBoard(level: number, seed: number): { tiles: BoardTile[]; shape: BoardShape } {
  random = seededRandom(seed);
  try {
    return generateLevelBoard(level);
  } finally {
    random = Math.random;
  }
}

function generateLevelBoard(level: number): { tiles: BoardTile[]; shape: BoardShape } {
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

// Finds the cheapest way to complete a set of three: for each tile type, the
// tiles still needed plus everything stacked on top of them. Returns the uids
// to pick, or null if no set can be finished before the tray fills up.
function findHint(board: BoardTile[], tray: Tile[], storage: Tile[]): string[] | null {
  const pathTo = (tile: BoardTile): Set<string> => {
    const path = new Set([tile.uid]);
    const queue = [tile];
    for (let t = queue.pop(); t; t = queue.pop()) {
      for (const above of board) {
        if (!path.has(above.uid) && above.layer > t.layer && Math.abs(above.x - t.x) < 2 && Math.abs(above.y - t.y) < 2) {
          path.add(above.uid);
          queue.push(above);
        }
      }
    }
    return path;
  };
  // Only the bottom and top tile of each storage column can be picked.
  const reachableStorage = storage.filter((_, i) => i < STORAGE_SLOTS || i + STORAGE_SLOTS >= storage.length);

  let best: Set<string> | null = null;
  for (const { id } of TILE_DEFS) {
    const need = 3 - tray.filter((t) => t.type === id).length;
    const options = [
      ...board.filter((t) => t.type === id).map(pathTo),
      ...reachableStorage.filter((t) => t.type === id).map((t) => new Set([t.uid])),
    ];
    if (options.length < need) continue;
    const plan = new Set<string>();
    for (let n = 0; n < need; n++) {
      const cost = (path: Set<string>) => [...path].filter((uid) => !plan.has(uid)).length;
      // A tile already in the plan (it was covering another one) counts for free.
      options.sort((a, b) => cost(a) - cost(b));
      options.shift()!.forEach((uid) => plan.add(uid));
    }
    if (tray.length + plan.size <= TRAY_SIZE && (!best || plan.size < best.size)) best = plan;
  }
  return best && [...best];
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
  const [usesLeft, setUsesLeft] = useState(FULL_USES);
  const [rewardFor, setRewardFor] = useState<RewardTarget | null>(null);
  // null while the player is still choosing between the two.
  const [rewardMethod, setRewardMethod] = useState<RewardMethod | null>(null);
  const [videoWaitIndex, setVideoWaitIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState<"playing" | "won" | "lost">("playing");
  const [muted, setMuted] = useState(false);
  /** True right after this win earned the 慈濟島 stamp for the first time. */
  const [newStamp, setNewStamp] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [ready, setReady] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [colorMode, setColorMode] = useState<ColorMode>("normal");
  const [showColorMode, setShowColorMode] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [hintUids, setHintUids] = useState<string[]>([]);
  const [noHint, setNoHint] = useState(false);
  const [cleared, setCleared] = useState(0);
  const [entryBoard, setEntryBoard] = useState<BoardData | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [seed, setSeed] = useState(0);
  const [toolsUsed, setToolsUsed] = useState(0);
  const [result, setResult] = useState<LevelResult | null>(null);
  /** 福氣點 from the level that just ended. */
  const [gained, setGained] = useState(0);
  /** The board a lost level already paid out for, so reviving and losing again adds nothing. */
  const lossPaid = useRef("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [showShare, setShowShare] = useState(false);
  // Play time runs from the first tile picked, minus time spent on videos and questions.
  const clock = useRef({ startedAt: 0, pausedAt: 0, pausedMs: 0 });
  const [tourTarget, setTourTarget] = useState<TourTarget | null>(null);
  /** The pause sheet is open; play time stops counting. */
  const [paused, setPaused] = useState(false);

  // Board shuffling uses Math.random(), so it must only run on the client
  // after mount rather than during the initial (prerenderable) render.
  useEffect(() => {
    const incoming = parseChallenge(window.location.search, TILE_DEFS.length);
    const initialLevel = incoming?.level ?? 1;
    const initialSeed = incoming?.seed ?? randomSeed();
    const initial = buildLevelBoard(initialLevel, initialSeed);
    setChallenge(incoming);
    setLevel(initialLevel);
    setSeed(initialSeed);
    setBoard(initial.tiles);
    setShape(initial.shape);
    const savedMode = COLOR_MODES.find((m) => m.id === readPref(COLOR_MODE_KEY));
    if (savedMode) setColorMode(savedMode.id);
    setQuestionIndex((Number(readPref(QUESTION_KEY)) || 0) % QUESTIONS.length);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The game stays fully playable if this fails; sign-up just isn't offered.
  const refreshBoard = () => fetchBoard().then(setEntryBoard, () => {});
  useEffect(() => {
    refreshBoard();
  }, []);

  // Esc (or P) during a level opens the pause sheet, as in every game.
  const pauseKey = useRef(() => {});
  useEffect(() => {
    pauseKey.current = () => {
      if (gameStarted && gameStatus === "playing" && !paused) pauseGame();
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.key === "Escape" || e.key === "p" || e.key === "P") || e.repeat || ignoreGameKey(e)) return;
      e.preventDefault();
      pauseKey.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const play = (fn: () => void) => {
    if (!muted) fn();
  };

  function clearHint() {
    setHintUids([]);
    setNoHint(false);
  }

  // Keeps the rest of a hint lit while it's being followed; any other pick
  // makes it out of date.
  function advanceHint(uid: string) {
    setHintUids((uids) => (uids.includes(uid) ? uids.filter((u) => u !== uid) : []));
    setNoHint(false);
  }

  function handleHint() {
    if (gameStatus !== "playing" || hintUids.length > 0) return;
    const plan = findHint(board, tray, storage);
    // Checked before charging a use or offering a reward, so neither is wasted.
    if (!plan) {
      setNoHint(true);
      play(sound.error);
      return;
    }
    if (usesLeft.hint <= 0) {
      openReward("hint");
      return;
    }
    setNoHint(false);
    setHintUids(plan);
    setUsesLeft((u) => ({ ...u, hint: u.hint - 1 }));
    setToolsUsed((n) => n + 1);
    play(sound.click);
  }

  function startLevel(nextLevel: number, resetScore: boolean, nextSeed: number = randomSeed()) {
    const next = buildLevelBoard(nextLevel, nextSeed);
    setSeed(nextSeed);
    setToolsUsed(0);
    setResult(null);
    clock.current = { startedAt: 0, pausedAt: 0, pausedMs: 0 };
    setLevel(nextLevel);
    setBoard(next.tiles);
    setShape(next.shape);
    setTray([]);
    setStorage([]);
    setHistory([]);
    setUsesLeft(FULL_USES);
    clearHint();
    setGameStatus("playing");
    if (resetScore) {
      setScore(0);
      setCleared(0);
    }
  }

  // Drops the challenge and its link, so a refresh doesn't bring it back.
  function leaveChallenge() {
    if (!challenge) return;
    setChallenge(null);
    window.history.replaceState(null, "", window.location.pathname);
  }

  function handleResultContinue() {
    if (gameStatus === "won") {
      leaveChallenge();
      startLevel(level + 1, false);
    } else if (challenge) {
      startLevel(challenge.level, true, challenge.seed);
    } else {
      startLevel(1, true);
    }
  }

  function openReward(target: RewardTarget, method: RewardMethod | null = null) {
    clock.current.pausedAt = Date.now();
    setRewardFor(target);
    setRewardMethod(method);
  }

  function closeReward() {
    const c = clock.current;
    if (c.startedAt) c.pausedMs += Date.now() - c.pausedAt;
    setRewardFor(null);
  }

  // Each question is used once it has been answered, so cancelling doesn't
  // skip it, and the turn carries over to the next visit.
  function nextQuestion() {
    const next = (questionIndex + 1) % QUESTIONS.length;
    setQuestionIndex(next);
    writePref(QUESTION_KEY, String(next));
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
      const { startedAt, pausedMs } = clock.current;
      setResult({ tools: toolsUsed, seconds: Math.max(1, Math.round((Date.now() - startedAt - pausedMs) / 1000)) });
      setCleared((n) => n + 1);
      submitResult(cleared + 1, score + (matchedType ? 30 : 0)).then(
        (updated) => updated && setEntryBoard(updated),
        () => {}
      );
      setGameStatus("won");
      setNewStamp(earnStamp("match"));
      setGained(earnRoundPoints("match", level));
      play(sound.win);
    } else if (finalTray.length >= TRAY_SIZE || isDeadlocked(newBoard, finalTray, newStorage)) {
      setGameStatus("lost");
      const tried = `${level}:${seed}`;
      setGained(lossPaid.current === tried ? 0 : earnRoundPoints("match", level, { quit: true }));
      lossPaid.current = tried;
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
    if (!clock.current.startedAt) clock.current.startedAt = Date.now();
    pushHistory();
    advanceHint(tile.uid);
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
    advanceHint(uid);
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
    clearHint();
    setToolsUsed((n) => n + 1);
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
    clearHint();
    setToolsUsed((n) => n + 1);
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
    clearHint();
    setToolsUsed((n) => n + 1);
    play(sound.click);
  }

  // When a power-up has run out, clicking it offers a bonus use in exchange
  // for a video or a question instead of just going gray.
  function handlePowerClick(type: PowerType) {
    if (type === "hint") {
      handleHint();
      return;
    }
    if (usesLeft[type] <= 0) {
      openReward(type);
      return;
    }
    if (type === "undo") handleUndo();
    else if (type === "shuffle") handleShuffle();
    else handleStorageButton();
  }

  function revive() {
    // A full tray is what causes a loss. The "revive" only moves the
    // frontmost 3 stuck tiles into storage — just enough to bring the
    // tray back under its limit — the rest stay in the tray exactly as
    // they were, so nothing is lost or needlessly shuffled around.
    const moved = tray.slice(0, 3);
    setStorage((s) => [...s, ...moved]);
    setTray(tray.slice(3));
    setToolsUsed((n) => n + 1);
    clearHint();
    setGameStatus("playing");
    play(sound.click);
  }

  // Finishing the video wait or giving any answer, right or wrong, earns it.
  function handleRewardDone() {
    if (rewardFor === "revive") revive();
    else if (rewardFor) setUsesLeft((u) => ({ ...u, [rewardFor]: u[rewardFor] + 1 }));
    if (rewardMethod === "video") setVideoWaitIndex((i) => (i + 1) % REWARD_VIDEO_WAITS.length);
    else nextQuestion();
    closeReward();
  }

  // The pause sheet is the way out of a level, so leaving always takes a
  // deliberate second tap; its note says the progress resets.
  function pauseGame() {
    clock.current.pausedAt = Date.now();
    setPaused(true);
  }

  function resumeGame() {
    const c = clock.current;
    if (c.startedAt) c.pausedMs += Date.now() - c.pausedAt;
    setPaused(false);
  }

  function handleBackToHome() {
    setPaused(false);
    leaveChallenge();
    startLevel(1, true);
    setGameStarted(false);
  }

  // The first game ever started on this device opens with the tutorial.
  function handleStart() {
    setGameStarted(true);
    if (!readPref(TUTORIAL_KEY)) openTutorial();
  }

  function openTutorial() {
    setShowHelp(false);
    setTourTarget(null);
    setShowTutorial(true);
  }

  function closeTutorial() {
    writePref(TUTORIAL_KEY, "1");
    setShowTutorial(false);
    setTourTarget(null);
  }

  function handleColorModeChange(mode: ColorMode) {
    setColorMode(mode);
    writePref(COLOR_MODE_KEY, mode);
  }

  // Lifts the part of the screen the tutorial is describing above its dark
  // overlay, without letting it be clicked by accident.
  const tourClass = (target: TourTarget) =>
    showTutorial && tourTarget === target ? "pointer-events-none relative z-50 ring-4 ring-(--g-coral)" : "";

  const colorModeModal = showColorMode && (
    <ColorModeModal mode={colorMode} onChange={handleColorModeChange} onClose={() => setShowColorMode(false)} />
  );

  const entryModals = (
    <>
      {showLeaderboard && (
        <LeaderboardModal
          board={entryBoard}
          onDeleted={refreshBoard}
          onShowPrivacy={() => setShowPrivacy(true)}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
      {showRegister && (
        <RegisterModal
          cleared={cleared}
          score={score}
          onRegistered={(updated) => {
            setEntryBoard(updated);
            setShowRegister(false);
            setShowLeaderboard(true);
          }}
          onShowPrivacy={() => setShowPrivacy(true)}
          onClose={() => setShowRegister(false)}
        />
      )}
      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
    </>
  );

  function openLeaderboard() {
    refreshBoard();
    setShowLeaderboard(true);
  }

  const remainingCount = countRemaining(board, tray, storage);

  if (!ready) {
    return (
      <div className="tc-game flex min-h-screen w-full items-center justify-center bg-(--g-page)">
        <p className="text-lg text-(--g-text)">喜氣對對碰載入中...</p>
      </div>
    );
  }

  if (!gameStarted) {
    return (
      <ColorModeContext.Provider value={colorMode}>
        <div data-color-mode={colorMode} className="tc-game min-h-screen w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer">
          <StartScreen
            challenge={challenge}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onStart={handleStart}
            onDecline={() => {
              leaveChallenge();
              startLevel(1, true);
              handleStart();
            }}
            onTutorial={() => {
              setGameStarted(true);
              openTutorial();
            }}
            onColorMode={() => setShowColorMode(true)}
            onLeaderboard={openLeaderboard}
            onPrivacy={() => setShowPrivacy(true)}
          />
          {colorModeModal}
          {entryModals}
        </div>
      </ColorModeContext.Provider>
    );
  }

  return (
    <ColorModeContext.Provider value={colorMode}>
    <div data-color-mode={colorMode} className="tc-game min-h-screen w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer">
      <GamePage
        width="lg:max-w-6xl"
        bar={
          <GameBar
            left={<PauseButton onClick={pauseGame} disabled={gameStatus !== "playing"} />}
            right={
              <BarIcons
                muted={muted}
                onToggleMute={() => setMuted((m) => !m)}
                onColorMode={() => setShowColorMode(true)}
                colorTour={tourClass("display")}
                extra={
                  <BarIcon label="玩法" onClick={() => setShowHelp(true)}>
                    <QuestionIcon className="h-5 w-5" />
                  </BarIcon>
                }
              />
            }
          />
        }
      >
        {/* Phones: one column. Computers (lg): the board on the left, everything else beside it. */}
        <div className="flex w-full flex-col rounded-[28px] bg-(--g-card) p-4 sm:p-6 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_auto_1fr_auto] lg:gap-x-8 lg:p-8">
          <div className="lg:col-start-2 lg:row-start-1">
          {/* status: score, level, rank */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-white py-1 pr-3.5 pl-1" aria-label={`功德分數 ${score}`}>
              <span className="h-7 w-7" aria-hidden="true">
                <ICONS.praying_hands className="h-full w-full" />
              </span>
              <span className="tc-num text-lg leading-none">{score}</span>
            </div>
            <p className="tc-pill text-lg whitespace-nowrap">第 {level} 關</p>
            <RankBadge cleared={cleared} />
          </div>

          {challenge && (
            <p className="mt-3 rounded-2xl bg-(--g-tint) px-3 py-2 text-center text-sm text-(--g-text)">
              {challenge.result
                ? `朋友：${formatTools(challenge.result.tools)}・${formatSeconds(challenge.result.seconds)}`
                : "朋友卡關了，幫忙破關！"}
              <span className="ml-2 text-(--g-muted)">你已用 {toolsUsed} 個</span>
            </p>
          )}
          </div>

          {/* board */}
          <div data-tour="board" className={`mt-4 rounded-3xl bg-(--g-tint) p-3 sm:p-4 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:p-6 ${tourClass("board")}`}>
            <p aria-live="polite" className="mb-3 flex items-center justify-center gap-1 text-sm text-(--g-text)">
              <span className="text-(--g-coral)">◈</span>{" "}
              {noHint
                ? "現在湊不到 3 個，試試洗牌或保管"
                : hintUids.length > 0
                  ? "依序點選發亮的方塊"
                  : `剩餘方塊 ${remainingCount}`}
            </p>
            <PyramidBoard shape={shape} board={board} hintUids={hintUids} onTileClick={handleTileClick} disabled={gameStatus !== "playing"} />
          </div>

          {/* storage row — 3 independent slots, each just the one tile it actually holds */}
          <div className="mt-3 flex items-center justify-center gap-2 rounded-3xl bg-(--g-tint) px-3 pb-2 pt-4 lg:col-start-2 lg:row-start-2 lg:mt-4 lg:self-start">
            <span className="tc-ico h-9 w-9">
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
                const clickable = !!bottomTile && gameStatus === "playing" && tray.length < TRAY_SIZE;
                return (
                  <div key={col} className="relative h-11 w-11">
                    <button
                      onClick={() => bottomTile && handleStorageRetrieve(bottomTile.uid)}
                      disabled={!clickable}
                      className={`absolute inset-x-0 bottom-0 flex h-11 items-center justify-center rounded-xl p-1 transition active:scale-95 ${
                        bottomTile
                          ? "tc-tile disabled:opacity-60"
                          : "bg-white/60"
                      } ${bottomTile && hintUids.includes(bottomTile.uid) ? HINT_CLASS : ""}`}
                      aria-label={bottomTile ? "取出保管的方塊" : "空的保管欄"}
                    >
                      {bottomTile && <TileFace type={bottomTile.type} />}
                    </button>
                    {stacked.length > 0 && (() => {
                      // Regardless of how many tiles are actually stacked
                      // here, only ever show a single peek sliver on top —
                      // just enough to hint "there's more underneath"
                      // without the column growing taller and taller.
                      const topTile = stacked[stacked.length - 1];
                      const stackedClickable = gameStatus === "playing" && tray.length < TRAY_SIZE;
                      return (
                        <button
                          key={topTile.uid}
                          onClick={() => stackedClickable && handleStorageRetrieve(topTile.uid)}
                          disabled={!stackedClickable}
                          style={{ bottom: `${STORAGE_OVERFLOW_PEEK_PX}px`, zIndex: 1 }}
                          className={`tc-tile absolute inset-x-0 flex h-11 items-center justify-center rounded-xl p-1 transition active:scale-95 disabled:opacity-60 ${hintUids.includes(topTile.uid) ? HINT_CLASS : ""}`}
                          aria-label="取出保管的方塊"
                        >
                          <TileFace type={topTile.type} />
                        </button>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>

          {/* computers only: the rules stay in view beside the board */}
          <div className="relative mt-5 hidden self-start rounded-3xl bg-(--g-tint) p-5 pt-6 text-sm leading-relaxed text-(--g-text) lg:col-start-2 lg:row-start-3 lg:block">
            <TitlePill className="absolute -top-3 left-4 text-base">玩法說明</TitlePill>
            <Sparkle className="absolute -top-2.5 right-6 h-5 w-5" />
            <ul className="tc-list space-y-1.5">
              <li>盤面上所有方塊都看得見圖案，但只有「<Mark>沒有被壓住</Mark>」的方塊才能點擊。</li>
              <li>點擊可點的方塊，圖案會收進下方的收集欄。</li>
              <li>收集欄<Mark>湊滿 3 個相同圖案</Mark>即可消除，獲得功德分數。</li>
              <li>收集欄最多放 7 個方塊，放滿還沒消除就挑戰失敗。</li>
            </ul>
          </div>

          {/* tray */}
          <div data-tour="tray" className={`mt-3 rounded-3xl bg-(--g-blush) p-2.5 sm:p-3 lg:col-start-1 lg:row-start-4 lg:mt-4 lg:p-3 ${tourClass("tray")}`}>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: TRAY_SIZE }).map((_, i) => {
                const tile = tray[i];
                return (
                  <div
                    key={i}
                    className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white p-1"
                  >
                    {tile ? (
                      <TileFace type={tile.type} />
                    ) : (
                      <svg viewBox="0 0 100 100" className="h-1/2 w-1/2 opacity-20">
                        <circle cx="50" cy="58" r="11" style={{ fill: "var(--g-navy)" }} />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* power-ups */}
          <div data-tour="powers" className={`mt-3 grid grid-cols-4 gap-2 rounded-xl lg:col-start-2 lg:row-start-4 lg:mt-4 lg:self-end ${tourClass("powers")}`}>
            <PowerButton
              label="回上一步"
              count={usesLeft.undo}
              gradientClass="bg-(--g-pow-1)"
              icon={<UndoIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("undo")}
              disabled={gameStatus === "won" || (usesLeft.undo > 0 && history.length === 0)}
            />
            <PowerButton
              label="洗牌"
              count={usesLeft.shuffle}
              gradientClass="bg-(--g-pow-2)"
              icon={<ShuffleIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("shuffle")}
              disabled={gameStatus !== "playing"}
            />
            <PowerButton
              label="保管"
              count={usesLeft.storage}
              gradientClass="bg-(--g-pow-3)"
              icon={<StorageIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("storage")}
              disabled={
                gameStatus !== "playing" ||
                (usesLeft.storage > 0 && (tray.length === 0 || storage.length >= STORAGE_SLOTS))
              }
            />
            <PowerButton
              label="提示"
              count={usesLeft.hint}
              gradientClass="bg-(--g-pow-4)"
              icon={<BulbIcon className="h-6 w-6" />}
              onClick={() => handlePowerClick("hint")}
              disabled={gameStatus !== "playing"}
            />
          </div>

          {paused && (
            <PauseSheet onResume={resumeGame} onHome={handleBackToHome} note="離開後會從第 1 關重新開始" />
          )}
          {showHelp && <HelpModal onClose={() => setShowHelp(false)} onTutorial={openTutorial} />}
          {colorModeModal}
          {entryModals}
          {showTutorial && <Tutorial onTargetChange={setTourTarget} onFinish={closeTutorial} />}
          {gameStatus !== "playing" && (
            <ResultModal
              status={gameStatus}
              score={score}
              cleared={cleared}
              result={result}
              challenge={challenge}
              onContinue={handleResultContinue}
              onHome={handleBackToHome}
              onRevive={(method) => openReward("revive", method)}
              onShare={() => setShowShare(true)}
              entryBoard={entryBoard}
              onRegister={() => setShowRegister(true)}
              onLeaderboard={openLeaderboard}
              newStamp={newStamp && gameStatus === "won"}
              points={gained}
            />
          )}
          {showShare && <ShareModal challenge={{ level, seed, result }} onClose={() => setShowShare(false)} />}
          {rewardFor && rewardMethod === null && (
            <RewardChoiceModal
              title={rewardFor === "revive" ? "復活，繼續挑戰" : `再得 1 次「${POWER_NAMES[rewardFor]}」`}
              onChoose={setRewardMethod}
              onClose={closeReward}
            />
          )}
          {rewardFor && rewardMethod === "quiz" && (
            <QuizModal
              question={QUESTIONS[questionIndex]}
              reward={rewardFor === "revive" ? "復活，繼續挑戰" : `領取 1 次「${POWER_NAMES[rewardFor]}」`}
              onDone={handleRewardDone}
              onClose={closeReward}
            />
          )}
          {rewardFor && rewardMethod === "video" && (
            <RewardedVideoModal
              message={rewardFor === "revive" ? "看完影片，復活繼續挑戰！" : `看完影片，再得 1 次「${POWER_NAMES[rewardFor]}」！`}
              waitSeconds={REWARD_VIDEO_WAITS[videoWaitIndex]}
              onComplete={handleRewardDone}
              onClose={closeReward}
            />
          )}
        </div>
      </GamePage>
    </div>
    </ColorModeContext.Provider>
  );
}

// A thick ring plus a pulse, so the hint never relies on color alone.
const HINT_CLASS = "ring-4 ring-(--g-coral) hint-pulse";

function PyramidBoard({
  shape,
  board,
  hintUids,
  onTileClick,
  disabled,
}: {
  shape: BoardShape;
  board: BoardTile[];
  hintUids: string[];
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
    <div className="relative isolate mx-auto w-full" style={{ aspectRatio: `${maxX} / ${maxY}` }}>
      {sorted.map((tile) => {
        const covered = isCovered(tile, board);
        const hinted = !covered && hintUids.includes(tile.uid);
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
              // Nothing overlaps an uncovered tile, so lifting it just keeps
              // its neighbors from hiding the hint ring.
              zIndex: hinted ? 1000 : tile.layer + 1,
            }}
            className={`absolute flex items-center justify-center rounded-[22%] p-[2%] transition ${
              covered
                ? "tc-tile-off"
                : "tc-tile enabled:hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:opacity-60"
            } ${hinted ? HINT_CLASS : ""}`}
          >
            <TileFace type={tile.type} dimmed={covered} />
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
      className={`relative flex flex-col items-center gap-1.5 rounded-3xl py-2.5 transition hover:-translate-y-0.5 active:translate-y-0 active:opacity-80 disabled:opacity-50 disabled:hover:translate-y-0 ${gradientClass}`}
    >
      <span className="tc-ico h-10 w-10 [&_svg]:h-5 [&_svg]:w-5">{icon}</span>
      <span className="text-xs text-(--g-text)">{label}</span>
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-(--g-coral-dark) text-[10px] font-bold text-(--g-on-navy) ring-2 ring-(--g-card)">
          {count}
        </span>
      ) : (
        !disabled && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-(--g-coral-dark) text-(--g-on-navy) ring-2 ring-(--g-card)">
            <span className="text-xs leading-none font-bold">?</span>
          </span>
        )
      )}
    </button>
  );
}

function HelpModal({ onClose, onTutorial }: { onClose: () => void; onTutorial: () => void }) {
  return (
    <Dialog
      onClose={onClose}
      labelledBy="help-title"
      outerClass="z-50 bg-[#303c44]/50 p-6"
      className="max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-(--g-card) p-5"
    >
        <h2 id="help-title" className="tc-title mb-3 text-center text-2xl">玩法說明</h2>
        <ul className="tc-list mb-4 space-y-1.5 text-sm leading-relaxed text-(--g-text)">
          <li>盤面上所有方塊都看得見圖案，但只有「沒有被壓住」的方塊才能點擊。</li>
          <li>點擊可點的方塊，圖案會收進下方的收集欄。</li>
          <li>收集欄湊滿 3 個相同圖案即可消除，獲得功德分數。</li>
          <li>收集欄最多放 7 個方塊，放滿還沒消除就挑戰失敗。</li>
          <li>「回上一步」：把剛剛點的方塊放回原位（包含因此消除的分數）。</li>
          <li>「洗牌」：重新打亂盤面剩餘圖案。</li>
          <li>「保管」：把收集欄的方塊暫放到保管欄，最多 {STORAGE_SLOTS} 格，之後點擊保管欄的方塊即可再取出。</li>
          <li>「提示」：讓最容易湊成 3 個的方塊發亮，照著點就能消除。</li>
          <li>每種道具每關各 {START_USES} 次，用完後可以選擇看影片或回答問題，再得 1 次。</li>
          <li>挑戰失敗時，也可以看影片或回答問題復活。答錯也沒關係！</li>
          <li>清空所有方塊即可過關！破 5 關取得銅級，之後每 5 關升一級：銀級、金級、白金、鑽石。</li>
        </ul>
        <div className="grid grid-cols-4 gap-3">
          {TILE_DEFS.map((def) => {
            return (
              <div key={def.id} className="flex flex-col items-center gap-1">
                <div className="h-10 w-10">
                  <TileFace type={def.id} />
                </div>
                <span className="text-center text-[10px] leading-tight text-(--g-text)">{def.name}</span>
              </div>
            );
          })}
        </div>
        <button
          onClick={onTutorial}
          className="tc-btn-3 mt-4 w-full py-2.5"
        >
          重看教學引導
        </button>
        <button onClick={onClose} className="tc-btn mt-2 w-full py-2.5">
          關閉
        </button>
    </Dialog>
  );
}

function RankSummary({ cleared, won }: { cleared: number; won: boolean }) {
  const { name, next, toNext, justReached } = rankFor(cleared);
  return (
    <div className="mt-3 rounded-3xl bg-(--g-tint) p-3 text-sm text-(--g-text)">
      <p className="flex items-center justify-center gap-2 text-base text-(--g-text)">
        {name ? (
          <>
            {won ? (justReached ? "恭喜升級！" : "目前等級") : "最後等級"}
            <RankBadge cleared={cleared} />
          </>
        ) : (
          "尚未取得等級"
        )}
      </p>
      <p className="mt-1.5">
        已破 {cleared} 關{next ? `，再破 ${toNext} 關${name ? "升" : "取得"}${next}` : `，${name}是最高等級！`}
      </p>
    </div>
  );
}

const OUTCOME_TEXT = { win: "你贏了！", lose: "這次朋友略勝一籌", tie: "平手！" };

function ResultModal({
  status,
  score,
  cleared,
  result,
  challenge,
  onContinue,
  onHome,
  onRevive,
  onShare,
  entryBoard,
  onRegister,
  onLeaderboard,
  newStamp,
  points,
}: {
  newStamp: boolean;
  points: number;
  status: "won" | "lost";
  score: number;
  cleared: number;
  result: LevelResult | null;
  challenge: Challenge | null;
  onContinue: () => void;
  onHome: () => void;
  onRevive: (method: RewardMethod) => void;
  onShare: () => void;
  entryBoard: BoardData | null;
  onRegister: () => void;
  onLeaderboard: () => void;
}) {
  const won = status === "won";
  const Icon = won ? ICONS.lotus_flower : ICONS.ripple;
  const rival = challenge?.result;
  const rows = won && result && rival ? [{ who: "你", ...result }, { who: "朋友", ...rival }] : null;
  return (
    // × goes on to the next level after a win, and back to the start screen after a loss.
    <Dialog
      onClose={won ? onContinue : onHome}
      closeLabel={won ? "下一關" : "回遊戲首頁"}
      backdropClose={false}
      labelledBy="result-title"
      outerClass="z-50 bg-[#303c44]/50 p-6"
      className="max-h-[90vh] w-full max-w-xs overflow-y-auto rounded-[28px] bg-(--g-card) p-6 text-center"
    >
        <Sparkle className="absolute top-5 left-6 h-5 w-5" />
        <Sparkle className="absolute top-11 left-11 h-3 w-3" />
        <div className="mx-auto mb-3 h-16 w-16">
          <Icon className="h-full w-full" />
        </div>
        <h2 id="result-title" className="tc-title text-3xl">{won ? "功德圓滿！" : "挑戰失敗"}</h2>
        <p className="mt-1 text-sm text-(--g-text)">{won ? "恭喜清空本關所有方塊" : "收集欄已經放滿了"}</p>
        {newStamp && <StampEarned place="靜思書軒" />}
        <PointsGained n={points} />
        {rows && result && rival ? (
          <div className="mt-3 rounded-3xl bg-(--g-tint) p-3">
            <p className="text-lg text-(--g-coral)">{OUTCOME_TEXT[compareResults(result, rival)]}</p>
            <table className="mt-1 w-full text-sm text-(--g-text)">
              <thead>
                <tr>
                  <td />
                  <th scope="col">道具</th>
                  <th scope="col">時間</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.who}>
                    <th scope="row">{row.who}</th>
                    <td>{row.tools} 個</td>
                    <td>{formatSeconds(row.seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          won &&
          result && (
            <p className="mt-3 text-sm text-(--g-text)">
              {formatTools(result.tools)}・{formatSeconds(result.seconds)}
            </p>
          )
        )}
        <RankSummary cleared={cleared} won={won} />
        <p className="mt-3 text-lg text-(--g-text)">功德分數：<span className="tc-num text-2xl">{score}</span></p>
        {entryBoard?.mine ? (
          <button onClick={onLeaderboard} className="mt-2 text-sm text-(--g-navy) underline decoration-(--tc-yellow) decoration-4 underline-offset-2">
            排行榜第 {entryBoard.mine.place} 名，看排行榜
          </button>
        ) : (
          entryBoard?.open &&
          cleared > 0 && (
            <button onClick={onRegister} className="mt-2 text-sm text-(--g-navy) underline decoration-(--tc-yellow) decoration-4 underline-offset-2">
              留下資料，登上排行榜並取得獎勵資格
            </button>
          )
        )}
        {!won && (
          <div className="mt-5">
            <p className="mb-2 text-sm text-(--g-text)">選一種方式復活，繼續挑戰</p>
            <RewardButtons onChoose={onRevive} />
          </div>
        )}
        <button
          data-autofocus
          onClick={onContinue}
          className={`tc-btn min-h-12 w-full py-3 text-lg ${won ? "mt-5" : "mt-2.5"}`}
        >
          {won ? "下一關" : challenge ? "同一個盤面再試一次" : "回到第 1 關重新開始"}
        </button>
        <button
          onClick={onShare}
          className="tc-btn-3 mt-2.5 min-h-11 w-full py-3 text-base"
        >
          {!won ? "請朋友幫忙破關" : rival ? "回傳挑戰" : "分享給朋友挑戰"}
        </button>
        <Link href="/" className="tc-btn-2 mt-2.5 min-h-11 w-full py-2.5 text-base">
          回慈濟島
        </Link>
    </Dialog>
  );
}

function RewardButtons({ onChoose }: { onChoose: (method: RewardMethod) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {([["video", "看影片"], ["quiz", "回答問題"]] as const).map(([method, label]) => (
        <button
          key={method}
          onClick={() => onChoose(method)}
          className="tc-btn-2 py-3 text-base"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function RewardChoiceModal({
  title,
  onChoose,
  onClose,
}: {
  title: string;
  onChoose: (method: RewardMethod) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      onClose={onClose}
      labelledBy="reward-title"
      outerClass="z-50 bg-[#303c44]/50 p-6"
      closeLabel="取消"
      className="w-full max-w-xs rounded-[28px] bg-(--g-card) p-5 pt-12 text-center"
    >
        <h2 id="reward-title" className="tc-title text-2xl">{title}</h2>
        <p className="mt-1.5 mb-4 text-sm text-(--g-text)">選一種方式就能獲得</p>
        <RewardButtons onChoose={onChoose} />
        <button onClick={onClose} className="mt-4 w-full text-sm text-(--g-muted) hover:text-(--g-text)">
          取消
        </button>
    </Dialog>
  );
}

function RewardedVideoModal({
  message,
  waitSeconds,
  onComplete,
  onClose,
}: {
  message: string;
  waitSeconds: number;
  onComplete: () => void;
  onClose: () => void;
}) {
  // Picked once when the modal opens (not on every re-render from the countdown).
  const [videoId] = useState(() => REWARD_VIDEO_IDS[Math.floor(Math.random() * REWARD_VIDEO_IDS.length)]);
  const [secondsLeft, setSecondsLeft] = useState(waitSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const canSkip = secondsLeft <= 0;

  return (
    <Dialog
      onClose={onClose}
      backdropClose={false}
      label="獎勵影片"
      outerClass="z-50 bg-[#303c44]/70 p-4"
      closeLabel="取消"
      className="w-full max-w-xs rounded-[28px] bg-(--g-card) p-4 pt-12 text-center"
    >
        <p className="mb-2 text-sm text-(--g-text)">{message}</p>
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
          className="tc-btn mt-4 w-full py-2.5 text-sm"
        >
          {canSkip ? "跳過並領取獎勵" : `請稍候 ${secondsLeft} 秒…`}
        </button>
        <button onClick={onClose} className="mt-2 w-full text-xs text-(--g-muted) hover:text-(--g-text)">
          取消
        </button>
    </Dialog>
  );
}
