// 幫忙小任務: small errands the strolling villagers ask for on 慈濟島.
// One errand at a time; progress is kept in this browser's localStorage.
import type { AccessoryId } from "../components/Avatar";
import { today } from "./daily";
import { QUEST_AGAIN_POINTS, QUEST_POINTS, earnPoints } from "./points";
import { readPref, writePref } from "./prefs";

export type QuestId = "glasses" | "lunch" | "kite" | "litter" | "cane" | "meal" | "visit" | "book" | "water" | "note";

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
  /** Something to wear, the first time. Some errands give 福氣點 only. */
  reward?: AccessoryId;
}

// Villager indexes, in VILLAGERS order.
export const ECO = 0;
export const KITCHEN = 1;
export const KID = 2;
export const GRANDMA = 3;
export const YOUTH = 4;
export const CARER = 5;
export const GRANDPA = 6;
export const BOOK = 7;

export const QUESTS: Quest[] = [
  {
    id: "glasses",
    giver: GRANDMA,
    thanker: GRANDMA,
    title: "幫阿嬤找眼鏡",
    ask: "我的眼鏡不知道掉到哪裡了。剛剛在據點下面、河邊的草地坐了一下，可以幫我找找嗎？",
    thanks: "就是這副！戴上終於看得清楚了，謝謝你。",
    waiting: "眼鏡應該在長照據點下面、河邊的草地上。",
    reward: "glasses",
  },
  {
    id: "lunch",
    giver: KITCHEN,
    thanker: ECO,
    title: "幫香積志工送便當",
    ask: "這個便當要給環保志工，我這裡走不開，可以幫我送過去嗎？人就在環保站門口那條路上。",
    thanks: "便當來了！剛好肚子餓，謝謝你跑一趟。",
    waiting: "便當拿給環保志工就好，在環保站門口走來走去的那位。",
    reward: "scarf",
  },
  {
    id: "kite",
    giver: KID,
    thanker: KID,
    title: "幫小朋友拿風箏",
    ask: "我的風箏卡在樹上了，我搆不到……就在過橋以後、環保站上面的那棵樹。可以幫我嗎？",
    thanks: "拿下來了！謝謝你，我要再去放一次。",
    waiting: "風箏在橋的南邊、環保站上面的那棵樹上，搖一搖看看。",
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
    ask: "我早上去靜思精舍那邊散步，在山腳的草地坐了一下，拐杖忘在那裡了。可以幫我拿回來嗎？",
    thanks: "找到了！有拐杖走路就穩多了，謝謝你。",
    waiting: "拐杖應該在上山那條路左邊的草地上。",
    reward: "beret",
  },
  {
    id: "meal",
    giver: CARER,
    thanker: GRANDPA,
    title: "幫長照志工送餐",
    ask: "阿公的午餐準備好了，可以幫我送過去嗎？他在長照據點門口。",
    thanks: "還熱熱的，好香。謝謝你專程送來。",
    waiting: "午餐拿給阿公就好，他在長照據點門口。",
    reward: "cathat",
  },
  {
    id: "visit",
    giver: YOUTH,
    thanker: YOUTH,
    title: "陪長輩聊聊天",
    ask: "我這裡走不開，可以幫我去看看阿嬤和阿公，陪他們聊兩句嗎？他們都在長照據點門口。",
    thanks: "他們都好就放心了。有人陪著說說話，長輩很開心，謝謝你。",
    waiting: "阿嬤和阿公都在長照據點門口，兩位都聊聊喔。",
    reward: "sunhat",
  },
  {
    id: "book",
    giver: BOOK,
    thanker: CARER,
    title: "幫書軒送書",
    ask: "這本大字版的書，長照據點的長輩很喜歡。可以幫我拿給長照志工嗎？",
    thanks: "太好了，下午就念給大家聽。謝謝你送過來。",
    waiting: "書拿給長照志工就好，在長照據點旁邊的大路上。",
  },
  {
    id: "water",
    giver: KITCHEN,
    thanker: KITCHEN,
    title: "幫菜園澆水",
    ask: "廚房下面那塊菜園今天還沒澆水，三排都要澆到，可以幫我嗎？",
    thanks: "菜葉看起來有精神多了，等長大就可以煮湯。謝謝你！",
    waiting: "菜園就在廚房下面，三排都澆一澆。",
  },
  {
    id: "note",
    giver: KID,
    thanker: BOOK,
    title: "幫小朋友送謝卡",
    ask: "我寫了一張謝謝卡，要給書軒志工，上次有說故事給我聽。可以幫我拿去嗎？",
    thanks: "哇，還畫了圖。我要把它貼在書架旁邊。謝謝你！",
    waiting: "書軒志工在靜思書軒門口，謝卡要拿好喔。",
  },
];

