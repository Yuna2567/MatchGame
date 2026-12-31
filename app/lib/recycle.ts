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
  | "used_mask"
  | "milk_jug"
  | "lunch_box"
  | "toy_bucket"
  | "cookie_tin"
  | "foil_tray"
  | "coffee_can"
  | "honey_jar"
  | "vinegar_bottle"
  | "envelope"
  | "calendar"
  | "egg_tray"
  | "paper_tube"
  | "chopsticks"
  | "diaper"
  | "toothbrush"
  | "mirror"
  | "greasy_box"
  | "receipt";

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
  { id: "milk_jug", name: "鮮奶空瓶", bin: "plastic", tip: "塑膠鮮奶瓶沖乾淨，壓扁再回收。" },
  { id: "lunch_box", name: "塑膠便當盒", bin: "plastic", tip: "吃完把油沖掉，乾淨的塑膠盒才能回收。" },
  { id: "toy_bucket", name: "塑膠水桶", bin: "plastic", tip: "塑膠水桶也是塑膠，可以回收。" },
  { id: "cookie_tin", name: "餅乾鐵盒", bin: "metal", tip: "餅乾盒是鐵做的，放鐵鋁罐那一桶。" },
  { id: "foil_tray", name: "鋁箔盤", bin: "metal", tip: "鋁箔盤是鋁做的，沖乾淨、壓扁再回收。" },
  { id: "coffee_can", name: "咖啡鐵罐", bin: "metal", tip: "咖啡罐是鐵罐，倒乾淨再回收。" },
  { id: "honey_jar", name: "蜂蜜玻璃罐", bin: "glass", tip: "玻璃罐沖乾淨，蓋子拆下來分開放。" },
  { id: "vinegar_bottle", name: "醋的玻璃瓶", bin: "glass", tip: "玻璃瓶倒乾淨、沖一下，放玻璃類。" },
  { id: "envelope", name: "舊信封", bin: "paper", tip: "信封是紙類，有塑膠窗的先撕掉。" },
  { id: "calendar", name: "舊月曆", bin: "paper", tip: "月曆是紙類，金屬圈或釘子要先拆下來。" },
  { id: "egg_tray", name: "紙漿蛋盒", bin: "paper", tip: "紙做的蛋盒是紙類，乾淨的就能回收。" },
  { id: "paper_tube", name: "衛生紙捲筒", bin: "paper", tip: "捲筒是紙做的，壓扁放紙類。" },
  { id: "chopsticks", name: "用過的竹筷", bin: "trash", tip: "免洗竹筷不能回收，丟一般垃圾；自己帶環保筷更好。" },
  { id: "diaper", name: "用過的尿布", bin: "trash", tip: "尿布不能回收，包好丟一般垃圾。" },
  { id: "toothbrush", name: "舊牙刷", bin: "trash", tip: "牙刷混了好幾種材料，不好分開，丟一般垃圾。" },
  { id: "mirror", name: "破掉的鏡子", bin: "trash", tip: "鏡子背面有塗層，不能和玻璃瓶一起回收，包好再丟。" },
  { id: "greasy_box", name: "沾油的披薩盒", bin: "trash", tip: "沾到油的紙不能回收，乾淨的那一半可以撕下來回收。" },
  { id: "receipt", name: "感熱紙發票", bin: "trash", tip: "感熱紙有塗料，不能當紙類回收，丟一般垃圾。" },
];

export const binName = (id: BinId) => BINS.find((b) => b.id === id)!.name;

const itemOf = (id: ItemId) => ITEMS.find((x) => x.id === id)!;

/**
 * Four kinds of question, mixed at random:
 * bin: which bin does this go in; find: which of three things goes in this
 * bin; yesno: is this right; first: what to do before recycling it.
 */
export type Question =
  | { kind: "bin"; key: string; item: Item; /** 長輩模式: only these bins to pick from. */ bins?: BinId[] }
  | { kind: "find"; key: string; item: Item; bin: BinId; options: Item[] }
  | { kind: "yesno"; key: string; item: Item; text: string; yes: boolean; tip: string }
  | { kind: "first"; key: string; item: Item; text: string; options: string[]; answer: string; tip: string };

