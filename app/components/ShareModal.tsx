"use client";

import { useState } from "react";
import { TILE_DEFS, TileFace } from "./icons";
import { challengeUrl, formatSeconds, formatTools, type Challenge } from "../lib/challenge";

export default function ShareModal({
  challenge,
  onClose,
}: {
  challenge: Omit<Challenge, "blessing">;
  onClose: () => void;
}) {
  const [blessing, setBlessing] = useState(() => Math.floor(Math.random() * TILE_DEFS.length));
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const tile = TILE_DEFS[blessing];
  const { level, result } = challenge;

  const text = result
    ? `我${formatTools(result.tools)}、${formatSeconds(result.seconds)}通過「喜氣對對碰」第 ${level} 關！送你一句「${tile.name}」，換你試試同一個盤面～`
    : `我卡在「喜氣對對碰」第 ${level} 關了！送你一句「${tile.name}」，來幫我破關吧～`;
  const url = challengeUrl(window.location.origin, { ...challenge, blessing });
  const canShare = typeof navigator.share === "function";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  async function handleShare() {
    try {
      await navigator.share({ text, url });
    } catch (e) {
      // Closing the share sheet also rejects; only real failures fall back.
      if (!(e instanceof DOMException && e.name === "AbortError")) await handleCopy();
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-center shadow-xl"
      >
        <h2 id="share-title" className="text-xl font-extrabold text-slate-800">
          {result ? "向朋友下戰帖" : "請朋友幫忙破關"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">朋友會玩到跟你一模一樣的盤面</p>

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-left">
          <span className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white p-1.5">
            <TileFace type={tile.id} />
          </span>
          <span className="flex-1">
            <span className="block text-xs text-slate-600">送出的祝福</span>
            <span className="block text-lg font-bold text-slate-800">{tile.name}</span>
          </span>
          <button
            onClick={() => {
              setBlessing((b) => (b + 1) % TILE_DEFS.length);
              setStatus("idle");
            }}
            className="rounded-full bg-white px-3 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50 active:scale-95"
          >
            換一句
          </button>
        </div>

        <p className="mt-3 rounded-xl bg-slate-100 p-3 text-left text-sm leading-relaxed text-slate-700">{text}</p>

        {canShare && (
          <button
            onClick={handleShare}
            className="mt-4 w-full rounded-full bg-amber-500 py-3 text-base font-bold text-slate-900 transition hover:bg-amber-400 active:scale-95"
          >
            選擇 App 分享
          </button>
        )}
        <button
          onClick={handleCopy}
          className={`w-full rounded-full py-3 text-base font-bold transition active:scale-95 ${
            canShare ? "mt-2 bg-slate-100 text-slate-700 hover:bg-slate-200" : "mt-4 bg-amber-500 text-slate-900 hover:bg-amber-400"
          }`}
        >
          {status === "copied" ? "✓ 已複製，貼給朋友吧" : "複製訊息和連結"}
        </button>
        {status === "manual" && (
          <textarea
            readOnly
            rows={4}
            value={`${text}\n${url}`}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="無法自動複製，請長按選取文字"
            className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-sm text-slate-700 select-text"
          />
        )}
        <button onClick={onClose} className="mt-3 text-sm font-bold text-slate-500 hover:text-slate-700">
          關閉
        </button>
      </div>
    </div>
  );
}
