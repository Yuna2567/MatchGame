"use client";

import Link from "next/link";
import { ShareButton } from "./ShareDialog";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { TILE_DEFS, type ColorMode } from "./icons";
import { BackToIsland, BarIcons, BarScore, GameBar, GamePage, PauseButton, PauseSheet } from "./GameChrome";
import {
  COLS,
  EASY_COLS,
  EASY_ROWS,
  LINES_PER_LEVEL,
  ROWS,
  dropped,
  emptyBoard,
  fallInterval,
  levelFor,
  linePoints,
  lock,
  moved,
  newBag,
  rollFu,
  rotated,
  shapeOf,
  spawn,
  type Board,
  type Piece,
  FU_BONUS,
} from "../lib/blocks";
import { BLOCKS_GOAL_LINES, earnStamp } from "../lib/island";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
import StampPopup from "./StampPopup";
import { ReviveBox } from "./Revive";
import { EASY_FALL, useEasy } from "../lib/easy";
import { PointsGained } from "./PointsGained";
import { Kbd, KeyRow } from "./KeyHint";
import { MoveIcon } from "./uiIcons";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { earnRoundPoints } from "../lib/points";
import { sound } from "../lib/sound";
import { bestKey } from "../lib/board";
import { GameRank, RankButton } from "./GameBoard";

/** How long a landed piece can still slide before it locks. */
const LOCK_DELAY_MS = 500;
/** Moves that restart the lock delay, so a piece can't be stalled forever. */
const MAX_LOCK_RESETS = 15;
const REPEAT_DELAY_MS = 170;
const REPEAT_EVERY_MS = 55;

type Screen = "start" | "playing" | "paused" | "over";
type Action = "left" | "right" | "down" | "rotate" | "drop" | "swap";

interface Game {
  board: Board;
  piece: Piece;
  queue: number[];
  score: number;
  lines: number;
  fallMs: number;
  groundedMs: number;
  lockResets: number;
  /** Rows that just cleared, for a brief flash on the rows that slid in. */
  flash: number;
  /** The piece set aside with 換一個, if any. */
  held: number | null;
  /** 換一個 works once per piece, so it can't be used to stall forever. */
  canSwap: boolean;
  /** 長輩模式: the small well, easy pieces, and it never gets faster. */
  easy: boolean;
  /** Pieces brought in so far, so the 福 block doesn't turn up right away. */
  pieces: number;
}

function newGame(random: () => number = Math.random, easy = false): Game {
  const queue = [...newBag(random, easy), ...newBag(random, easy)];
  const cols = easy ? EASY_COLS : COLS;
  return {
    easy,
    board: emptyBoard(cols, easy ? EASY_ROWS : ROWS),
    piece: spawn(queue.shift()!, false, cols),
    queue,
    score: 0,
    lines: 0,
    fallMs: 0,
    groundedMs: 0,
    lockResets: 0,
    flash: 0,
    held: null,
    canSwap: true,
    pieces: 1,
  };
}

/** Takes the next kind from the queue, topping it up when it runs low. */
function nextKind(g: Game): number {
  if (g.queue.length < 7) g.queue.push(...newBag(Math.random, g.easy));
  return g.queue.shift()!;
}

