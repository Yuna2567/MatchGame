// Rules and data for 蔬食便當 (香積廚房). Pure functions only, no React.
// Every ingredient is plant-based: no meat, fish or egg.

export type IngredientId =
  | "rice"
  | "grain_rice"
  | "greens"
  | "tofu"
  | "mushroom"
  | "corn"
  | "carrot"
  | "kelp"
  | "pumpkin"
  | "eryngii";

export interface Ingredient {
  id: IngredientId;
  name: string;
  /** Each lunchbox has exactly one base (rice) and some sides. */
  kind: "base" | "side";
}

/** Shelf order: two rows of five. */
export const INGREDIENTS: Ingredient[] = [
  { id: "rice", name: "白飯", kind: "base" },
  { id: "grain_rice", name: "五穀飯", kind: "base" },
  { id: "greens", name: "青菜", kind: "side" },
  { id: "tofu", name: "豆腐", kind: "side" },
  { id: "mushroom", name: "香菇", kind: "side" },
  { id: "corn", name: "玉米", kind: "side" },
  { id: "carrot", name: "紅蘿蔔", kind: "side" },
  { id: "kelp", name: "海帶", kind: "side" },
  { id: "pumpkin", name: "南瓜", kind: "side" },
  { id: "eryngii", name: "杏鮑菇", kind: "side" },
];
export const SHELF_COLS = 5;

const BASES = INGREDIENTS.filter((i) => i.kind === "base").map((i) => i.id);
const SIDES = INGREDIENTS.filter((i) => i.kind === "side").map((i) => i.id);
const NEW_SIDES: IngredientId[] = ["pumpkin", "eryngii"];

export const ROUND_SECONDS = 60;
/** Points for a small lunchbox; bigger boxes are worth a little more. */
export const MEAL_POINTS = 10;
export const QUICK_BONUS = 5;
/** Time allowed per ingredient for the quick bonus, counted from when the order shows. */
export const QUICK_MS_PER_ITEM = 2000;

export type BoxSize = "small" | "regular" | "big";
export const BOX_SIDES: Record<BoxSize, number> = { small: 2, regular: 3, big: 4 };
export const BOX_NAME: Record<BoxSize, string> = { small: "小便當", regular: "便當", big: "大便當" };
const BOX_POINTS: Record<BoxSize, number> = { small: MEAL_POINTS, regular: MEAL_POINTS + 2, big: MEAL_POINTS + 5 };
export const BIG_POINTS = BOX_POINTS.big;

export const SPECIAL_BONUS = 8;
export const RUSH_BONUS = 5;
export const RUSH_COUNT = 3;

/** Who the lunchbox is for. Plain labels only. */
const WHO = ["志工午餐", "送去關懷戶", "環保站的志工", "來幫忙的師姊", "來幫忙的師兄", "值班的志工", "隔壁鄰居", "打掃完的志工"];
const THANKS = ["謝謝", "感恩", "辛苦了", "好香", "謝謝你"];

export interface Order {
  /** Base first, then sides. */
  items: IngredientId[];
  size: BoxSize;
  who: string;
  /** Said when it's served. */
  thanks: string;
  /** special: worth SPECIAL_BONUS more; rush: one of a few quick ones in a row. */
  type: "normal" | "special" | "rush";
  /** For rush orders: which one of the run (1-based). */
  rushNo: number;
}

/** Decided once per round: after this many lunchboxes, a run of rush orders comes in. */
export interface RoundPlan {
  rushAt: number;
}

export function planRound(rng: () => number = Math.random): RoundPlan {
  return { rushAt: 2 + Math.floor(rng() * 4) };
}

/** Rush order number (1..RUSH_COUNT) for the next order, or 0 if it isn't a rush order. */
export function rushNumber(plan: RoundPlan, mealsDone: number): number {
  const k = mealsDone - plan.rushAt + 1;
  return k >= 1 && k <= RUSH_COUNT ? k : 0;
}

export function ingredientName(id: IngredientId): string {
  return INGREDIENTS.find((i) => i.id === id)?.name ?? id;
}

function pick<T>(list: T[], count: number, rng: () => number): T[] {
  const pool = [...list];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

const pickOne = <T,>(list: T[], rng: () => number) => list[Math.floor(rng() * list.length)];

const sameOrder = (a: Order, b: Order) =>
  a.items.length === b.items.length && a.items.every((id) => b.items.includes(id));

function pickSize(mealsDone: number, rng: () => number): BoxSize {
  if (mealsDone < 2) return "small";
  const r = rng();
  // Big boxes come up more as the round goes on.
  const big = mealsDone < 5 ? 0.2 : 0.35;
  if (r < big) return "big";
  if (r < big + 0.45) return "regular";
  return "small";
}

/** A new order, never the same set as the one before. Call from handlers only. */
export function makeOrder(mealsDone: number, prev: Order | null, plan: RoundPlan, rng: () => number = Math.random): Order {
  const rushNo = rushNumber(plan, mealsDone);
  let type: Order["type"] = rushNo ? "rush" : "normal";
  if (!rushNo && mealsDone >= 2 && prev?.type !== "special" && rng() < 0.22) type = "special";
  const size: BoxSize = type === "rush" ? "small" : type === "special" ? (rng() < 0.5 ? "regular" : "big") : pickSize(mealsDone, rng);
  const who = pickOne(WHO.filter((w) => w !== prev?.who), rng);
  const thanks = pickOne(THANKS, rng);

  for (let tries = 0; ; tries++) {
    let sides: IngredientId[];
    if (type === "special") {
      // A special order always asks for one of the newer dishes.
      const must = pickOne(NEW_SIDES, rng);
      sides = [must, ...pick(SIDES.filter((s) => s !== must), BOX_SIDES[size] - 1, rng)];
    } else {
      sides = pick(SIDES, BOX_SIDES[size], rng);
    }
    // Keep the shelf order so the ticket reads the same way the shelf does.
    sides.sort((a, b) => SIDES.indexOf(a) - SIDES.indexOf(b));
    const order: Order = { items: [pickOne(BASES, rng), ...sides], size, who, thanks, type, rushNo };
    if (!prev || !sameOrder(order, prev) || tries > 10) return order;
  }
}

/** 長輩模式: always a small lunchbox, no rush and no special orders. */
export function easyOrder(prev: Order | null, rng: () => number = Math.random): Order {
  for (let tries = 0; ; tries++) {
    const order = makeOrder(0, prev, { rushAt: Infinity }, rng);
    if (!prev || !sameOrder(order, prev) || tries > 10) return order;
  }
}

export type TapResult = "add" | "already" | "wrong";

export function tapResult(order: Order, inBox: IngredientId[], id: IngredientId): TapResult {
  if (!order.items.includes(id)) return "wrong";
  return inBox.includes(id) ? "already" : "add";
}

export function missing(order: Order, inBox: IngredientId[]): IngredientId[] {
  return order.items.filter((id) => !inBox.includes(id));
}

export function quickLimitMs(order: Order): number {
  return order.items.length * QUICK_MS_PER_ITEM;
}

/**
 * Points for one finished lunchbox: by box size, plus the special or rush
 * extra. The quick bonus needs no wrong taps and a quick finish.
 */
export function mealScore(order: Order, elapsedMs: number, clean: boolean): { points: number; quick: boolean; extra: number } {
  const quick = clean && elapsedMs <= quickLimitMs(order);
  const extra = order.type === "special" ? SPECIAL_BONUS : order.type === "rush" ? RUSH_BONUS : 0;
  return { points: BOX_POINTS[order.size] + extra + (quick ? QUICK_BONUS : 0), quick, extra };
}
