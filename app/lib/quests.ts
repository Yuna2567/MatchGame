// 幫忙小任務: small errands the strolling villagers ask for on 慈濟島.
// One errand at a time; progress is kept in this browser's localStorage.
import type { AccessoryId } from "../components/Avatar";
import { QUEST_POINTS, earnPoints } from "./points";
import { readPref, writePref } from "./prefs";

export type QuestId = "glasses" | "lunch" | "kite" | "litter" | "cane" | "meal" | "visit";

type Spot = { x: number; y: number };

export interface Quest {
  id: QuestId;
  /** Index into VILLAGERS of who asks. */
  giver: number;
  /** Who says thank you at the end (a villager index). */
  thanker: number;
  /** One line for the 集章冊 list. */
  title: string;
  /** What they say when asking. */
  ask: string;
  thanks: string;
  /** What they say if tapped again before it's done. */
  waiting: string;
  reward: AccessoryId;
}

// Villager indexes, in VILLAGERS order.
export const ECO = 0;
export const KITCHEN = 1;
export const KID = 2;
export const GRANDMA = 3;
export const YOUTH = 4;
export const CARER = 5;
export const GRANDPA = 6;

export const QUESTS: Quest[] = [
  {
    id: "glasses",
    giver: GRANDMA,
    thanker: GRANDMA,
    title: "幫阿嬤找眼鏡",
    ask: "我的眼鏡不知道掉到哪裡了。剛剛在河邊西邊那裡坐了一下，可以幫我找找嗎？",
    thanks: "就是這副！戴上終於看得清楚了，謝謝你。",
    waiting: "眼鏡應該在河的南邊、靠西邊那一帶。",
    reward: "glasses",
  },
  {
    id: "lunch",
    giver: KITCHEN,
    thanker: ECO,
    title: "幫香積志工送便當",
    ask: "這個便當要給環保志工，我這裡走不開，可以幫我送過去嗎？人應該在河的北邊。",
    thanks: "便當來了！剛好肚子餓，謝謝你跑一趟。",
    waiting: "便當拿給環保志工就好，在河的北邊走來走去的那位。",
    reward: "scarf",
  },
  {
    id: "kite",
    giver: KID,
    thanker: KID,
    title: "幫小朋友拿風箏",
    ask: "我的風箏卡在樹上了，我搆不到……就在河南邊、靠東邊海的那棵樹。可以幫我嗎？",
    thanks: "拿下來了！謝謝你，我要再去放一次。",
    waiting: "風箏在河南邊、最靠東邊的那棵樹上，搖一搖看看。",
    reward: "hairclip",
  },
  {
    id: "litter",
    giver: ECO,
    thanker: ECO,
    title: "幫環保志工撿垃圾",
    ask: "風把幾個垃圾吹散了，可以幫我撿 3 個，拿到環保站嗎？",
    thanks: "辛苦了！這些分好類就可以回收了，謝謝你。",
    waiting: "撿到 3 個，拿到環保站就好。",
    reward: "earmuffs",
  },
  // 長照: small things for the older people on the island.
  {
    id: "cane",
    giver: GRANDPA,
    thanker: GRANDPA,
    title: "幫阿公找拐杖",
    ask: "我剛剛在環保站往山上走一點的草地坐了一下，拐杖忘在那裡了。可以幫我拿回來嗎？",
    thanks: "找到了！有拐杖走路就穩多了，謝謝你。",
    waiting: "拐杖應該在環保站往山上走一點的草地上。",
    reward: "beret",
  },
  {
    id: "meal",
    giver: CARER,
    thanker: GRANDPA,
    title: "幫長照志工送餐",
    ask: "阿公自己一個人住，今天的午餐可以幫我送過去嗎？他在河的北邊，竹林小屋附近。",
    thanks: "還熱熱的，好香。謝謝你專程送來。",
    waiting: "午餐拿給阿公就好，他在竹林小屋附近。",
    reward: "cathat",
  },
  {
    id: "visit",
    giver: YOUTH,
    thanker: YOUTH,
    title: "陪長輩聊聊天",
    ask: "我這裡走不開，可以幫我去看看阿嬤和阿公，陪他們聊兩句嗎？聊完再回來跟我說。",
    thanks: "他們都好就放心了。有人陪著說說話，長輩很開心，謝謝你。",
    waiting: "阿嬤在橋邊，阿公在竹林小屋附近，兩位都去看看喔。",
    reward: "sunhat",
  },
];

export const questById = (id: QuestId) => QUESTS.find((q) => q.id === id)!;

