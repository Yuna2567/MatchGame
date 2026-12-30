// 福氣點: points earned by playing on 慈濟島, spent on clothes in the closet.
// Kept in this browser's localStorage only, like the rest of the island.
import type { StampId } from "./island";
import { readPref, writePref } from "./prefs";

const POINTS_KEY = "island:points";
const OWNED_KEY = "island:owned";
export const POINTS_KEYS = [POINTS_KEY, OWNED_KEY];

/** Fired on window whenever points or owned items change. */
const CHANGE = "island:points-change";

export const STAMP_POINTS = 50;
export const QUEST_POINTS = 30;
export const BAG_POINTS = 10;

/** A finished round gives 5–30; quitting part way gives a little. */
const ROUND_MIN = 5;
const ROUND_MAX = 30;
const QUIT_MAX = 8;

/**
 * The score that earns the full ROUND_MAX in one round, per game.
 * match: the level just cleared; blocks: lines cleared; recycle: right answers;
 * bamboo: coins saved; kitchen: meals made; relief: boxes packed.
 */
const FULL_AT: Record<StampId, number> = {
  match: 5,
  blocks: 10,
  recycle: 12,
  bamboo: 160,
  kitchen: 8,
  relief: 9,
};

function notify() {
  try {
    window.dispatchEvent(new Event(CHANGE));
  } catch {}
}

/** For useSyncExternalStore: re-reads on changes here and in other tabs. */
export function subscribePoints(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || POINTS_KEYS.includes(e.key)) cb();
  };
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function readPoints(): number {
  const n = Math.floor(Number(readPref(POINTS_KEY)));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Adds points; returns how many were added. */
export function earnPoints(n: number): number {
  const add = Math.max(0, Math.round(n));
  if (add > 0) {
    writePref(POINTS_KEY, String(readPoints() + add));
    notify();
  }
  return add;
}

/** Takes points away if there are enough; false (and no change) otherwise. */
export function spendPoints(n: number): boolean {
  const have = readPoints();
  if (n < 0 || have < n) return false;
  writePref(POINTS_KEY, String(have - n));
  notify();
  return true;
}

/** Points for one round, without saving them. */
export function roundPoints(game: StampId, score: number, quit = false): number {
  if (!(score > 0)) return 0;
  const share = Math.min(1, score / FULL_AT[game]);
  const full = Math.round(ROUND_MIN + (ROUND_MAX - ROUND_MIN) * share);
  return quit ? Math.max(1, Math.min(QUIT_MAX, Math.round(full / 3))) : full;
}

/**
 * Saves the points for a round and returns them (0 when nothing was done).
 * `score` is the game's main count (see FULL_AT); pass quit: true when the
 * player left part way. e.g. earnRoundPoints("blocks", lines).
 */
export function earnRoundPoints(game: StampId, score: number, opts: { quit?: boolean } = {}): number {
  return earnPoints(roundPoints(game, score, opts.quit));
}

// ---------------------------------------------------------------- owned items

/** Item keys look like "outfit:lion" or "accessory:chefhat". */
export type ItemKey = `outfit:${string}` | `accessory:${string}`;

export function readOwned(): ItemKey[] {
  try {
    const v = JSON.parse(readPref(OWNED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is ItemKey => typeof x === "string" && /^(outfit|accessory):/.test(x)) : [];
  } catch {
    return [];
  }
}

/** Spends the price and keeps the item for good; false if short of points. */
export function buyItem(key: ItemKey, price: number): boolean {
  const owned = readOwned();
  if (owned.includes(key)) return true;
  if (!spendPoints(price)) return false;
  writePref(OWNED_KEY, JSON.stringify([...owned, key]));
  notify();
  return true;
}
