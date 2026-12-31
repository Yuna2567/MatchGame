"use client";

import { useState } from "react";
import { TILE_DEFS, TileFace } from "./icons";
import { ShareDialog } from "./ShareDialog";
import { challengeUrl, formatSeconds, formatTools, type Challenge } from "../lib/challenge";

/** 喜氣對對碰 shares the very board that was played, with a blessing to go along. */
export default function ShareModal({ challenge, onClose }: { challenge: Omit<Challenge, "blessing">; onClose: () => void }) {
  const [blessing, setBlessing] = useState(() => Math.floor(Math.random() * TILE_DEFS.length));
  const tile = TILE_DEFS[blessing];
  const { level, result } = challenge;

  const text = result
    ? `我${formatTools(result.tools)}、${formatSeconds(result.seconds)}通過「喜氣對對碰」第 ${level} 關！送你一句「${tile.name}」，換你試試同一個盤面～`
    : `我卡在「喜氣對對碰」第 ${level} 關了！送你一句「${tile.name}」，來幫我破關吧～`;

  return (
    <ShareDialog
      title={result ? "向朋友下戰帖" : "請朋友幫忙破關"}
      note="朋友會玩到跟你一模一樣的盤面"
      text={text}
      url={challengeUrl(window.location.origin, { ...challenge, blessing })}
      onClose={onClose}
    >
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-(--g-tint) p-3 text-left">
        <span className="h-14 w-14 shrink-0 rounded-xl bg-white p-1.5">
          <TileFace type={tile.id} />
        </span>
        <span className="flex-1">
          <span className="block text-xs text-(--g-text)">送出的祝福</span>
          <span className="block text-lg font-bold text-(--g-text)">{tile.name}</span>
        </span>
        <button
          type="button"
          onClick={() => setBlessing((b) => (b + 1) % TILE_DEFS.length)}
          className="rounded-full bg-white px-3 py-2 text-sm font-bold text-(--g-navy) ring-2 ring-(--g-blush) transition hover:bg-(--g-tint) active:scale-95"
        >
          換一句
        </button>
      </div>
    </ShareDialog>
  );
}
