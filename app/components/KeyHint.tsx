"use client";

import type { ReactNode } from "react";
import { MoveIcon, type MoveId } from "./uiIcons";

/** Arrow keys are named by these characters and drawn as strokes. */
const ARROW_KEYS: Record<string, MoveId> = { "←": "left", "→": "right", "↑": "up", "↓": "down" };

/**
 * Small keyboard-key label (a flat white chip), shown on computers only (lg and up): phones have
 * no keyboard, so the hint would just be clutter there.
 */
export function Kbd({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      aria-hidden="true"
      className={`hidden min-w-[1.6em] items-center justify-center rounded-md bg-white px-1 font-sans text-[11px] leading-[1.6] font-bold lg:inline-flex ${className}`}
    >
      {typeof children === "string" && ARROW_KEYS[children] ? <MoveIcon id={ARROW_KEYS[children]} className="my-[0.2em] h-3 w-3" /> : children}
    </kbd>
  );
}

/** A row in the desktop key list: the keys, then what they do. */
export function KeyRow({ keys, children }: { keys: ReactNode[]; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className="flex shrink-0 gap-1">
        {keys.map((k, i) => (
          <Kbd key={i}>{k}</Kbd>
        ))}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Number keys 1–9 then 0 map to the first ten buttons, in order. */
export const NUMBER_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

/**
 * True when a game key should be left alone: a popup is open (its own buttons
 * take Space / Enter), the player is typing, or a shortcut with Ctrl / ⌘ / Alt.
 */
export function ignoreGameKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  if (document.querySelector('[aria-modal="true"]')) return true;
  const t = e.target as HTMLElement | null;
  return !!t?.closest?.("input, textarea, select, [contenteditable]");
}

/**
 * Space / Enter on a focused button or link should press that button, unless
 * it sits in the play area (marked data-kbd-play), where the game uses them.
 */
export function focusedControl(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t?.closest?.("button, a") && !t.closest("[data-kbd-play]");
}