/** A soft tint for the well that changes with the level (normal colours only). */
const TONES = 5;
const toneFor = (level: number) => ((level - 1) % TONES) + 1;
const BLOCK_STYLE = `
/* Board width: fits a phone beside the side column, and grows on a computer. */
:root { --blk-board-w: min(calc(100vw - 140px), calc((100dvh - 296px) / 2), 270px); }
@media (min-width: 1024px) {
  :root { --blk-board-w: min(calc((100dvh - 190px) / 2), 360px); }
}
[data-color-mode="normal"] {
  --blk-tone-2: #f3dedf;
  --blk-tone-3: #f4edd7;
  --blk-tone-4: #dfe6f8;
  --blk-tone-5: #fbf1c4;
}
/* Flat rounded cell: the piece's colour with one slightly darker flat band
   along the bottom for depth (no outline, no glint, no gradient). */
span.block-cell {
  position: relative;
  border-radius: 26%;
  box-shadow: inset 0 -0.16em 0 rgb(0 0 0 / 0.1);
}
.blk-fu {
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  line-height: 1;
  font-size: min(3.2vw, 1.6dvh, 15px);
  color: var(--g-coral-dark);
}
.blk-fu::before { display: none; }
.blk-fu > span {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 82%;
  height: 82%;
  border-radius: 30%;
  background: var(--block-well);
}
.blk-burst {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  background: var(--block-well);
  animation: blk-burst 0.7s ease-out forwards;
}
.blk-spark {
  position: absolute;
  top: 50%;
  width: 6px;
  height: 6px;
  margin: -3px 0 0 -3px;
  border-radius: 999px;
  background: var(--g-coral-dark);
  animation: blk-spark 0.7s ease-out forwards;
}
@keyframes blk-burst {
  0% { opacity: 0.95; transform: scaleY(1); }
  100% { opacity: 0; transform: scaleY(2.4); }
}
@keyframes blk-spark {
  0% { opacity: 1; transform: translate(0, 0) scale(1); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.4); }
}
@media (prefers-reduced-motion: reduce) {
  .blk-burst, .blk-spark { animation: blk-fade 0.5s forwards; }
}
@keyframes blk-fade { to { opacity: 0; } }
`;
const SPARKS = [
  { x: 10, dx: "-6px", dy: "-16px" },
  { x: 25, dx: "4px", dy: "-20px" },
  { x: 40, dx: "-4px", dy: "18px" },
  { x: 55, dx: "6px", dy: "-18px" },
  { x: 70, dx: "-6px", dy: "16px" },
  { x: 85, dx: "5px", dy: "-14px" },
];

const pieceColor = (kind: number) => `var(--piece-${kind})`;