/** Things lying on the map. All on land, away from the river and buildings. */
export const GLASSES_AT: Spot = { x: 70, y: 650 };
/** The round tree near the east shore, between 香積廚房 and 物資倉庫 (TREES[KITE_TREE_INDEX] in islandArt). */
export const KITE_TREE: Spot = { x: 445, y: 800 };
export const KITE_IN_TREE: Spot = { x: 449, y: 774 };
export const KITE_DOWN: Spot = { x: 430, y: 818 };
export const LITTER_AT: Spot[] = [
  { x: 184, y: 500 },
  { x: 300, y: 628 },
  { x: 200, y: 812 },
];
export const LITTER_GOAL = LITTER_AT.length;
/** 阿公's cane, on the grass west of the path up. */
export const CANE_AT: Spot = { x: 165, y: 312 };
/** What each older person says when visited, and what that visit is saved as. */
export const VISITS: Record<number, { got: string; text: string }> = {
  [GRANDMA]: { got: "visit-grandma", text: "你專程來看我呀？坐一下，我們聊聊天。" },
  [GRANDPA]: { got: "visit-grandpa", text: "有人來陪我說話，今天真開心。" },
};
const visitsLeft = (q: ActiveQuest) => Object.values(VISITS).filter((v) => !q.got.includes(v.got));
/** Rough places of LITTER_AT, in the same order, for the hint. */
const LITTER_HINTS = ["環保站南邊", "香積廚房北邊", "靜思堂北邊"];
/** Taps on the tree before the kite drops. */
export const KITE_SHAKES = 3;

/**
 * What has happened in the active errand: items picked up ("glasses", "kite",
 * "litter0"…), "lunch" while carrying the lunchbox, "kite-down" once shaken loose.
 */
export interface ActiveQuest {
  id: QuestId;
  got: string[];
}

const ACTIVE_KEY = "island:quest:active";
const DONE_KEY = "island:quest:done";
export const QUEST_KEYS = [ACTIVE_KEY, DONE_KEY];

const isQuest = (x: unknown): x is QuestId => QUESTS.some((q) => q.id === x);

export function parseActive(text: string | null): ActiveQuest | null {
  try {
    const v = JSON.parse(text ?? "");
    if (v && isQuest(v.id) && Array.isArray(v.got)) return { id: v.id, got: v.got.filter((g: unknown) => typeof g === "string") };
  } catch {}
  return null;
}

export const readActiveText = () => readPref(ACTIVE_KEY) ?? "";

export function readDone(): QuestId[] {
  try {
    const v = JSON.parse(readPref(DONE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter(isQuest) : [];
  } catch {
    return [];
  }
}

export function saveActive(q: ActiveQuest | null) {
  writePref(ACTIVE_KEY, q ? JSON.stringify(q) : "");
}

/** Records an errand as done (QUEST_POINTS 福氣點 the first time) and clears the active one; returns the done list. */
export function finishQuest(id: QuestId): QuestId[] {
  const done = readDone();
  const next = done.includes(id) ? done : [...done, id];
  writePref(DONE_KEY, JSON.stringify(next));
  if (!done.includes(id)) earnPoints(QUEST_POINTS);
  saveActive(null);
  return next;
}

export const litterCount = (q: ActiveQuest) => q.got.filter((g) => g.startsWith("litter")).length;

/** True when the errand only needs handing over (or, for litter, the 環保站 visit). */
export function readyToHand(q: ActiveQuest): boolean {
  if (q.id === "glasses") return q.got.includes("glasses");
  if (q.id === "lunch") return q.got.includes("lunch");
  if (q.id === "kite") return q.got.includes("kite");
  if (q.id === "cane") return q.got.includes("cane");
  if (q.id === "meal") return q.got.includes("meal");
  if (q.id === "visit") return visitsLeft(q).length === 0;
  return litterCount(q) >= LITTER_GOAL;
}

/** The pill text: what to do next. */
export function questStep(q: ActiveQuest): string {
  switch (q.id) {
    case "glasses":
      return q.got.includes("glasses") ? "把眼鏡拿給阿嬤" : "找阿嬤的眼鏡（河南邊西側）";
    case "lunch":
      return "把便當送給環保志工";
    case "kite":
      if (q.got.includes("kite")) return "把風箏還給小朋友";
      return q.got.includes("kite-down") ? "撿起掉下來的風箏" : "搖一搖卡住風箏的樹";
    case "cane":
      return q.got.includes("cane") ? "把拐杖拿給阿公" : "找阿公的拐杖（環保站往山上一點的草地）";
    case "meal":
      return "把午餐送給阿公（竹林小屋附近）";
    case "visit": {
      const left = visitsLeft(q);
      if (left.length === 0) return "回去跟青年志工說一聲";
      return `去看看${left.map((v) => (v.got === "visit-grandma" ? "橋邊的阿嬤" : "竹林小屋附近的阿公")).join("、")}`;
    }
    case "litter": {
      const n = litterCount(q);
      if (n >= LITTER_GOAL) return "把垃圾拿到環保站";
      // Say roughly where the ones still on the ground are.
      const where = LITTER_HINTS.filter((_, i) => !q.got.includes(`litter${i}`)).join("、");
      return `撿垃圾 ${n}/${LITTER_GOAL}（${where}）`;
    }
  }
}
