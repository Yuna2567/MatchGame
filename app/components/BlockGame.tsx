"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { TILE_DEFS, type ColorMode } from "./icons";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import {
  COLS,
  ROWS,
  dropped,
  emptyBoard,
  fallInterval,
  levelFor,
  linePoints,
  lock,
  moved,
  newBag,
  rotated,
  shapeOf,
  spawn,
  type Board,
  type Piece,
} from "../lib/blocks";
import { BLOCKS_GOAL_LINES, earnStamp } from "../lib/island";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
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
  };
}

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
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  repeat?: boolean;
  wide?: boolean;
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
      className={`flex touch-none flex-col items-center justify-center gap-0.5 rounded-2xl py-2 font-bold transition active:scale-95 ${
        wide ? "bg-amber-500 text-slate-900" : "bg-slate-100 text-slate-700 active:bg-slate-200"
      }`}
    >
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
  const [blessing, setBlessing] = useState<string | null>(null);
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
    if (n > 0) {
      g.lines += n;
      if (g.lines >= BLOCKS_GOAL_LINES && earnStamp("blocks")) setNewStamp(true);
      g.score += linePoints(n, level);
      g.flash += 1;
      play(n >= 4 ? sound.win : sound.match);
      if (levelFor(g.lines) > level) play(sound.win);
      const word = TILE_DEFS[Math.floor(Math.random() * TILE_DEFS.length)].name;
      setBlessing(n >= 4 ? `${word}！四行全消` : word);
      if (blessingTimer.current) clearTimeout(blessingTimer.current);
      blessingTimer.current = setTimeout(() => setBlessing(null), 1300);
    } else {
      play(sound.click);
    }
    if (g.queue.length < 7) g.queue.push(...newBag());
    g.piece = spawn(g.queue.shift()!);
    g.fallMs = 0;
    g.groundedMs = 0;
    g.lockResets = 0;
    g.canSwap = true;
    redraw();
    if (!moved(g.board, g.piece, 0, 0)) endGame();
  }, [endGame, play, redraw]);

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
        if (g.fallMs >= fallInterval(levelFor(g.lines))) {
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
      if (showColorMode) return;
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
    },
    []
  );

  const start = () => {
    game.current = newGame();
    setBlessing(null);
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
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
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

  if (screen === "start") {
    return (
      <div data-color-mode={colorMode} className="min-h-dvh w-full touch-manipulation select-none bg-slate-100">
        <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:p-5">
            <div className="start-panel relative flex h-60 items-end justify-center gap-1 overflow-hidden rounded-2xl pb-6">
              <Link
                href="/"
                className="absolute top-3 left-3 z-20 flex h-9 items-center rounded-full bg-white px-3 text-sm font-bold text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
              >
                ← 回慈濟島
              </Link>
              <div className="absolute top-3 right-3 z-20">{muteButton}</div>
              <div aria-hidden="true" className="flex items-end gap-1.5">
                <div className="mb-[42px] -rotate-12"><MiniPiece kind={3} size={20} /></div>
                <div><MiniPiece kind={1} size={20} /></div>
                <div className="mb-[21px] rotate-6"><MiniPiece kind={5} size={20} /></div>
              </div>
            </div>
            <h1 className="mt-6 text-center text-4xl font-extrabold tracking-wide text-slate-800">福氣方塊</h1>
            <p className="mt-2 text-center text-base text-slate-600">排滿一整行就消除，收下一句祝福</p>
            {best > 0 && <p className="mt-2 text-center text-sm font-bold text-slate-500">最高分 {best}</p>}
            <button
              onClick={start}
              className="mt-6 w-full rounded-full bg-amber-500 py-4 text-xl font-extrabold text-slate-900 transition hover:bg-amber-400 active:scale-[0.98]"
            >
              開始遊戲
            </button>
            <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              <p className="mb-1 font-bold text-slate-800">怎麼玩</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>方塊會從上面慢慢掉下來。</li>
                <li>用下方按鈕左右移動、旋轉，讓它擺進空位。</li>
                <li>一整行排滿就會消除並得分，一次消越多行分數越高。</li>
                <li>每消 10 行升一級，方塊會掉得更快。</li>
                <li>不想要現在這個方塊，可以按「換一個」先收起來，之後再換回來用。每個方塊只能換一次。</li>
                <li>方塊堆到最上面就結束。</li>
              </ul>
            </div>
            <nav aria-label="其他功能" className="mt-4 grid grid-cols-1 border-t border-slate-200 pt-3">
              <button
                onClick={() => setShowColorMode(true)}
                className="flex items-center justify-center gap-2 rounded-xl py-2 text-slate-600 transition hover:bg-slate-100 active:scale-95"
              >
                <EyeIcon className="h-6 w-6" />
                <span className="text-sm font-bold">色弱色盲模式</span>
              </button>
            </nav>
          </div>
        </main>
        {colorModeModal}
      </div>
    );
  }

  // Board with the falling piece and its landing shadow drawn in.
  const ghost = dropped(g.board, g.piece);
  const view: { kind: number; ghost: boolean }[][] = g.board.map((row) => row.map((kind) => ({ kind, ghost: false })));
  const paint = (p: Piece, isGhost: boolean) =>
    p.cells.forEach((row, r) =>
      row.forEach((filled, c) => {
        const y = p.y + r;
        if (filled && y >= 0) view[y][p.x + c] = { kind: p.kind, ghost: isGhost };
      })
    );
  if (screen === "playing" || screen === "paused") {
    paint(ghost, true);
    paint(g.piece, false);
  }

  return (
    <div data-color-mode={colorMode} className="min-h-dvh w-full touch-manipulation select-none bg-slate-100">
      <main className="flex min-h-dvh w-full items-center justify-center p-2 sm:p-6">
        <div className="flex w-full max-w-sm flex-col rounded-3xl bg-white p-3 shadow-xl ring-1 ring-slate-200 sm:p-4">
          <div className="mb-2 flex items-center justify-between">
            <button
              onClick={() => go("paused")}
              disabled={screen !== "playing"}
              className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95 disabled:opacity-40"
            >
              ❚❚ 暫停
            </button>
            <h1 className="text-lg font-extrabold text-slate-800">福氣方塊</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (screen === "playing" && game.current.score > 0 && !window.confirm("要重新開始嗎？這一局的分數會歸零。")) return;
                  start();
                }}
                className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95"
              >
                ↻ 重來
              </button>
              {muteButton}
            </div>
          </div>

          <div className="flex justify-center gap-3">
            <div
              className="relative grid shrink-0 gap-px overflow-hidden rounded-xl p-px"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                width: "min(calc(100vw - 140px), calc((100dvh - 230px) / 2), 270px)",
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
                    className={cell.kind && !cell.ghost ? "block-cell" : ""}
                    style={
                      cell.kind === 0
                        ? { background: "var(--block-well)" }
                        : cell.ghost
                          ? {
                              background: "var(--block-well)",
                              outline: `2px dashed ${pieceColor(cell.kind)}`,
                              outlineOffset: "-3px",
                              borderRadius: "22%",
                            }
                          : { background: pieceColor(cell.kind) }
                    }
                  />
                ))
              )}
              {blessing && screen === "playing" && (
                <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
                  <span className="rounded-full bg-white/95 px-4 py-2 text-lg font-extrabold text-amber-600 shadow-lg">
                    {blessing}
                  </span>
                </div>
              )}
              {screen === "paused" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/90 p-4">
                  <p className="text-2xl font-extrabold text-slate-800">暫停中</p>
                  <button
                    onClick={() => go("playing")}
                    className="w-full rounded-full bg-amber-500 py-3 text-lg font-extrabold text-slate-900 active:scale-95"
                  >
                    繼續
                  </button>
                  <button
                    onClick={start}
                    className="w-full rounded-full bg-slate-100 py-2.5 font-bold text-slate-700 active:scale-95"
                  >
                    重新開始
                  </button>
                  <button
                    onClick={() => go("start")}
                    className="w-full rounded-full bg-slate-100 py-2.5 font-bold text-slate-700 active:scale-95"
                  >
                    回遊戲首頁
                  </button>
                </div>
              )}
              {screen === "over" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/90 p-4 text-center">
                  <p className="text-2xl font-extrabold text-slate-800">遊戲結束</p>
                  <p className="text-slate-600">
                    得分 <b className="text-3xl text-slate-800">{g.score}</b>
                  </p>
                  <p className="text-sm text-slate-600">
                    消了 {g.lines} 行・第 {level} 級
                  </p>
                  {newStamp && <StampEarned place="福氣工坊" />}
                  {newBest ? (
                    <p className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-600">新紀錄！</p>
                  ) : (
                    <p className="text-sm text-slate-500">最高分 {best}</p>
                  )}
                  <button
                    onClick={start}
                    className="w-full rounded-full bg-amber-500 py-3 text-lg font-extrabold text-slate-900 active:scale-95"
                  >
                    再玩一次
                  </button>
                  <button
                    onClick={() => go("start")}
                    className="w-full rounded-full bg-slate-100 py-2.5 font-bold text-slate-700 active:scale-95"
                  >
                    回遊戲首頁
                  </button>
                </div>
              )}
            </div>

            <aside className="flex w-[84px] flex-col gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2">
                <p className="text-xs font-bold text-slate-500">下一個</p>
                <div className="mt-1 flex h-12 items-center justify-center">
                  <MiniPiece kind={g.queue[0]} size={13} />
                </div>
              </div>
              <div className={`rounded-xl bg-slate-50 p-2 ${g.canSwap ? "" : "opacity-50"}`}>
                <p className="text-xs font-bold text-slate-500">收起來的</p>
                <div className="mt-1 flex h-12 items-center justify-center">
                  {g.held ? <MiniPiece kind={g.held} size={13} /> : <span className="text-xs text-slate-400">還沒有</span>}
                </div>
              </div>
              <Stat label="分數" value={g.score} />
              <Stat label="等級" value={level} />
              <Stat label="消除行數" value={g.lines} />
            </aside>
          </div>

          <div className="mt-3 grid grid-cols-6 gap-1.5">
            <ControlButton label="左移" icon="◀" onPress={() => act("left")} repeat />
            <ControlButton label="右移" icon="▶" onPress={() => act("right")} repeat />
            <ControlButton label="旋轉" icon="↻" onPress={() => act("rotate")} />
            <ControlButton label="加速" icon="▼" onPress={() => act("down")} repeat />
            <ControlButton label="換一個" icon="⇄" onPress={() => act("swap")} />
            <ControlButton label="到底" icon="⤓" onPress={() => act("drop")} wide />
          </div>
        </div>
      </main>
      {colorModeModal}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 px-1 py-1.5">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="text-lg leading-tight font-extrabold text-slate-800 tabular-nums">{value}</p>
    </div>
  );
}