function MiniPiece({ kind, size = 16 }: { kind: number; size?: number }) {
  const cells = shapeOf(kind);
  const rows = cells.filter((row) => row.some(Boolean));
  const cols = cells[0].map((_, c) => c).filter((c) => cells.some((row) => row[c]));
  return (
    <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${cols.length}, ${size}px)` }}>
      {rows.flatMap((row, r) =>
        cols.map((c) => (
          <span
            key={`${r}-${c}`}
            className={row[c] ? "block-cell" : ""}
            style={{ width: size, height: size, background: row[c] ? pieceColor(kind) : "transparent" }}
          />
        ))
      )}
    </div>
  );
}

function ControlButton({
  label,
  icon,
  onPress,
  repeat = false,
  wide = false,
  keyHint,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  repeat?: boolean;
  wide?: boolean;
  /** The keyboard key that does the same, shown on computers only. */
  keyHint?: string;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const press = () => {
    onPress();
    if (!repeat) return;
    stop();
    const again = () => {
      onPress();
      timer.current = setTimeout(again, REPEAT_EVERY_MS);
    };
    timer.current = setTimeout(again, REPEAT_DELAY_MS);
  };
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        press();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      // Keyboard users press it with Enter/Space; pointers are handled above.
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onPress();
        }
      }}
      className={`relative flex cursor-pointer touch-none flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95 ${
        wide ? "bg-(--g-navy) text-(--g-on-navy) hover:bg-(--g-navy-deep)" : "bg-(--g-tint) text-(--g-text) hover:bg-[color-mix(in_srgb,var(--g-tint),var(--g-coral)_14%)]"
      }`}
    >
      {keyHint && <Kbd className="absolute top-1 right-1 text-(--g-text)">{keyHint}</Kbd>}
      <span className="text-2xl leading-none" aria-hidden="true">
        {icon}
      </span>
      <span className="text-xs">{label}</span>
    </button>
  );
}

export default function BlockGame() {
  const easy = useEasy();
  const recordKey = bestKey("blocks", easy);
  const slower = easy ? EASY_FALL : 1;
  const [screen, setScreen] = useState<Screen>("start");
  const [colorMode, setColorMode] = useState<ColorMode>("normal");
  const [showColorMode, setShowColorMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  /** Set when this game earned the 慈濟島 stamp; shown at game over. */
  const [newStamp, setNewStamp] = useState(false);
  /** Open the moment the goal is reached; the game is paused under it. */
  const [stampPopup, setStampPopup] = useState(false);
  const stampPopupRef = useRef(false);
  const closeStampPopup = () => {
    stampPopupRef.current = false;
    setStampPopup(false);
    go("playing");
  };
  const [blessing, setBlessing] = useState<string | null>(null);
  /** Full rows a 福 block just helped to clear, for a short burst on the board. */
  const [burst, setBurst] = useState<{ rows: number[]; n: number } | null>(null);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A finger on the board: where it last counted, and which piece it holds. */
  const swipe = useRef<{ x: number; y: number; y0: number; t: number; piece: number; moved: boolean } | null>(null);
  const [, setFrame] = useState(0);
  // Placeholder until the first start: random numbers can't be drawn while
  // the page is prerendered, and this game is never shown anyway.
  const game = useRef<Game>(newGame(() => 0));
  const screenRef = useRef<Screen>("start");
  const mutedRef = useRef(false);
  const blessingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const redraw = useCallback(() => setFrame((f) => f + 1), []);
  const play = useCallback((fn: () => void) => {
    if (!mutedRef.current) fn();
  }, []);

  const go = useCallback((next: Screen) => {
    screenRef.current = next;
    setScreen(next);
  }, []);

  useEffect(() => {
    const mode = readColorMode();
    if (mode) setColorMode(mode);
    setBest(Number(readPref(recordKey)) || 0);
  }, [recordKey]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  /** 福氣點 earned by the round that just ended. */
  const [gained, setGained] = useState(0);
  /** Score already paid for in this round, when 復活 carries it on. */
  const paidRef = useRef(0);
  const endGame = useCallback(() => {
    const g = game.current;
    play(sound.lose);
    const previous = Number(readPref(recordKey)) || 0;
    if (g.score > previous) {
      writePref(recordKey, String(g.score));
      setBest(g.score);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
    setGained(earnRoundPoints("blocks", g.lines, { paid: paidRef.current }));
    paidRef.current = g.lines;
    go("over");
  }, [go, play, recordKey]);

  /** Locks the current piece, clears rows and brings in the next one. */
  const settle = useCallback(() => {
    const g = game.current;
    const level = levelFor(g.lines);
    const result = lock(g.board, g.piece);
    g.board = result.board;
    if (result.toppedOut) {
      redraw();
      endGame();
      return;
    }
    const n = result.cleared.length;
    let earned = false;
    if (n > 0) {
      g.lines += n;
      earned = g.lines >= BLOCKS_GOAL_LINES && earnStamp("blocks");
      if (earned) setNewStamp(true);
      const fu = result.fuRows.length > 0;
      g.score += linePoints(n, level) + result.fuRows.length * FU_BONUS;
      g.flash += 1;
      const levelUp = levelFor(g.lines) > level;
      play(n >= 4 || fu ? sound.win : sound.match);
      if (levelUp) play(sound.win);
      const word = TILE_DEFS[Math.floor(Math.random() * TILE_DEFS.length)].name;
      setBlessing(
        fu ? `福到了！多 ${result.fuRows.length * FU_BONUS} 分` : n >= 4 ? `${word}！四行全消` : levelUp ? `${word}・第 ${levelFor(g.lines)} 級` : word
      );
      if (fu) {
        setBurst((b) => ({ rows: result.fuRows, n: (b?.n ?? 0) + 1 }));
        if (burstTimer.current) clearTimeout(burstTimer.current);
        burstTimer.current = setTimeout(() => setBurst(null), 750);
      }
      if (blessingTimer.current) clearTimeout(blessingTimer.current);
      blessingTimer.current = setTimeout(() => setBlessing(null), 1300);
    } else {
      play(sound.click);
    }
    g.piece = spawn(nextKind(g), rollFu(g.pieces), g.board[0].length);
    g.pieces += 1;
    g.fallMs = 0;
    g.groundedMs = 0;
    g.lockResets = 0;
    g.canSwap = true;
    redraw();
    if (!moved(g.board, g.piece, 0, 0)) return endGame();
    if (earned) {
      stampPopupRef.current = true;
      setStampPopup(true);
      go("paused");
    }
  }, [endGame, go, play, redraw]);

  /** 復活: the upper half of the board is emptied and the round goes on. */
  const revive = useCallback(() => {
    const g = game.current;
    g.board = g.board.map((row, y) => (y < g.board.length / 2 ? row.map(() => 0) : row));
    g.piece = spawn(nextKind(g), rollFu(g.pieces), g.board[0].length);
    g.pieces += 1;
    g.fallMs = 0;
    g.groundedMs = 0;
    g.lockResets = 0;
    g.canSwap = true;
    setNewBest(false);
    play(sound.click);
    redraw();
    go("playing");
  }, [go, play, redraw]);

  // Applies a player move. A successful move on the ground restarts the lock
  // delay, which is what lets a piece slide under an overhang.
  const act = useCallback(
    (kind: Action) => {
      if (screenRef.current !== "playing") return;
      const g = game.current;
      if (kind === "swap") {
        // First use sets the piece aside and brings in the next one; after
        // that it trades places with the one set aside.
        if (!g.canSwap) return;
        const current = g.piece.kind;
        if (g.held === null) {
          g.piece = spawn(nextKind(g), false, g.board[0].length);
        } else {
          g.piece = spawn(g.held, false, g.board[0].length);
        }
        g.held = current;
        g.canSwap = false;
        g.fallMs = 0;
        g.groundedMs = 0;
        g.lockResets = 0;
        play(sound.click);
        redraw();
        if (!moved(g.board, g.piece, 0, 0)) endGame();
        return;
      }
      if (kind === "drop") {
        const landed = dropped(g.board, g.piece);
        g.score += (landed.y - g.piece.y) * 2;
        g.piece = landed;
        settle();
        return;
      }
      if (kind === "down") {
        const next = moved(g.board, g.piece, 0, 1);
        if (next) {
          g.piece = next;
          g.score += 1;
          g.fallMs = 0;
        } else {
          settle();
          return;
        }
        redraw();
        return;
      }
      const next =
        kind === "rotate" ? rotated(g.board, g.piece) : moved(g.board, g.piece, kind === "left" ? -1 : 1, 0);
      if (!next) return;
      g.piece = next;
      if (g.groundedMs > 0 && g.lockResets < MAX_LOCK_RESETS) {
        g.groundedMs = 0;
        g.lockResets += 1;
      }
      redraw();
    },
    [endGame, play, redraw, settle]
  );

  // The clock: gravity and the lock delay.
  useEffect(() => {
    if (screen !== "playing") return;
    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - last, 100);
      last = now;
      const g = game.current;
      const below = moved(g.board, g.piece, 0, 1);
      if (below) {
        g.groundedMs = 0;
        g.fallMs += dt;
        if (g.fallMs >= (g.easy ? fallInterval(1) : fallInterval(levelFor(g.lines), g.lines % LINES_PER_LEVEL)) * slower) {
          g.fallMs = 0;
          g.piece = below;
          redraw();
        }
      } else {
        g.groundedMs += dt;
        if (g.groundedMs >= LOCK_DELAY_MS * (g.easy ? 2 : 1)) settle();
      }
      if (screenRef.current === "playing") raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [screen, redraw, settle, slower]);

  // Pause when the player switches away, so they don't come back to a loss.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && screenRef.current === "playing") go("paused");
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showColorMode || stampPopupRef.current) return;
      const map: Record<string, Action> = {
        c: "swap",
        C: "swap",
        Shift: "swap",
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowDown: "down",
        ArrowUp: "rotate",
        x: "rotate",
        X: "rotate",
        " ": "drop",
      };
      if ((e.key === "p" || e.key === "P" || e.key === "Escape") && screenRef.current === "playing") {
        e.preventDefault();
        go("paused");
        return;
      }
      const action = map[e.key];
      if (!action || screenRef.current !== "playing") return;
      e.preventDefault();
      act(action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, go, showColorMode]);

  useEffect(
    () => () => {
      if (blessingTimer.current) clearTimeout(blessingTimer.current);
      if (burstTimer.current) clearTimeout(burstTimer.current);
    },
    []
  );

  const start = () => {
    game.current = newGame(Math.random, easy);
    setBlessing(null);
    setBurst(null);
    setNewBest(false);
    setNewStamp(false);
    play(sound.click);
    go("playing");
    // Restarting mid-game keeps the screen at "playing", so draw explicitly.
    redraw();
  };

  const changeColorMode = (mode: ColorMode) => {
    setColorMode(mode);
    writePref(COLOR_MODE_KEY, mode);
  };

  const g = game.current;
  const level = levelFor(g.lines);

  // Opening the colour settings mid-round pauses first, so nothing falls meanwhile.
  const barIcons = (
    <BarIcons
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onColorMode={() => {
        if (screenRef.current === "playing") go("paused");
        setShowColorMode(true);
      }}
    />
  );

  const colorModeModal = showColorMode && (
    <ColorModeModal
      inRound={screen !== "start"}
      mode={colorMode}
      onChange={changeColorMode}
      onClose={() => setShowColorMode(false)}
      preview={() => (
        <span className="flex items-end gap-3">
          {[3, 2, 6, 4, 5].map((kind) => (
            <MiniPiece key={kind} kind={kind} size={11} />
          ))}
        </span>
      )}
    />
  );

  const controls = (
    <>
      <ControlButton label="左移" icon={<MoveIcon id="left" className="h-7 w-7" />} onPress={() => act("left")} repeat keyHint="←" />
      <ControlButton label="右移" icon={<MoveIcon id="right" className="h-7 w-7" />} onPress={() => act("right")} repeat keyHint="→" />
      <ControlButton label="旋轉" icon={<MoveIcon id="rotate" className="h-7 w-7" />} onPress={() => act("rotate")} keyHint="↑" />
      <ControlButton label="加速" icon={<MoveIcon id="down" className="h-7 w-7" />} onPress={() => act("down")} repeat keyHint="↓" />
      <ControlButton label="換一個" icon={<MoveIcon id="swap" className="h-7 w-7" />} onPress={() => act("swap")} keyHint="C" />
      <ControlButton label="到底" icon={<MoveIcon id="drop" className="h-7 w-7" />} onPress={() => act("drop")} wide keyHint="Space" />
    </>
  );

  if (screen === "start") {
    return (
      <div
        data-color-mode={colorMode}
        className="tc-game min-h-dvh w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
      >
        <GamePage bar={<GameBar left={<BackToIsland />} right={barIcons} />}>
          <div className="w-full rounded-[28px] bg-(--g-card) p-4 sm:p-5 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10 lg:p-8">
            <div className="start-panel relative flex h-60 items-end justify-center gap-1 overflow-hidden rounded-2xl pb-6 lg:h-full lg:min-h-[30rem] lg:items-center lg:pb-0">
              <div aria-hidden="true" className="flex items-end gap-1.5 lg:mt-16 lg:scale-[1.7]">
                <div className="mb-[42px] -rotate-12"><MiniPiece kind={3} size={20} /></div>
                <div><MiniPiece kind={1} size={20} /></div>
                <div className="mb-[21px] rotate-6"><MiniPiece kind={5} size={20} /></div>
              </div>
            </div>
            <div className="relative">
            <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
            <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
            <h1 className="tc-title mt-6 text-center text-4xl lg:mt-0 lg:text-6xl">福氣方塊</h1>
            <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
            <p className="mt-3 text-center text-base text-(--g-text) lg:text-lg"><Mark>排滿一整行</Mark>就消除，收下一句祝福</p>
            {best > 0 && <p className="mt-2 text-center text-sm text-(--g-muted)">最高分 <span className="tc-num text-base">{best}</span></p>}
            <button data-enter onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
              開始遊戲
            </button>
            <RankButton game="blocks" />
            <div className="relative mt-8 rounded-3xl bg-(--g-tint) p-4 pt-6 text-sm leading-relaxed text-(--g-text) lg:p-5 lg:pt-7">
              <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
              <ul className="tc-list space-y-1">
                <li>方塊會從上面慢慢掉下來。</li>
                <li>用按鈕左右移動、旋轉，讓它擺進空位。</li>
                <li className="lg:hidden">也可以直接在盤面上<Mark>用手指滑</Mark>：左右滑是移動，點一下是旋轉，快速往下滑就到底。</li>
                <li><Mark>一整行排滿</Mark>就會消除並得分，一次消越多行分數越高。</li>
                {!easy && <li>每消 10 行升一級，方塊會掉得更快，盤面的底色也會換。</li>}
                <li>偶爾會有帶「福」字的方塊，用它湊滿一行，<Mark>多 {FU_BONUS} 分</Mark>。</li>
                <li>不想要現在這個方塊，可以按「換一個」先收起來，之後再換回來用。每個方塊只能換一次。</li>
                <li>方塊堆到最上面就結束。</li>
              </ul>
              <ul className="mt-3 hidden grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-(--g-muted) lg:grid">
                <KeyRow keys={["←", "→"]}>左移、右移</KeyRow>
                <KeyRow keys={["↑"]}>旋轉</KeyRow>
                <KeyRow keys={["↓"]}>加速</KeyRow>
                <KeyRow keys={["Space"]}>到底</KeyRow>
                <KeyRow keys={["C"]}>換一個</KeyRow>
                <KeyRow keys={["Esc"]}>暫停（也可以按 P）</KeyRow>
              </ul>
            </div>
            </div>
          </div>
        </GamePage>
        {colorModeModal}
      </div>
    );
  }

  // Board with the falling piece and its landing shadow drawn in.
  const ghost = dropped(g.board, g.piece);
  const view: { kind: number; ghost: boolean; fu: boolean }[][] = g.board.map((row) =>
    row.map((kind) => ({ kind, ghost: false, fu: false }))
  );
  const paint = (p: Piece, isGhost: boolean) =>
    p.cells.forEach((row, r) =>
      row.forEach((filled, c) => {
        const y = p.y + r;
        if (filled && y >= 0) view[y][p.x + c] = { kind: p.kind, ghost: isGhost, fu: filled === 2 && !isGhost };
      })
    );
  const well = `color-mix(in srgb, var(--block-well) 55%, var(--blk-tone-${toneFor(level)}, var(--block-well)))`;
  if (screen === "playing" || screen === "paused") {
    paint(ghost, true);
    paint(g.piece, false);
  }

  return (
    <div
      data-color-mode={colorMode}
      className="tc-game min-h-dvh w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <GamePage
        width="lg:max-w-3xl"
        bar={
          <GameBar
            left={screen === "over" ? <BackToIsland /> : <PauseButton onClick={() => go("paused")} disabled={screen !== "playing"} />}
            center={screen === "over" ? <h1 className="tc-title text-xl">福氣方塊</h1> : <BarScore value={g.score} unit="分" sub={`第 ${level} 級`} label={`分數 ${g.score}，第 ${level} 級`} />}
            right={barIcons}
          />
        }
      >
        <div className="flex w-full flex-col rounded-[28px] bg-(--g-card) p-3 sm:p-4 lg:p-6">

          <div className="flex justify-center gap-3 lg:gap-8">
            <div
              className="relative grid shrink-0 touch-none gap-px overflow-hidden rounded-xl p-px"
              style={{
                // Fixed tracks: nothing inside a cell (like the 福 mark) may stretch its row or column.
                gridTemplateColumns: `repeat(${g.board[0].length}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${g.board.length}, minmax(0, 1fr))`,
                width: "var(--blk-board-w)",
                aspectRatio: `${g.board[0].length} / ${g.board.length}`,
                background: "var(--block-grid)",
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse" || screen !== "playing") return;
                e.currentTarget.setPointerCapture(e.pointerId);
                swipe.current = { x: e.clientX, y: e.clientY, y0: e.clientY, t: e.timeStamp, piece: g.pieces, moved: false };
              }}
              onPointerMove={(e) => {
                const w = swipe.current;
                // A new piece ends the swipe, so it isn't pushed along by accident.
                if (!w || w.piece !== game.current.pieces) return;
                const cell = e.currentTarget.clientWidth / g.board[0].length;
                while (Math.abs(e.clientX - w.x) >= cell) {
                  const dir = Math.sign(e.clientX - w.x);
                  act(dir < 0 ? "left" : "right");
                  w.x += dir * cell;
                  w.y = e.clientY;
                  w.moved = true;
                }
                if (e.clientY - w.y >= cell * 1.2) {
                  w.moved = true;
                  // Slow drags lower the piece; a quick flick is dealt with on release.
                  if (e.timeStamp - w.t > 220) act("down");
                  w.y += cell;
                }
              }}
              onPointerUp={(e) => {
                const w = swipe.current;
                swipe.current = null;
                if (!w || w.piece !== game.current.pieces) return;
                if (e.timeStamp - w.t <= 260 && e.clientY - w.y0 > 60) act("drop");
                else if (!w.moved && e.timeStamp - w.t < 350) act("rotate");
              }}
              onPointerCancel={() => {
                swipe.current = null;
              }}
              role="img"
              aria-label={`遊戲盤面，分數 ${g.score}`}
            >
              {view.flatMap((row, y) =>
                row.map((cell, x) => (
                  <span
                    key={`${y}-${x}-${cell.kind && !cell.ghost ? g.flash : 0}`}
                    className={`${cell.kind && !cell.ghost ? "block-cell" : ""} ${cell.fu ? "blk-fu" : ""}`}
                    style={
                      cell.kind === 0
                        ? { background: well }
                        : cell.ghost
                          ? {
                              background: well,
                              outline: `2px dashed ${pieceColor(cell.kind)}`,
                              outlineOffset: "-3px",
                              borderRadius: "22%",
                            }
                          : { background: pieceColor(cell.kind) }
                    }
                  >
                    {cell.fu && <span>福</span>}
                  </span>
                ))
              )}
              {burst &&
                burst.rows.map((row) => (
                  <div
                    key={`${burst.n}-${row}`}
                    aria-hidden="true"
                    className="blk-burst"
                    style={{ top: `${(row / ROWS) * 100}%`, height: `${100 / ROWS}%` }}
                  >
                    {SPARKS.map((sp) => (
                      <span
                        key={sp.x}
                        className="blk-spark"
                        style={{ left: `${sp.x}%`, ["--dx" as string]: sp.dx, ["--dy" as string]: sp.dy }}
                      />
                    ))}
                  </div>
                ))}
              {blessing && screen === "playing" && (
                <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
                  <span className="tc-pill text-lg">
                    {blessing}
                  </span>
                </div>
              )}
              {screen === "over" && (
                <div className="absolute inset-0 flex flex-col items-center gap-3 overflow-y-auto bg-(--g-card)/95 p-4 text-center [justify-content:safe_center] max-lg:fixed max-lg:top-16 max-lg:z-20 max-lg:bg-(--g-card) max-lg:px-8 max-lg:pb-8 max-lg:[&>*]:max-w-sm">
                  <p className="tc-title text-3xl">遊戲結束</p>
                  <p className="text-(--g-text)">
                    得分 <b className="tc-num text-4xl font-normal">{g.score}</b>
                  </p>
                  <p className="text-sm text-(--g-text)">
                    消了 {g.lines} 行・第 {level} 級
                  </p>
                  {newStamp && <StampEarned place="大愛屋" />}
                  <PointsGained n={gained} />
                  <GameRank game="blocks" score={g.score} easy={easy} />
                  {newBest ? (
                    <p className="tc-pill text-sm">新紀錄！</p>
                  ) : (
                    <p className="text-sm text-(--g-muted)">最高分 {best}</p>
                  )}
                  <ReviveBox what="清出上面一半繼續玩" onRevive={revive} />
                  <button data-enter onClick={start} className="tc-btn min-h-12 w-full py-3 text-lg">
                    再玩一次
                  </button>
                  <div className="grid w-full grid-cols-2 gap-3">
                    <ShareButton path="/blocks" className="tc-btn-2 min-h-11 py-2.5" text={g.lines > 0 ? `我在慈濟島玩「福氣方塊」，消了 ${g.lines} 行，得到 ${g.score} 分！換你試試看～` : "我在慈濟島玩「福氣方塊」，一起來排方塊吧～"} />
                    <Link href="/" className="tc-btn-2 min-h-11 py-2.5">
                      回慈濟島
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <aside className="flex w-[84px] flex-col gap-2 text-center lg:grid lg:w-64 lg:shrink-0 lg:grid-cols-2 lg:content-start">
              <div className="rounded-2xl bg-(--g-tint) p-2">
                <p className="text-xs text-(--g-muted)">下一個</p>
                <div className="mt-1 flex h-12 items-center justify-center">
                  <MiniPiece kind={g.queue[0]} size={13} />
                </div>
              </div>
              <div className={`rounded-2xl bg-(--g-tint) p-2 ${g.canSwap ? "" : "opacity-50"}`}>
                <p className="text-xs text-(--g-muted)">收起來的</p>
                <div className="mt-1 flex h-12 items-center justify-center">
                  {g.held ? <MiniPiece kind={g.held} size={13} /> : <span className="text-xs text-(--g-muted)">還沒有</span>}
                </div>
              </div>
              <Stat label="分數" value={g.score} className="hidden lg:block" />
              <Stat label="等級" value={level} className="hidden lg:block" />
              <Stat label="消除行數" value={g.lines} className="lg:col-span-2" />
              {/* On a computer the buttons sit beside the board, each with its key. */}
              <div className="col-span-2 mt-2 hidden grid-cols-2 gap-1.5 lg:grid">{controls}</div>
            </aside>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 lg:hidden [&>button]:min-h-14">
            <ControlButton label="左移" icon={<MoveIcon id="left" className="h-7 w-7" />} onPress={() => act("left")} repeat />
            <ControlButton label="旋轉" icon={<MoveIcon id="rotate" className="h-7 w-7" />} onPress={() => act("rotate")} />
            <ControlButton label="右移" icon={<MoveIcon id="right" className="h-7 w-7" />} onPress={() => act("right")} repeat />
            <ControlButton label="換一個" icon={<MoveIcon id="swap" className="h-7 w-7" />} onPress={() => act("swap")} />
            <ControlButton label="加速" icon={<MoveIcon id="down" className="h-7 w-7" />} onPress={() => act("down")} repeat />
            <ControlButton label="到底" icon={<MoveIcon id="drop" className="h-7 w-7" />} onPress={() => act("drop")} wide />
          </div>
        </div>
      </GamePage>
      {screen === "paused" && !stampPopup && (
        <PauseSheet onResume={() => go("playing")} onRestart={start} onHome={() => go("start")} />
      )}
      {colorModeModal}
      {stampPopup && <StampPopup id="blocks" onContinue={closeStampPopup} />}
      <style>{BLOCK_STYLE}</style>
    </div>
  );
}

function Stat({ label, value, className = "" }: { label: string; value: number; className?: string }) {
  return (
    <div className={`rounded-2xl bg-(--g-tint) px-1 py-1.5 ${className}`}>
      <p className="text-xs text-(--g-muted)">{label}</p>
      <p className="tc-num text-xl leading-tight">{value}</p>
    </div>
  );
}
