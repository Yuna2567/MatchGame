"use client";

import { Dialog } from "./GameChrome";
import type { ReactNode } from "react";
import { EasySwitch } from "./EasyMode";
import { COLOR_MODES, ColorModeContext, TileFace, type ColorMode, type TileType } from "./icons";

const PREVIEW_TILES: TileType[] = ["bamboo_tube", "praying_hands", "lotus_flower", "coin", "lotus_leaf"];

export default function ColorModeModal({
  mode,
  onChange,
  onClose,
  preview,
  inRound = false,
  title = "大字和色彩",
}: {
  title?: string;
  /** A round is on: 長輩模式 has its own rules and its own 排行榜, so it can't be switched half way. */
  inRound?: boolean;
  /** Sample shown under each option; defaults to match-game tiles. */
  preview?: (mode: ColorMode) => ReactNode;
  mode: ColorMode;
  onChange: (mode: ColorMode) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      onClose={onClose}
      labelledBy="color-mode-title"
      outerClass="hd-font z-[65] bg-[#303c44]/30 p-6"
      className="hd-sheet max-h-[85vh] w-full max-w-sm overflow-y-auto px-5 pt-5 pb-5 text-left text-(--tc-text)"
    >
        <h2 id="color-mode-title" className="hd-pill mb-5 ml-0.5 text-[22px]">
          {title}
        </h2>
        <EasySwitch className="mb-3" locked={inRound} />
        <div className="space-y-3">
          {COLOR_MODES.map((option) => {
            const selected = option.id === mode;
            return (
              <button
                key={option.id}
                aria-pressed={selected}
                onClick={() => onChange(option.id)}
                className={`hd-press w-full rounded-[22px] p-4 text-left ${selected ? "bg-(--tc-pink-card)" : "bg-(--tc-cream-card)"}`}
              >
                <span className="flex items-center justify-between text-[17px] text-(--tc-blue)">
                  {option.name}
                  {selected && <span className="rounded-full bg-(--tc-blue) px-2.5 py-0.5 text-xs text-white">使用中</span>}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-(--tc-text)/75">{option.description}</span>
                {preview ? (
                  <span data-color-mode={option.id} className="mt-2 block">
                    {preview(option.id)}
                  </span>
                ) : (
                <ColorModeContext.Provider value={option.id}>
                  <span className="mt-2 flex gap-2">
                    {PREVIEW_TILES.map((type) => (
                      <span key={type} className="h-11 w-11 rounded-[12px] bg-white p-1">
                        <TileFace type={type} />
                      </span>
                    ))}
                  </span>
                </ColorModeContext.Provider>
                )}
              </button>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="hd-btn mt-5 min-h-12 w-full py-2.5 text-[18px]"
        >
          完成
        </button>
    </Dialog>
  );
}
