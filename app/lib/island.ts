// 慈濟島 progress: stamps earned in the games, lucky bags found on the map,
// and which rewards that unlocks. Kept in this browser's localStorage only.
import { readPref, writePref } from "./prefs";

export type StampId = "match" | "blocks" | "recycle";

export interface Stage {
  id: StampId;
  place: string;
  game: string;
  href: string;
  /** What the player must do in the game to earn the stamp. */
  goal: string;
  reward: string;
}

export const STAGES: Stage[] = [
  { id: "match", place: "喜氣廣場", game: "喜氣對對碰", href: "/match", goal: "通過任何一關", reward: "小燈籠" },
  { id: "blocks", place: "福氣工坊", game: "福氣方塊", href: "/blocks", goal: "一局消除 5 行", reward: "福氣唐裝" },
  { id: "recycle", place: "環保站", game: "環保小達人", href: "/recycle", goal: "一局答對 8 題", reward: "環保袋" },
];

export const BLOCKS_GOAL_LINES = 5;
export const RECYCLE_GOAL_RIGHT = 8;
export const BAG_COUNT = 5;

const STAMPS_KEY = "island:stamps";
const SEEN_KEY = "island:stamps-seen";
const BAGS_KEY = "island:bags";
const CARD_KEY = "island:card";

function readList(key: string): string[] {
  try {
    const v = JSON.parse(readPref(key) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const isStamp = (x: string): x is StampId => STAGES.some((s) => s.id === x);

export function readStamps(): StampId[] {
  return readList(STAMPS_KEY).filter(isStamp);
}

/** Records a stamp; true when it is new, so the game can say so. */
export function earnStamp(id: StampId): boolean {
  const have = readStamps();
  if (have.includes(id)) return false;
  writePref(STAMPS_KEY, JSON.stringify([...have, id]));
  return true;
}

/** Stamps earned since the island last celebrated them. */
export function unseenStamps(): StampId[] {
  const seen = readList(SEEN_KEY);
  return readStamps().filter((s) => !seen.includes(s));
}

export function markStampsSeen() {
  writePref(SEEN_KEY, JSON.stringify(readStamps()));
}

export function readBags(): number[] {
  return readList(BAGS_KEY)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 0 && n < BAG_COUNT);
}

export function collectBag(i: number): number[] {
  const bags = readBags();
  if (bags.includes(i)) return bags;
  const next = [...bags, i];
  writePref(BAGS_KEY, JSON.stringify(next.map(String)));
  return next;
}

export function readCard(): boolean {
  return readPref(CARD_KEY) === "1";
}

export function receiveCard() {
  writePref(CARD_KEY, "1");
}

/**
 * How many stops are open: every stage from the start, plus the summit once
 * all the stamps are in. STAGES.length + 1 means the summit is open too.
 */
export function openStages(stamps: StampId[]): number {
  return STAGES.every((s) => stamps.includes(s.id)) ? STAGES.length + 1 : STAGES.length;
}
