import { useSyncExternalStore } from "react";
import { readPref, writePref } from "./prefs";

// 長輩模式: one switch for the island and every game. Text and buttons grow
// (the .easy rules in globals.css) and rounds give more time.

const EASY_KEY = "island:easy";
const CHANGE = "island:easy-change";

export function setEasy(on: boolean) {
  writePref(EASY_KEY, on ? "1" : "");
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(cb: () => void) {
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", cb);
  };
}

/** False while the page is prerendered, then what this browser has saved. */
export const useEasy = () => useSyncExternalStore(subscribe, () => readPref(EASY_KEY) === "1", () => false);

/** Half as much time again for the timed games. */
export const roundSeconds = (seconds: number, easy: boolean) => (easy ? Math.round(seconds * 1.5) : seconds);
/** Coins fall, and their clock runs, at this pace. */
export const EASY_PACE = 0.75;
/** Blocks take this many times longer to fall. */
export const EASY_FALL = 1.6;
