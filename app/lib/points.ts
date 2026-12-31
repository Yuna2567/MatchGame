// 福氣點: points earned by playing on 慈濟島, spent on clothes in the closet.
// Kept in this browser's localStorage only, like the rest of the island.
import { markDaily } from "./daily";
import type { StampId } from "./island";
import { readPref, writePref } from "./prefs";

const POINTS_KEY = "island:points";
const OWNED_KEY = "island:owned";
/** Everything ever earned; spending and giving don't lower it. The 排行榜 goes by this. */
const EARNED_KEY = "island:earned";
/** 福氣點 put in the 大竹筒. */
const GIVEN_KEY = "island:given";
export const POINTS_KEYS = [POINTS_KEY, OWNED_KEY, EARNED_KEY, GIVEN_KEY];

/** Fired on window whenever points or owned items change. */
const CHANGE = "island:points-change";

export const STAMP_POINTS = 50;
export const QUEST_POINTS = 30;
export const BAG_POINTS = 10;
/** Helping again with an errand done before, once a day each. */
export const QUEST_AGAIN_POINTS = 15;
/** 挑戰目標: extra for a round that goes well past the stamp goal, every time. */
export const CHALLENGE_POINTS = 15;
export const CHALLENGE_AT: Record<StampId, number> = {
  match: 8,
  blocks: 15,
  recycle: 18,
  bamboo: 240,
  kitchen: 12,
  relief: 13,
};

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

function readCount(key: string): number {
  const n = Math.floor(Number(readPref(key)));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
export const readPoints = () => readCount(POINTS_KEY);
/** Players from before this was counted start from what they have now. */
export const readEarned = () => Math.max(readCount(EARNED_KEY), readPoints());
export const readGiven = () => readCount(GIVEN_KEY);

/** Adds points; returns how many were added. */
export function earnPoints(n: number): number {
  const add = Math.max(0, Math.round(n));
  if (add > 0) {
    writePref(EARNED_KEY, String(readEarned() + add));
    writePref(POINTS_KEY, String(readPoints() + add));
    notify();
  }
  return add;
}

/** Takes points away if there are enough; false (and no change) otherwise. */
export function spendPoints(n: number): boolean {
  const have = readPoints();
  if (n < 0 || have < n) return false;
  writePref(EARNED_KEY, String(readEarned()));
  writePref(POINTS_KEY, String(have - n));
  notify();
  return true;
}

/** Puts 福氣點 in the 大竹筒 (game points only, never money); false if short. */
export function givePoints(n: number): boolean {
  if (!(n > 0) || !spendPoints(n)) return false;
  writePref(GIVEN_KEY, String(readGiven() + n));
  notify();
  return true;
}

/** Points for one round, without saving them. */
export function roundPoints(game: StampId, score: number, quit = false): number {
  if (!(score > 0)) return 0;
  const share = Math.min(1, score / FULL_AT[game]);
  const full = Math.round(ROUND_MIN + (ROUND_MAX - ROUND_MIN) * share);
  if (quit) return Math.max(1, Math.min(QUIT_MAX, Math.round(full / 3)));
  return full + (score >= CHALLENGE_AT[game] ? CHALLENGE_POINTS : 0);
}

/**
 * Saves the points for a round and returns them (0 when nothing was done).
 * `score` is the game's main count (see FULL_AT); pass quit: true when the
 * player left part way. e.g. earnRoundPoints("blocks", lines).
 * A round carried on by 復活 passes `paid`, the score already paid for, and
 * only gets the difference.
 */
export function earnRoundPoints(game: StampId, score: number, opts: { quit?: boolean; paid?: number } = {}): number {
  const n = earnPoints(Math.max(0, roundPoints(game, score, opts.quit) - roundPoints(game, opts.paid ?? 0)));
  // A finished round may also tick off one of today's three small goals.
  return n + (opts.quit || !(score > 0) ? 0 : markDaily("game"));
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
