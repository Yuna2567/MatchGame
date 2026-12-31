"use client";

// The small 懶人包-style pieces 慈濟島 is built from: sheets, stamps, pills.

import { useEffect, useRef, type ReactNode } from "react";
import type { Look } from "./Avatar";
import { CloseIcon } from "./GameChrome";
import type { RoleTagStyle } from "./islandArt";

// Colours for the 懶人包-style UI; they follow the colour mode (see app/theme.css).
export const NAVY = "var(--tc-blue)";
export const CORAL = "var(--tc-coral)";
export const INK = "var(--tc-line)";

export function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M5.2 7.2V5.3c.1-1.7 1.2-2.8 2.8-2.8s2.7 1.2 2.8 2.9v1.8" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M3.2 7.4c3.2-.4 6.4-.3 9.6 0 .3 2.3.3 4.6 0 6.9-3.2.4-6.4.3-9.6 0-.3-2.3-.3-4.6 0-6.9z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx="8" cy="10.8" r="1.1" fill="#ffffff" />
    </svg>
  );
}

export function Stamp({ place, size = 64, faded = false }: { place: string; size?: number; faded?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center text-center leading-tight font-bold ${faded ? "hd-stamp-empty" : "hd-stamp rotate-[-8deg]"}`}
      style={{ width: size, height: size, fontSize: Math.max(10, size / 5.6) }}
    >
      {place}
      <br />
      {faded ? "未蓋章" : "過關"}
    </span>
  );
}

// Buttons: a solid royal-blue pill, or a cream pill with blue writing.
export const primaryBtn = "hd-btn block min-h-12 py-3 text-center text-[18px]";
export const secondaryBtn = "hd-btn-2 block min-h-12 py-3 text-center text-[18px]";
/** A cream 懶人包 card inside a sheet. */
export const cardBox = "hd-card";
/** A pink 懶人包 card inside a sheet. */
export const noteBox = "hd-note";

/** A small coral title pill with a wavy line after it, for sections in a sheet. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2.5">
      <span className="hd-pill text-[15px]">{children}</span>
      <span className="hd-rule flex-1 translate-y-0.5" aria-hidden="true" />
    </p>
  );
}

/** A drawn asterisk sparkle, as on the 懶人包 sheets. */
export function Sparkle({ className, color = CORAL }: { className?: string; color?: string }) {
  return (
    <svg viewBox="-10 -10 20 20" className={className} aria-hidden="true">
      <path
        d="M0.4 -8.8L-0.3 8.6M-8.6 0.6L8.8 -0.4M-6.2 -5.9L6.4 6.1M-5.8 6.3L6.1 -6"
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** A loose coral hand line with a little loop, as under the 懶人包 titles. */
export function TitleRule({ className = "mx-auto mt-1 w-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 12" className={`block h-3 ${className}`} aria-hidden="true">
      <path
        d="M4 8.5C30 6.5 58 5.2 80 4.6c-10 2.4-14 4.6-7 5.2 9 .5 30-2.6 50-3.8 12-.7 22-1.2 33-1.4"
        fill="none"
        stroke={INK}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The little point under a speech bubble, aimed at whoever is talking; it covers the bubble's edge there. */
export function BubbleTail({ left, top }: { left: string; top: string }) {
  return (
    <svg
      viewBox="0 0 16 12"
      className="ui-tail pointer-events-none absolute z-10 h-3 w-4 -translate-x-1/2 -translate-y-[7px]"
      style={{ left, top }}
      aria-hidden="true"
    >
      <path d="M0.5 0.5H15.5L8.6 11.2Z" fill="#ffffff" />
    </svg>
  );
}

/** Sheets open right now, newest last; Esc closes only the top one. */
const openSheets: object[] = [];
export const isTyping = (t: EventTarget | null) => t instanceof Element && !!t.closest('input,textarea,select,[contenteditable="true"]');

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  // Take focus when opening (so keys go to the sheet), give it back on close.
  useEffect(() => {
    const me = {};
    openSheets.push(me);
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    box.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (openSheets[openSheets.length - 1] !== me) return;
      if (e.key === "Escape") {
        e.preventDefault();
        return closeRef.current();
      }
      // Enter or Space presses the sheet's main button, unless another button has the focus.
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.target instanceof Element && box.current?.contains(e.target) && e.target.closest("button,a")) return;
      e.preventDefault();
      box.current?.querySelector<HTMLElement>("[data-primary]:not(:disabled)")?.click();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openSheets.splice(openSheets.indexOf(me), 1);
      if (before && before !== document.body && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="hd-font ui-fade fixed inset-0 z-50 flex items-end justify-center bg-[#303c44]/30 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="hd-sheet hd-sheet-bottom sheet-in relative max-h-[92dvh] w-full max-w-sm overflow-y-auto overscroll-contain px-(--sheet-x) pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-(--hd-text) outline-none sm:pb-5 lg:max-h-[88dvh] lg:max-w-[480px]"
      >
        {/* The 懶人包 title: a tilted coral pill with a tail, the × on the right. Stays put while the rest scrolls. */}
        <div className="sticky -top-5 z-10 -mx-(--sheet-x) -mt-5 -mb-2.5 flex items-start justify-between gap-2 bg-white px-(--sheet-x) pt-5 pb-2.5">
          <h2 className="hd-pill ml-0.5 text-[22px]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            title="關閉"
            className="-mt-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--tc-blue) transition hover:bg-(--tc-pink-card) active:scale-95"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A small 福 coin: a coral disc with white writing. */
export function FuCoin({ className = "h-5 w-5 text-[10px]" }: { className?: string }) {
  return (
    <span
      className={`hd-coin flex shrink-0 items-center justify-center leading-none font-bold ${className}`}
      aria-hidden="true"
    >
      福
    </span>
  );
}

export function PointsPill({ points, className = "" }: { points: number; className?: string }) {
  return (
    <span
      className={`hd-chip flex h-8 items-center gap-1.5 pr-3 pl-1.5 text-[14px] tabular-nums ${className}`}
      style={{ color: NAVY }}
    >
      <FuCoin />
      {points} 點
    </span>
  );
}

/** A role tag as a small chip in a sheet or bubble, with where they help out. */
export function RoleChip({ tag, place }: { tag: RoleTagStyle; place?: string }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="isle-role-chip" style={{ background: tag.bg, color: tag.fg }}>
        {tag.text}
      </span>
      {place && <span className="text-xs text-(--hd-text)/70">{place}</span>}
    </span>
  );
}

export const GUIDE_LOOK: Look = { outfit: "volunteer", hair: "short", hairColor: "#303c44", skin: "#eec29d", accessories: ["lantern"] };


/** A yes / no question in the island's own style. */
export function ConfirmSheet({ title, body, yes, onYes, onClose }: { title: string; body: string; yes: string; onYes: () => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="mt-4 text-[16px] leading-relaxed text-(--hd-navy)">{body}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className={secondaryBtn}>
          取消
        </button>
        <button
          type="button"
          data-primary
          onClick={() => {
            onClose();
            onYes();
          }}
          className={primaryBtn}
        >
          {yes}
        </button>
      </div>
    </Sheet>
  );
}