export const questById = (id: QuestId) => QUESTS.find((q) => q.id === id)!;

/** Things lying on the map. All on land, away from the river and buildings. */
export const GLASSES_AT: Spot = { x: 152, y: 566 };
/** The round tree south-west of the bridge (TREES[KITE_TREE_INDEX] in islandArt). */
export const KITE_TREE: Spot = { x: 212, y: 664 };
export const KITE_IN_TREE: Spot = { x: 208, y: 640 };
export const KITE_DOWN: Spot = { x: 229, y: 690 };
export const LITTER_AT: Spot[] = [
  { x: 208, y: 424 },
  { x: 284, y: 672 },
  { x: 214, y: 762 },
];
export const LITTER_GOAL = LITTER_AT.length;
/** The three rows of the vegetable patch by 香積廚房. */
export const WATER_AT: Spot[] = [
  { x: 270, y: 748 },
  { x: 286, y: 761 },
  { x: 270, y: 774 },
];
/** 阿公's cane, on the grass west of the path up. */
export const CANE_AT: Spot = { x: 196, y: 262 };

/** One exchange in a visit: what they say, and what you can answer (each with their reply). */
export interface VisitTurn {
  says: string;
  replies: { text: string; back: string }[];
}
/** A chat with each older person: a few taps, no wrong answers. */
export const VISITS: Record<number, { got: string; turns: VisitTurn[]; bye: string }> = {
  [GRANDMA]: {
    got: "visit-grandma",
    turns: [
      {
        says: "你專程來看我呀？來，坐這邊。",
        replies: [
          { text: "阿嬤，最近好嗎？", back: "好，好。早上才去散步，看到好多花。" },
          { text: "我陪您坐一下", back: "有人陪真好，風吹起來都比較舒服。" },
        ],
      },
      {
        says: "我年輕的時候，也常常去幫忙煮飯喔。",
        replies: [
          { text: "您最會煮什麼？", back: "菜頭湯！大家都說好喝，每次都煮一大鍋。" },
          { text: "好厲害，想聽您說", back: "那時候天還沒亮就起來洗菜，大家邊洗邊唱歌。" },
        ],
      },
    ],
    bye: "跟你聊天真開心，有空再來喔。",
  },
  [GRANDPA]: {
    got: "visit-grandpa",
    turns: [
      {
        says: "喔，有人來啦。我正在看人家走來走去。",
        replies: [
          { text: "阿公，要不要一起走走？", back: "好啊，等一下慢慢走，走到樹下就好。" },
          { text: "今天天氣很好呢", back: "對啊，太陽暖暖的，骨頭都鬆開了。" },
        ],
      },
      {
        says: "我以前做木工，這張椅子就是我修的。",
        replies: [
          { text: "坐起來好穩！", back: "哈哈，那當然，再坐十年都沒問題。" },
          { text: "可以教我嗎？", back: "可以啊，先學會量尺寸，慢慢來不要急。" },
        ],
      },
    ],
    bye: "有人聽我說話，今天很高興。謝謝你。",
  },
};
export const visitsLeft = (q: ActiveQuest) =>
  Object.entries(VISITS)
    .filter(([, v]) => !q.got.includes(v.got))
    .map(([i]) => Number(i));
