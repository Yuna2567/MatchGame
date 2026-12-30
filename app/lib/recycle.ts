// Items and bins for 環保小達人. Sorting follows the general categories used in
// Taiwan's household recycling; items whose bin depends on local rules (paper
// cups, foil-lined drink boxes, batteries) are left out on purpose.

export type BinId = "paper" | "plastic" | "metal" | "glass" | "trash";

export interface Bin {
  id: BinId;
  name: string;
}

export const BINS: Bin[] = [
  { id: "paper", name: "紙類" },
  { id: "plastic", name: "塑膠類" },
  { id: "metal", name: "鐵鋁罐" },
  { id: "glass", name: "玻璃類" },
  { id: "trash", name: "一般垃圾" },
];

export type ItemId =
  | "pet_bottle"
  | "shampoo"
  | "yogurt_bottle"
  | "soda_can"
  | "food_can"
  | "soy_bottle"
  | "jam_jar"
  | "newspaper"
  | "carton_box"
  | "notebook"
  | "tissue"
  | "broken_bowl"
  | "dish_soap"
  | "milk_can"
  | "glass_bottle"
  | "magazine"
  | "paper_bag"
  | "used_mask";

export interface Item {
  id: ItemId;
  name: string;
  bin: BinId;
  /** Shown after a wrong answer, so the player learns why. */
  tip: string;
}

export const ITEMS: Item[] = [
  { id: "pet_bottle", name: "寶特瓶", bin: "plastic", tip: "寶特瓶是塑膠，倒乾淨、壓扁再回收。" },
  { id: "shampoo", name: "洗髮精空瓶", bin: "plastic", tip: "洗髮精瓶是塑膠，沖乾淨再回收。" },
  { id: "yogurt_bottle", name: "養樂多空瓶", bin: "plastic", tip: "小小的養樂多瓶也是塑膠，可以回收。" },
  { id: "soda_can", name: "飲料鋁罐", bin: "metal", tip: "飲料罐是鋁做的，放鐵鋁罐。" },
  { id: "food_can", name: "罐頭鐵罐", bin: "metal", tip: "罐頭是鐵罐，沖乾淨再回收。" },
  { id: "soy_bottle", name: "醬油玻璃瓶", bin: "glass", tip: "玻璃瓶沖乾淨，放玻璃類。" },
  { id: "jam_jar", name: "果醬玻璃罐", bin: "glass", tip: "玻璃罐放玻璃類，金屬蓋子要拆下來分開放。" },
  { id: "newspaper", name: "舊報紙", bin: "paper", tip: "報紙攤平疊好，放紙類。" },
  { id: "carton_box", name: "紙箱", bin: "paper", tip: "紙箱壓平，放紙類。" },
  { id: "notebook", name: "舊筆記本", bin: "paper", tip: "舊書本、筆記本都是紙類。" },
  { id: "tissue", name: "用過的衛生紙", bin: "trash", tip: "用過的衛生紙髒了，不能回收，要丟一般垃圾。" },
  { id: "broken_bowl", name: "破掉的陶瓷碗", bin: "trash", tip: "陶瓷不是玻璃，不能回收；包好再丟一般垃圾。" },
  { id: "dish_soap", name: "洗碗精空瓶", bin: "plastic", tip: "洗碗精瓶是塑膠，沖乾淨再回收。" },
  { id: "milk_can", name: "奶粉空罐", bin: "metal", tip: "奶粉罐是鐵罐，清乾淨放鐵鋁罐。" },
  { id: "glass_bottle", name: "玻璃汽水瓶", bin: "glass", tip: "玻璃瓶沖乾淨，放玻璃類。" },
  { id: "magazine", name: "舊雜誌", bin: "paper", tip: "雜誌、型錄都是紙類，疊好綁起來。" },
  { id: "paper_bag", name: "牛皮紙袋", bin: "paper", tip: "乾淨的紙袋是紙類，摺平再回收。" },
  { id: "used_mask", name: "用過的口罩", bin: "trash", tip: "用過的口罩不能回收，摺好丟一般垃圾。" },
];

export const binName = (id: BinId) => BINS.find((b) => b.id === id)!.name;

/** A shuffled round of every item, never starting with the item just shown. */
export function nextRound(last: ItemId | null, random: () => number = Math.random): Item[] {
  const round = [...ITEMS];
  for (let i = round.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [round[i], round[j]] = [round[j], round[i]];
  }
  if (round[0].id === last) [round[0], round[1]] = [round[1], round[0]];
  return round;
}

export const ROUND_SECONDS = 60;
export const POINTS = 10;
/** Every this many right answers in a row earns a bonus. */
export const STREAK = 5;
export const STREAK_BONUS = 20;

/** 連續題: three in a row, all right for a bonus. */
export const CHAIN_LEN = 3;
export const CHAIN_BONUS = 15;
/** 快問快答: a short burst where every right answer counts double. */
export const SPEED_MS = 8000;

/** Picked at random after a right answer, so the praise isn't always the same. */
export const PRAISE = ["答對了", "對喔", "好眼力", "分得好", "沒錯", "很熟喔", "就是這樣", "厲害"];

/** A praise line. Event handlers only. */
export const pickPraise = (random: () => number = Math.random) => PRAISE[Math.floor(random() * PRAISE.length)];

/** Decides whether a challenge starts now, and which. Event handlers only. */
export function rollChallenge(chance: number, random: () => number = Math.random): "chain" | "speed" | null {
  if (random() >= chance) return null;
  return random() < 0.5 ? "chain" : "speed";
}