/** True or false, about things on the list. */
const YES_NO: { item: ItemId; text: string; yes: boolean; tip: string }[] = [
  { item: "pet_bottle", text: "寶特瓶壓扁再回收，比較不佔空間", yes: true, tip: "壓扁以後，一車可以載更多。" },
  { item: "pet_bottle", text: "寶特瓶裡剩一點飲料，直接回收就好", yes: false, tip: "要先倒乾淨，不然會弄髒其他回收物。" },
  { item: "broken_bowl", text: "陶瓷碗可以和玻璃瓶一起回收", yes: false, tip: "陶瓷和玻璃不一樣，不能放在一起。" },
  { item: "tissue", text: "用過的衛生紙是紙做的，可以放紙類", yes: false, tip: "用過就髒了，要丟一般垃圾。" },
  { item: "carton_box", text: "紙箱上的膠帶，撕掉再回收比較好", yes: true, tip: "膠帶是塑膠，撕掉後紙箱比較好處理。" },
  { item: "greasy_box", text: "沾滿油的紙盒可以放紙類", yes: false, tip: "沾到油的紙不能回收，乾淨的部分可以撕下來。" },
  { item: "jam_jar", text: "玻璃罐的金屬蓋子要拆下來分開放", yes: true, tip: "蓋子是金屬，罐子是玻璃，分開才好回收。" },
  { item: "receipt", text: "感熱紙發票可以放紙類", yes: false, tip: "感熱紙有塗料，要丟一般垃圾。" },
  { item: "lunch_box", text: "塑膠便當盒沖乾淨就可以回收", yes: true, tip: "把油和飯粒沖掉，乾淨的才能回收。" },
  { item: "chopsticks", text: "自己帶環保筷，可以少用免洗筷", yes: true, tip: "少用一次，就少一份垃圾。" },
  { item: "mirror", text: "破鏡子可以和玻璃瓶一起放", yes: false, tip: "鏡子背面有塗層，要包好丟一般垃圾。" },
  { item: "newspaper", text: "報紙淋濕了也沒關係，一樣好回收", yes: false, tip: "紙類要保持乾燥，濕掉的紙不好回收。" },
  { item: "soda_can", text: "鋁罐回收以後，可以再做成新的鋁罐", yes: true, tip: "鋁可以一直重複使用，很值得回收。" },
];
/** What to do before it goes in the bin. The right answer comes first here; it is shuffled when asked. */
const FIRST: { item: ItemId; text: string; options: [string, string, string]; tip: string }[] = [
  { item: "pet_bottle", text: "喝完的寶特瓶，回收前先做什麼？", options: ["倒乾淨、壓扁", "裝滿水", "塞進衛生紙"], tip: "倒乾淨、壓扁，才不會佔空間。" },
  { item: "carton_box", text: "紙箱回收前先做什麼？", options: ["攤平、綁好", "泡水", "裝垃圾"], tip: "攤平綁好，搬運的人也比較輕鬆。" },
  { item: "lunch_box", text: "吃完的便當盒，回收前先做什麼？", options: ["把油沖乾淨", "包上報紙", "放著等它乾"], tip: "有油的盒子不能回收，要先沖乾淨。" },
  { item: "broken_bowl", text: "破掉的碗要丟以前，先做什麼？", options: ["用報紙包好", "直接丟進袋子", "再摔碎一點"], tip: "包好、寫上小心，收垃圾的人才不會割傷。" },
  { item: "honey_jar", text: "玻璃罐回收前先做什麼？", options: ["沖乾淨、拆蓋子", "打破它", "貼上貼紙"], tip: "沖乾淨、蓋子分開放，千萬不要打破。" },
  { item: "calendar", text: "舊月曆回收前先做什麼？", options: ["拆掉金屬圈", "剪成碎片", "擦上肥皂"], tip: "金屬圈拆下來放鐵鋁罐，紙放紙類。" },
  { item: "envelope", text: "有塑膠窗的信封，回收前先做什麼？", options: ["撕掉塑膠窗", "再黏起來", "弄濕"], tip: "塑膠窗撕掉，剩下的紙就能放紙類。" },
  { item: "newspaper", text: "一大疊舊報紙，回收前先做什麼？", options: ["疊好、綁起來", "揉成一團", "淋一點水"], tip: "疊好綁起來，才不會被風吹得到處飛。" },
];

