"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatSeconds, formatTools, type Challenge } from "../lib/challenge";
import { TILE_DEFS, TileFace, type TileType } from "./icons";
import { EyeIcon, InfoIcon, QuestionIcon, SpeakerOffIcon, SpeakerOnIcon, TrophyIcon } from "./uiIcons";
import { Mark, Sparkle, Wavy } from "./gameDeco";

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
      className="group flex flex-col items-center gap-1.5 rounded-2xl py-2 text-(--g-text) transition active:scale-95"
    >
      <span className="tc-ico h-11 w-11 group-hover:brightness-110">{icon}</span>
      <span className="text-xs">{label}</span>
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
    <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-6 lg:p-10">
      {/* On a computer (lg) the picture and the text sit side by side. */}
      <div className="relative w-full max-w-sm rounded-[28px] bg-(--g-card) p-4 sm:p-5 lg:grid lg:max-w-5xl lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10 lg:p-8">
        <div className={`start-panel relative overflow-hidden rounded-2xl ${challenge ? "h-44" : "h-60"} lg:h-full lg:min-h-[28rem]`}>
          <div aria-hidden="true" className="absolute top-1/2 left-1/2 w-[125%] -translate-x-1/2 -translate-y-1/2 -rotate-8 space-y-2.5 lg:w-[115%] lg:space-y-4">
            {WALL.map((row, r) => (
              <div key={r} className="grid grid-cols-5 gap-2.5 lg:gap-4">
                {row.map((type, i) => {
                  const matched = type === "praying_hands";
                  return (
                    <span
                      key={i}
                      className={`aspect-square rounded-2xl bg-white p-3 ${matched ? "z-10 scale-108" : "opacity-60"}`}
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
            className="tc-btn-3 absolute top-3 left-3 z-20 h-9 px-3.5 text-sm"
          >
            ← 回慈濟島
          </Link>
          <button
            onClick={onToggleMute}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            className="tc-ico absolute top-3 right-3 z-20 h-9 w-9"
          >
            {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
          </button>
        </div>

        <div className="relative">
        <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
        <h1 className="tc-title mt-6 text-center text-4xl lg:mt-0 lg:text-6xl">喜氣對對碰</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />

        {challenge ? (
          <div className="mt-4 rounded-3xl bg-(--g-tint) p-4 text-center">
            <p className="text-sm text-(--g-text)">
              朋友送你一句 <b className="text-lg font-normal text-(--g-coral)">{TILE_DEFS[challenge.blessing].name}</b>
            </p>
            <p className="mt-1 text-sm leading-relaxed text-(--g-text)">
              {challenge.result
                ? `朋友${formatTools(challenge.result.tools)}、${formatSeconds(challenge.result.seconds)}通過第 ${challenge.level} 關，同一個盤面換你試試！`
                : `朋友卡在第 ${challenge.level} 關，同一個盤面，幫忙破關吧！`}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-center text-base text-(--g-text) lg:text-lg"><Mark>三個一樣</Mark>就消除，收下一份祝福</p>
        )}

        <button
          onClick={onStart}
          className="tc-btn mt-6 w-full py-4 text-xl"
        >
          {challenge ? "接受挑戰" : "開始遊戲"}
        </button>
        {challenge && (
          <button onClick={onDecline} className="mt-3 w-full text-sm text-(--g-muted) hover:text-(--g-text)">
            先不挑戰，從第 1 關開始
          </button>
        )}

        <nav aria-label="其他功能" className="mt-5 grid grid-cols-4 gap-1">
          <NavButton icon={<QuestionIcon className="h-6 w-6" />} label="教學" onClick={onTutorial} />
          <NavButton icon={<TrophyIcon className="h-6 w-6" />} label="排行榜" onClick={onLeaderboard} />
          <NavButton icon={<EyeIcon className="h-6 w-6" />} label="色弱色盲" onClick={onColorMode} />
          <NavButton icon={<InfoIcon className="h-6 w-6" />} label="個資說明" onClick={onPrivacy} />
        </nav>
        </div>
      </div>
    </main>
  );
}
