"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { ColorModeContext, TileFace, type ColorMode, type TileType } from "./icons";
import { shapeOf } from "../lib/blocks";
import { readColorMode } from "../lib/prefs";

const MATCH_TILES: TileType[] = ["praying_hands", "praying_hands", "praying_hands"];

function Blocks() {
  // An L, a square and a T sitting on one another.
  const pieces: { kind: number; className: string }[] = [
    { kind: 7, className: "" },
    { kind: 2, className: "mb-[12px]" },
    { kind: 3, className: "" },
  ];
  return (
    <span className="flex items-end gap-0.5">
      {pieces.map(({ kind, className }) => {
        const rows = shapeOf(kind).filter((row) => row.some(Boolean));
        const cols = rows[0].map((_, c) => c).filter((c) => rows.some((row) => row[c]));
        return (
          <span key={kind} className={`grid gap-px ${className}`} style={{ gridTemplateColumns: `repeat(${cols.length}, 11px)` }}>
            {rows.flatMap((row, r) =>
              cols.map((c) => (
                <span
                  key={`${r}-${c}`}
                  className={row[c] ? "block-cell" : ""}
                  style={{ width: 11, height: 11, background: row[c] ? `var(--piece-${kind})` : "transparent" }}
                />
              ))
            )}
          </span>
        );
      })}
    </span>
  );
}

function GameCard({ href, picture, name, line }: { href: string; picture: ReactNode; name: string; line: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-md ring-1 ring-slate-200 transition hover:ring-amber-400 active:scale-[0.98]"
    >
      <span aria-hidden="true" className="start-panel flex h-24 w-28 shrink-0 items-center justify-center rounded-xl">
        {picture}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-extrabold text-slate-800">{name}</span>
        <span className="mt-1 block text-sm text-slate-600">{line}</span>
        <span className="mt-3 inline-block rounded-full bg-amber-500 px-4 py-1.5 text-sm font-extrabold text-slate-900">
          開始玩
        </span>
      </span>
    </Link>
  );
}

const noSubscribe = () => () => {};

export default function GameHub() {
  // The saved mode lives in this browser only, so the server renders "normal".
  const colorMode = useSyncExternalStore<ColorMode>(
    noSubscribe,
    () => readColorMode() ?? "normal",
    () => "normal"
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <div data-color-mode={colorMode} className="min-h-dvh w-full bg-slate-100">
        <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-4">
          <header className="mb-2 text-center">
            <h1 className="text-3xl font-extrabold tracking-wide text-slate-800">新春小遊戲</h1>
            <p className="mt-2 text-base text-slate-600">挑一個來玩，收下新年祝福</p>
          </header>
          <GameCard
            href="/match"
            name="喜氣對對碰"
            line="三個一樣就消除"
            picture={
              <span className="flex gap-1">
                {MATCH_TILES.map((type, i) => (
                  <span key={i} className="h-8 w-8 rounded-lg bg-white p-1 shadow-sm">
                    <TileFace type={type} />
                  </span>
                ))}
              </span>
            }
          />
          <GameCard href="/blocks" name="福氣方塊" line="排滿一整行就消除" picture={<Blocks />} />
        </main>
      </div>
    </ColorModeContext.Provider>
  );
}
