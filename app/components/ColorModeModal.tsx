"use client";

import type { ReactNode } from "react";
import { COLOR_MODES, ColorModeContext, TileFace, type ColorMode, type TileType } from "./icons";

const PREVIEW_TILES: TileType[] = ["bamboo_tube", "praying_hands", "lotus_flower", "coin", "lotus_leaf"];

export default function ColorModeModal({
  mode,
  onChange,
  onClose,
  preview,
}: {
  /** Sample shown under each option; defaults to match-game tiles. */
  preview?: (mode: ColorMode) => ReactNode;
  mode: ColorMode;
  onChange: (mode: ColorMode) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="color-mode-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-left shadow-xl"
      >
        <h2 id="color-mode-title" className="mb-3 text-center text-xl font-extrabold text-slate-800">
          色彩模式
        </h2>
        <div className="space-y-3">
          {COLOR_MODES.map((option) => {
            const selected = option.id === mode;
            return (
              <button
                key={option.id}
                aria-pressed={selected}
                onClick={() => onChange(option.id)}
                className={`w-full rounded-xl border-2 p-3 text-left transition ${
                  selected ? "border-sky-700 bg-sky-50" : "border-slate-200 bg-white hover:border-slate-400"
                }`}
              >
                <span className="flex items-center justify-between text-base font-bold text-slate-800">
                  {option.name}
                  {selected && <span className="text-sm text-sky-800">✓ 使用中</span>}
                </span>
                <span className="mt-0.5 block text-sm text-slate-600">{option.description}</span>
                {preview ? (
                  <span data-color-mode={option.id} className="mt-2 block">
                    {preview(option.id)}
                  </span>
                ) : (
                <ColorModeContext.Provider value={option.id}>
                  <span className="mt-2 flex gap-2">
                    {PREVIEW_TILES.map((type) => (
                      <span key={type} className="h-11 w-11 rounded-lg border border-slate-200 bg-white p-1">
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
          className="mt-4 w-full rounded-full bg-sky-700 py-2.5 font-bold text-white transition hover:bg-sky-800 active:scale-95"
        >
          完成
        </button>
      </div>
    </div>
  );
}
