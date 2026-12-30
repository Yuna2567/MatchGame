"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { TILE_DEFS, type ColorMode } from "./icons";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import {
  COLS,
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
} from "../lib/blocks";
import { BLOCKS_GOAL_LINES, earnStamp } from "../lib/island";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
import StampPopup from "./StampPopup";
import { PointsGained } from "./PointsGained";
import { Kbd, KeyRow } from "./KeyHint";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { earnRoundPoints } from "../lib/points";
import { sound } from "../lib/sound";

const BEST_KEY = "blockgame:best";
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
  /** Pieces brought in so far, so the 福 block doesn't turn up right away. */
  pieces: number;
}

function newGame(random: () => number = Math.random): Game {
  const queue = [...newBag(random), ...newBag(random)];
  return {
    board: emptyBoard(),
    piece: spawn(queue.shift()!),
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

/** A soft tint for the well that changes with the level (normal colours only). */
const TONES = 5;
const toneFor = (level: number) => ((level - 1) % TONES) + 1;
const BLOCK_STYLE = `
/* Board width: fits a phone beside the side column, and grows on a computer. */
:root { --blk-board-w: min(calc(100vw - 140px), calc((100dvh - 230px) / 2), 270px); }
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
  /** Rows a 福 block just cleared, for a short burst on the board. */
  const [burst, setBurst] = useState<{ rows: number[]; n: number } | null>(null);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    setBest(Number(readPref(BEST_KEY)) || 0);
  }, []);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  /** 福氣點 earned by the round that just ended. */
  const [gained, setGained] = useState(0);
  const endGame = useCallback(() => {
    const g = game.current;
    play(sound.lose);
    const previous = Number(readPref(BEST_KEY)) || 0;
    if (g.score > previous) {
      writePref(BEST_KEY, String(g.score));
      setBest(g.score);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
    setGained(earnRoundPoints("blocks", g.lines));
    go("over");
  }, [go, play]);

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
      g.score += linePoints(n, level);
      g.flash += 1;
      const fu = result.fuRows.length > 0;
      const levelUp = levelFor(g.lines) > level;
      play(n >= 4 || fu ? sound.win : sound.match);
      if (levelUp) play(sound.win);
      const word = TILE_DEFS[Math.floor(Math.random() * TILE_DEFS.length)].name;
      setBlessing(
        fu ? `福到了！${word}` : n >= 4 ? `${word}！四行全消` : levelUp ? `${word}・第 ${levelFor(g.lines)} 級` : word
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
    if (g.queue.length < 7) g.queue.push(...newBag());
    g.piece = spawn(g.queue.shift()!, rollFu(g.pieces));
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
          if (g.queue.length < 7) g.queue.push(...newBag());
          g.piece = spawn(g.queue.shift()!);
        } else {
          g.piece = spawn(g.held);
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
        if (g.fallMs >= fallInterval(levelFor(g.lines), g.lines % LINES_PER_LEVEL)) {
          g.fallMs = 0;
          g.piece = below;
          redraw();
        }
      } else {
        g.groundedMs += dt;
        if (g.groundedMs >= LOCK_DELAY_MS) settle();
      }
      if (screenRef.current === "playing") raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [screen, redraw, settle]);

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
    game.current = newGame();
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

  const muteButton = (
    <button
      onClick={() => setMuted((m) => !m)}
      aria-label={muted ? "開啟音效" : "關閉音效"}
      className="tc-ico h-9 w-9"
    >
      {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
    </button>
  );

  const colorModeModal = showColorMode && (
    <ColorModeModal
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

  const controls = (keys: boolean) => (
    <>
      <ControlButton label="左移" icon="◀" onPress={() => act("left")} repeat keyHint={keys ? "←" : undefined} />
      <ControlButton label="右移" icon="▶" onPress={() => act("right")} repeat keyHint={keys ? "→" : undefined} />
      <ControlButton label="旋轉" icon="↻" onPress={() => act("rotate")} keyHint={keys ? "↑" : undefined} />
      <ControlButton label="加速" icon="▼" onPress={() => act("down")} repeat keyHint={keys ? "↓" : undefined} />
      <ControlButton label="換一個" icon="⇄" onPress={() => act("swap")} keyHint={keys ? "C" : undefined} />
      <ControlButton label="到底" icon="⤓" onPress={() => act("drop")} wide keyHint={keys ? "Space" : undefined} />
    </>
  );

  if (screen === "start") {
    return (
      <div
        data-color-mode={colorMode}
        className="tc-game min-h-dvh w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
      >
        <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-6 lg:p-10">
          <div className="w-full max-w-sm rounded-[28px] bg-(--g-card) p-4 sm:p-5 lg:grid lg:max-w-5xl lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10 lg:p-8">
            <div className="start-panel relative flex h-60 items-end justify-center gap-1 overflow-hidden rounded-2xl pb-6 lg:h-full lg:min-h-[30rem] lg:items-center lg:pb-0">
              <Link
                href="/"
                className="tc-btn-3 absolute top-3 left-3 z-20 h-9 px-3.5 text-sm"
              >
                ← 回慈濟島
              </Link>
              <div className="absolute top-3 right-3 z-20">{muteButton}</div>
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
            <button onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
              開始遊戲
            </button>
            <div className="relative mt-8 rounded-3xl bg-(--g-tint) p-4 pt-6 text-sm leading-relaxed text-(--g-text) lg:p-5 lg:pt-7">
              <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
              <ul className="tc-list space-y-1">
                <li>方塊會從上面慢慢掉下來。</li>
                <li>用下方按鈕左右移動、旋轉，讓它擺進空位。</li>
                <li><Mark>一整行排滿</Mark>就會消除並得分，一次消越多行分數越高。</li>
                <li>每消 10 行升一級，方塊會掉得更快，盤面的底色也會換。</li>
                <li>偶爾會有帶「福」字的方塊，放下後<Mark>那一整行會直接消掉</Mark>。</li>
                <li>不想要現在這個方塊，可以按「換一個」先收起來，之後再換回來用。每個方塊只能換一次。</li>
                <li>方塊堆到最上面就結束。</li>
              </ul>
              <ul className="mt-3 hidden grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-(--g-muted) lg:grid">
                <KeyRow keys={["←", "→"]}>左移、右移</KeyRow>
                <KeyRow keys={["↑"]}>旋轉</KeyRow>
                <KeyRow keys={["↓"]}>加速</KeyRow>
                <KeyRow keys={["Space"]}>到底</KeyRow>
                <KeyRow keys={["C"]}>換一個</KeyRow>
                <KeyRow keys={["P"]}>暫停</KeyRow>
              </ul>
            </div>
            <nav aria-label="其他功能" className="mt-4 grid grid-cols-1">
              <button
                onClick={() => setShowColorMode(true)}
                className="group flex items-center justify-center gap-2 rounded-full py-1.5 text-(--g-text) transition active:scale-95"
              >
                <span className="tc-ico h-9 w-9 group-hover:brightness-110"><EyeIcon className="h-5 w-5" /></span>
                <span className="text-sm">色弱色盲模式</span>
              </button>
            </nav>
            </div>
          </div>
        </main>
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
      <main className="flex min-h-dvh w-full items-center justify-center p-2 sm:p-6">
        <div className="flex w-full max-w-sm flex-col rounded-[28px] bg-(--g-card) p-3 sm:p-4 lg:max-w-3xl lg:p-6">
          <div className="mb-2 flex items-center justify-between">
            <button
              onClick={() => go("paused")}
              disabled={screen !== "playing"}
              className="tc-btn-2 h-9 px-3 text-sm"
            >
              ❚❚ 暫停 <Kbd className="ml-1">P</Kbd>
            </button>
            <h1 className="tc-title text-xl">福氣方塊</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (screen === "playing" && game.current.score > 0 && !window.confirm("要重新開始嗎？這一局的分數會歸零。")) return;
                  start();
                }}
                className="tc-btn-2 h-9 px-3 text-sm"
              >
                ↻ 重來
              </button>
              {muteButton}
            </div>
          </div>

          <div className="flex justify-center gap-3 lg:gap-8">
            <div
              className="relative grid shrink-0 gap-px overflow-hidden rounded-xl p-px"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                width: "var(--blk-board-w)",
                aspectRatio: `${COLS} / ${ROWS}`,
                background: "var(--block-grid)",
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
              {screen === "paused" && !stampPopup && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-(--g-card)/95 p-4">
                  <p className="tc-title text-3xl">暫停中</p>
                  <button
                    onClick={() => go("playing")}
                    className="tc-btn w-full py-3 text-lg"
                  >
                    繼續
                  </button>
                  <button
                    onClick={start}
                    className="tc-btn-2 w-full py-2.5"
                  >
                    重新開始
                  </button>
                  <button
                    onClick={() => go("start")}
                    className="tc-btn-2 w-full py-2.5"
                  >
                    回遊戲首頁
                  </button>
                </div>
              )}
              {screen === "over" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-(--g-card)/95 p-4 text-center">
                  <p className="tc-title text-3xl">遊戲結束</p>
                  <p className="text-(--g-text)">
                    得分 <b className="tc-num text-4xl font-normal">{g.score}</b>
                  </p>
                  <p className="text-sm text-(--g-text)">
                    消了 {g.lines} 行・第 {level} 級
                  </p>
                  {newStamp && <StampEarned place="福氣工坊" />}
                  <PointsGained n={gained} />
                  {newBest ? (
                    <p className="tc-pill text-sm">新紀錄！</p>
                  ) : (
                    <p className="text-sm text-(--g-muted)">最高分 {best}</p>
                  )}
                  <button
                    onClick={start}
                    className="tc-btn w-full py-3 text-lg"
                  >
                    再玩一次
                  </button>
                  <button
                    onClick={() => go("start")}
                    className="tc-btn-2 w-full py-2.5"
                  >
                    回遊戲首頁
                  </button>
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
              <Stat label="分數" value={g.score} />
              <Stat label="等級" value={level} />
              <Stat label="消除行數" value={g.lines} className="lg:col-span-2" />
              {/* On a computer the buttons sit beside the board, each with its key. */}
              <div className="col-span-2 mt-2 hidden grid-cols-2 gap-1.5 lg:grid">{controls(true)}</div>
            </aside>
          </div>

          <div className="mt-3 grid grid-cols-6 gap-1.5 lg:hidden">{controls(false)}</div>
        </div>
      </main>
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
