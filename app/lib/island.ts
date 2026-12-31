// 慈濟島 progress: stamps earned in the games, lucky bags found on the map,
// and which rewards that unlocks. Kept in this browser's localStorage only.
import { ACCESSORIES, DEFAULT_LOOK, OUTFITS, parseLook } from "../components/Avatar";
import { BAG_POINTS, POINTS_KEYS, STAMP_POINTS, earnPoints } from "./points";
import { readPref, writePref } from "./prefs";
import { DAILY_KEYS } from "./daily";
import { QUEST_KEYS } from "./quests";

export type StampId = "match" | "blocks" | "recycle" | "bamboo" | "kitchen" | "relief";

export interface Stage {
  id: StampId;
  place: string;
  game: string;
  href: string;
  /** What the player must do in the game to earn the stamp. */
  goal: string;
  reward: string;
  /** Past this in one round: CHALLENGE_POINTS more (CHALLENGE_AT in points.ts). */
  challenge: string;
}

export const STAGES: Stage[] = [
  { id: "match", place: "靜思書軒", game: "喜氣對對碰", href: "/match", goal: "通過任何一關", reward: "小燈籠", challenge: "通過第 8 關以後的關卡" },
  { id: "blocks", place: "大愛屋", game: "福氣方塊", href: "/blocks", goal: "一局消除 5 行", reward: "福氣唐裝", challenge: "一局消除 15 行" },
  { id: "recycle", place: "環保站", game: "環保小達人", href: "/recycle", goal: "一局答對 8 題", reward: "環保袋", challenge: "一局答對 18 題" },
  { id: "bamboo", place: "竹林小屋", game: "竹筒歲月", href: "/bamboo", goal: "一局存到 100 元", reward: "小竹筒", challenge: "一局存到 240 元" },
  { id: "kitchen", place: "香積廚房", game: "蔬食便當", href: "/kitchen", goal: "一局做好 5 份便當", reward: "香積圍裙", challenge: "一局做好 12 份便當" },
  { id: "relief", place: "物資倉庫", game: "物資打包", href: "/relief", goal: "一局打包 6 箱", reward: "救援背包", challenge: "一局打包 13 箱" },
];

export const BLOCKS_GOAL_LINES = 5;
export const RECYCLE_GOAL_RIGHT = 8;
export const BAMBOO_GOAL_COINS = 100;
export const KITCHEN_GOAL_MEALS = 5;
export const RELIEF_GOAL_BOXES = 6;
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

/** Records a stamp; true when it is new, so the game can say so. A new stamp gives STAMP_POINTS 福氣點. */
export function earnStamp(id: StampId): boolean {
  const have = readStamps();
  if (have.includes(id)) return false;
  writePref(STAMPS_KEY, JSON.stringify([...have, id]));
  earnPoints(STAMP_POINTS);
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
  earnPoints(BAG_POINTS);
  return next;
}

export function readCard(): boolean {
  return readPref(CARD_KEY) === "1";
}

export function receiveCard() {
  writePref(CARD_KEY, "1");
}

/** Any this many stamps open 靜思精舍 and its 通關賀卡; the rest are for whoever wants to see it all. */
export const CARD_STAMPS = 3;
export const cardReady = (stamps: StampId[]) => stamps.length >= CARD_STAMPS;

/** What the stamps so far mean for the card, in one line. `card`: already received. */
export function cardProgress(stamps: StampId[], card: boolean): string {
  if (stamps.length >= STAGES.length) return card ? "六關都過了，賀卡換成「全島圓滿」了" : "六關都過了！去靜思精舍領賀卡吧";
  if (card) return `賀卡上有 ${stamps.length} 個章了`;
  return cardReady(stamps) ? "可以去靜思精舍領通關賀卡了" : `再過 ${CARD_STAMPS - stamps.length} 關，就能領通關賀卡`;
}

const LOOK_KEY = "island:look";

/**
 * Starts the island over: clears stamps, lucky bags, errands, the certificate,
 * 福氣點 and the clothes bought with them. The rest of the chosen look, colour
 * mode and game best scores are kept.
 */
export function resetIsland() {
  try {
    const saved = readPref(LOOK_KEY);
    if (saved) {
      const look = parseLook(saved);
      const boughtOutfit = OUTFITS.find((o) => o.id === look.outfit)?.price;
      const keep = look.accessories.filter((id) => !ACCESSORIES.find((a) => a.id === id)?.price);
      if (boughtOutfit || keep.length !== look.accessories.length) {
        writePref(
          LOOK_KEY,
          JSON.stringify({
            ...look,
            outfit: boughtOutfit ? DEFAULT_LOOK.outfit : look.outfit,
            accessories: keep,
          })
        );
      }
    }
    for (const key of [STAMPS_KEY, SEEN_KEY, BAGS_KEY, CARD_KEY, "island:intro", ...QUEST_KEYS, ...POINTS_KEYS, ...DAILY_KEYS]) localStorage.removeItem(key);
    sessionStorage.removeItem("island:pos");
  } catch {
    // Storage blocked: nothing to clear.
  }
}
