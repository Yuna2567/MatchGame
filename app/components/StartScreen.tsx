"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatSeconds, formatTools, type Challenge } from "../lib/challenge";
import { TILE_DEFS, TileFace, type TileType } from "./icons";
import { EyeIcon, InfoIcon, QuestionIcon, SpeakerOffIcon, SpeakerOnIcon, TrophyIcon } from "./uiIcons";

// A tilted wall of tiles, cropped by the panel. The middle row holds the three
// matching tiles, so the picture itself says "three of a kind".
const WALL: TileType[][] = [
  ["coin", "lotus_leaf", "heart", "ripple", "sunrise"],
  ["zongzi", "praying_hands", "praying_hands", "praying_hands", "bamboo"],
  ["lotus_flower", "scroll", "bamboo_tube", "buddha", "goat"],
];

function NavButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 rounded-xl py-2 text-slate-600 transition hover:bg-slate-100 active:scale-95"
    >
      {icon}
      <span className="text-xs font-bold">{label}</span>
    </button>
  );
}

export default function StartScreen({
  challenge,
  muted,
  onToggleMute,
  onStart,
  onDecline,
  onTutorial,
  onColorMode,
  onLeaderboard,
  onPrivacy,
}: {
  challenge: Challenge | null;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onDecline: () => void;
  onTutorial: () => void;
  onColorMode: () => void;
  onLeaderboard: () => void;
  onPrivacy: () => void;
}) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:p-5">
        <div className={`start-panel relative overflow-hidden rounded-2xl ${challenge ? "h-44" : "h-60"}`}>
          <div aria-hidden="true" className="absolute top-1/2 left-1/2 w-[125%] -translate-x-1/2 -translate-y-1/2 -rotate-8 space-y-2.5">
            {WALL.map((row, r) => (
              <div key={r} className="grid grid-cols-5 gap-2.5">
                {row.map((type, i) => {
                  const matched = type === "praying_hands";
                  return (
                    <span
                      key={i}
                      className={`aspect-square rounded-2xl bg-white p-3 ${matched ? "z-10 scale-108 shadow-lg" : "opacity-75 shadow-sm"}`}
                    >
                      <TileFace type={type} />
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <Link
            href="/"
            className="absolute top-3 left-3 z-20 flex h-9 items-center rounded-full bg-white px-3 text-sm font-bold text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
          >
            ← 所有遊戲
          </Link>
          <button
            onClick={onToggleMute}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
          >
            {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
          </button>
        </div>

        <h1 className="mt-6 text-center text-4xl font-extrabold tracking-wide text-slate-800">喜氣對對碰</h1>

        {challenge ? (
          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-center">
            <p className="text-sm text-slate-600">
              朋友送你一句 <b className="text-lg text-slate-800">{TILE_DEFS[challenge.blessing].name}</b>
            </p>
            <p className="mt-1 text-sm leading-relaxed font-bold text-slate-700">
              {challenge.result
                ? `朋友${formatTools(challenge.result.tools)}、${formatSeconds(challenge.result.seconds)}通過第 ${challenge.level} 關，同一個盤面換你試試！`
                : `朋友卡在第 ${challenge.level} 關，同一個盤面，幫忙破關吧！`}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-center text-base text-slate-600">三個一樣就消除，收下一份祝福</p>
        )}

        <button
          onClick={onStart}
          className="mt-6 w-full rounded-full bg-amber-500 py-4 text-xl font-extrabold text-slate-900 transition hover:bg-amber-400 active:scale-[0.98]"
        >
          {challenge ? "接受挑戰" : "開始遊戲"}
        </button>
        {challenge && (
          <button onClick={onDecline} className="mt-3 w-full text-sm font-bold text-slate-500 hover:text-slate-700">
            先不挑戰，從第 1 關開始
          </button>
        )}

        <nav aria-label="其他功能" className="mt-4 grid grid-cols-4 gap-1 border-t border-slate-200 pt-3">
          <NavButton icon={<QuestionIcon className="h-6 w-6" />} label="教學" onClick={onTutorial} />
          <NavButton icon={<TrophyIcon className="h-6 w-6" />} label="排行榜" onClick={onLeaderboard} />
          <NavButton icon={<EyeIcon className="h-6 w-6" />} label="色弱色盲" onClick={onColorMode} />
          <NavButton icon={<InfoIcon className="h-6 w-6" />} label="個資說明" onClick={onPrivacy} />
        </nav>
      </div>
    </main>
  );
}