/** Rough places of LITTER_AT, in the same order, for the hint. */
const LITTER_HINTS = ["靜思堂前面", "橋的南邊", "環保站下面"];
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
/** Errands finished today: { day, ids }. Each one can be done again on another day. */
const TODAY_KEY = "island:quest:today";
export const QUEST_KEYS = [ACTIVE_KEY, DONE_KEY, TODAY_KEY];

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

export function readDoneToday(): QuestId[] {
  try {
    const v = JSON.parse(readPref(TODAY_KEY) ?? "");
    return v?.day === today() && Array.isArray(v.ids) ? v.ids.filter(isQuest) : [];
  } catch {
    return [];
  }
}

/**
 * The errand villager i would ask for now: a new one first, then one done on
 * an earlier day.
 */
export function errandOf(i: number, done: QuestId[], doneToday: QuestId[]): Quest | undefined {
  const mine = QUESTS.filter((q) => q.giver === i);
  return mine.find((q) => !done.includes(q.id)) ?? mine.find((q) => !doneToday.includes(q.id));
}

/** How many islanders ask for help at one time; more would crowd the island. */
const ASK_AT_ONCE = 3;
/** Who has something to ask right now: new errands first, in order, then ones to do again. */
export function whoAsks(done: QuestId[], doneToday: QuestId[]): number[] {
  const open = QUESTS.filter((q) => !doneToday.includes(q.id));
  const list = [...open.filter((q) => !done.includes(q.id)), ...open.filter((q) => done.includes(q.id))];
  return [...new Set(list.map((q) => q.giver))].slice(0, ASK_AT_ONCE);
}

/** Records an errand as done and clears the active one; returns the done lists and the 福氣點 it gave. */
export function finishQuest(id: QuestId): { done: QuestId[]; doneToday: QuestId[]; points: number } {
  const before = readDone();
  const again = before.includes(id);
  const done = again ? before : [...before, id];
  const doneToday = [...new Set([...readDoneToday(), id])];
  writePref(DONE_KEY, JSON.stringify(done));
  writePref(TODAY_KEY, JSON.stringify({ day: today(), ids: doneToday }));
  const points = earnPoints(again ? QUEST_AGAIN_POINTS : QUEST_POINTS);
  saveActive(null);
  return { done, doneToday, points };
}

export const waterCount = (q: ActiveQuest) => q.got.filter((g) => g.startsWith("water")).length;
export const litterCount = (q: ActiveQuest) => q.got.filter((g) => g.startsWith("litter")).length;

/** True when the errand only needs handing over (or, for litter, the 環保站 visit). */
export function readyToHand(q: ActiveQuest): boolean {
  if (q.id === "glasses") return q.got.includes("glasses");
  if (q.id === "lunch") return q.got.includes("lunch");
  if (q.id === "kite") return q.got.includes("kite");
  if (q.id === "cane") return q.got.includes("cane");
  if (q.id === "meal") return q.got.includes("meal");
  if (q.id === "visit") return visitsLeft(q).length === 0;
  if (q.id === "water") return waterCount(q) >= WATER_AT.length;
  if (q.id === "book" || q.id === "note") return true;
  return litterCount(q) >= LITTER_GOAL;
}

/** Where to go next, for 「帶我去」: a spot to pick something up, a villager, the kite tree or the 環保站. */
export type NextStep = { pick: string; at: Spot } | { meet: number } | "kite-tree" | "station";
export function nextStep(q: ActiveQuest, from?: Spot): NextStep {
  /** Of several to pick up, the closest one still there. */
  const closest = (list: Spot[], name: string) => {
    const left = list.map((at, i) => ({ at, i })).filter(({ i }) => !q.got.includes(`${name}${i}`));
    const far = (a: Spot) => (from ? Math.hypot(a.x - from.x, a.y - from.y) : 0);
    const { at, i } = left.reduce((a, b) => (far(b.at) < far(a.at) ? b : a), left[0] ?? { at: list[0], i: 0 });
    return { pick: `${name}${i}`, at };
  };
  if (q.id === "visit") return { meet: visitsLeft(q)[0] ?? questById(q.id).giver };
  if (readyToHand(q)) return q.id === "litter" ? "station" : { meet: questById(q.id).thanker };
  switch (q.id) {
    case "glasses":
      return { pick: "glasses", at: GLASSES_AT };
    case "cane":
      return { pick: "cane", at: CANE_AT };
    case "kite":
      return q.got.includes("kite-down") ? { pick: "kite", at: KITE_DOWN } : "kite-tree";
    case "water":
      return closest(WATER_AT, "water");
    default:
      return closest(LITTER_AT, "litter");
  }
}