/** Keeps what was asked lately, so a new round starts with something else. */
const RECENT_KEEP = 24;

function mix<T>(list: readonly T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A run of questions: every item once as 「丟哪一桶」 or 「找出來」, with about
 * one in four a true-or-false or 「先做什麼」. What was in `recent` goes to the
 * back, and the same item is never asked twice in a row.
 */
export function nextRound(recent: string[] = [], random: () => number = Math.random): Question[] {
  const lately = new Set(recent.slice(-RECENT_KEEP));
  const later = <T,>(list: T[], key: (x: T) => string) => [...list.filter((x) => !lately.has(key(x))), ...list.filter((x) => lately.has(key(x)))];
  const sorting: Question[] = later(mix(ITEMS, random), (x) => x.id).map((item) => {
    if (random() >= 0.26) return { kind: "bin", key: item.id, item };
    // Two others from other bins, not two of the same bin.
    const others = mix(ITEMS.filter((x) => x.bin !== item.bin), random);
    const second = others.find((x) => x.bin !== others[0].bin)!;
    return { kind: "find", key: item.id, item, bin: item.bin, options: mix([item, others[0], second], random) };
  });
  const extras: Question[] = later(
    mix<Question>(
      [
        ...YES_NO.map((q) => ({ kind: "yesno" as const, key: `y:${q.text}`, item: itemOf(q.item), text: q.text, yes: q.yes, tip: q.tip })),
        ...FIRST.map((q) => ({ kind: "first" as const, key: `f:${q.item}`, item: itemOf(q.item), text: q.text, options: mix(q.options, random), answer: q.options[0], tip: q.tip })),
      ],
      random
    ),
    (q) => q.key
  );
  const out: Question[] = [];
  while (sorting.length) {
    const wantExtra = out.length >= 2 && extras.length > 0 && random() < 0.28 && ["bin", "find"].includes(out[out.length - 1].kind);
    const from = wantExtra ? extras : sorting;
    const at = from.findIndex((q) => q.item.id !== out[out.length - 1]?.item.id);
    out.push(...from.splice(Math.max(0, at), 1));
  }
  return out;
}

/** Everyday things that are easy to tell, for 長輩模式. */
const EASY_ITEMS: ItemId[] = [
  "pet_bottle", "shampoo", "milk_jug", "dish_soap", "soda_can", "food_can", "milk_can", "soy_bottle", "jam_jar", "glass_bottle",
  "newspaper", "carton_box", "notebook", "magazine", "tissue", "used_mask", "diaper",
];

/** 長輩模式: only 「丟哪一桶」, with two bins to pick from. */
export function easyRound(recent: string[] = [], random: () => number = Math.random): Question[] {
  const lately = new Set(recent.slice(-8));
  const items = mix(EASY_ITEMS.map(itemOf), random);
  return [...items.filter((x) => !lately.has(x.id)), ...items.filter((x) => lately.has(x.id))].map((item) => {
    const other = mix(BINS.filter((b) => b.id !== item.bin), random)[0].id;
    return { kind: "bin", key: item.id, item, bins: BINS.map((b) => b.id).filter((id) => id === item.bin || id === other) };
  });
}

/** The right answer to a question, as answer() gets it: a bin, an item, or words. */
export const rightAnswer = (q: Question): string => (q.kind === "bin" ? q.item.bin : q.kind === "find" ? q.item.id : q.kind === "yesno" ? (q.yes ? "對" : "不對") : q.answer);
/** The same in words, for the note after a wrong answer. */
export const rightWords = (q: Question): string => (q.kind === "bin" ? binName(q.item.bin) : q.kind === "find" ? q.item.name : rightAnswer(q));
export const tipOf = (q: Question): string => (q.kind === "yesno" || q.kind === "first" ? q.tip : q.item.tip);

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
