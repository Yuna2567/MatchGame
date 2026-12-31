import { useSyncExternalStore } from "react";
import { readPref, writePref } from "./prefs";

// 長輩模式: one switch for the island and every game. Text and buttons grow
// (the .easy rules in globals.css), rounds give twice the time, and every game
// has a much simpler set of rules of its own (look for `easy` in lib/).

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

/** For event handlers; components use useEasy(). */
export const readEasy = () => readPref(EASY_KEY) === "1";

/** False while the page is prerendered, then what this browser has saved. */
export const useEasy = () => useSyncExternalStore(subscribe, () => readEasy(), () => false);

/** Twice the time for the timed games. */
export const roundSeconds = (seconds: number, easy: boolean) => (easy ? Math.round(seconds * 2) : seconds);
/** Coins fall, and their clock runs, at this pace. */
export const EASY_PACE = 0.75;
/** Blocks take this many times longer to fall. */
export const EASY_FALL = 2.2;