export interface QuestStep {
  text: string;
  done: boolean;
}
/** The whole errand as a short list, in order; the first one not done is what to do now. */
export function questSteps(q: ActiveQuest): QuestStep[] {
  const got = (x: string) => q.got.includes(x);
  switch (q.id) {
    case "glasses":
      return [{ text: "到長照據點下面的草地找眼鏡", done: got("glasses") }, { text: "拿給阿嬤", done: false }];
    case "lunch":
      return [{ text: "跟香積志工拿便當", done: true }, { text: "送給環保志工，人在環保站門口", done: false }];
    case "kite":
      return [
        { text: `走到樹旁邊，搖 ${KITE_SHAKES} 下`, done: got("kite-down") },
        { text: "撿起掉下來的風箏", done: got("kite") },
        { text: "還給小朋友", done: false },
      ];
    case "cane":
      return [{ text: "到上山路左邊的草地找拐杖", done: got("cane") }, { text: "拿給阿公", done: false }];
    case "meal":
      return [{ text: "跟長照志工拿午餐", done: true }, { text: "送給阿公，人在長照據點門口", done: false }];
    case "visit":
      return [
        { text: "陪阿嬤聊聊", done: got("visit-grandma") },
        { text: "陪阿公聊聊", done: got("visit-grandpa") },
        { text: "回去跟青年志工說一聲", done: false },
      ];
    case "book":
      return [{ text: "跟書軒志工拿書", done: true }, { text: "送給長照志工，人在長照據點旁邊", done: false }];
    case "note":
      return [{ text: "跟小朋友拿謝卡", done: true }, { text: "送給書軒志工，人在靜思書軒門口", done: false }];
    case "water": {
      const n = waterCount(q);
      return [{ text: `幫廚房下面的菜園澆水 ${n}/${WATER_AT.length}`, done: n >= WATER_AT.length }, { text: "回去跟香積志工說一聲", done: false }];
    }
    case "litter": {
      const n = litterCount(q);
      return [{ text: `撿地上的垃圾 ${n}/${LITTER_GOAL}`, done: n >= LITTER_GOAL }, { text: "拿到環保站", done: false }];
    }
  }
}

/** The pill text: what to do next. */
export function questStep(q: ActiveQuest): string {
  switch (q.id) {
    case "glasses":
      return q.got.includes("glasses") ? "把眼鏡拿給阿嬤" : "找阿嬤的眼鏡（長照據點下面的草地）";
    case "lunch":
      return "把便當送給環保志工";
    case "kite":
      if (q.got.includes("kite")) return "把風箏還給小朋友";
      return q.got.includes("kite-down") ? "撿起掉下來的風箏" : "搖一搖卡住風箏的樹";
    case "cane":
      return q.got.includes("cane") ? "把拐杖拿給阿公" : "找阿公的拐杖（上山路左邊的草地）";
    case "meal":
      return "把午餐送給阿公（長照據點門口）";
    case "visit":
      return `到長照據點，陪${visitsLeft(q).map((i) => (i === GRANDMA ? "阿嬤" : "阿公")).join("和")}聊聊`;
    case "book":
      return "把書送給長照志工";
    case "note":
      return "把謝卡送給書軒志工";
    case "water": {
      const n = waterCount(q);
      return n >= WATER_AT.length ? "回去跟香積志工說一聲" : `幫菜園澆水 ${n}/${WATER_AT.length}（香積廚房下面）`;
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
