// Rules for 物資打包: pack each box to match its slip before time runs out.
// The supplies are ones the foundation has really sent out (news reports of the
// 2025 新營 and 2026 熊本 relief and of 玉里): 福慧床, 福慧隔屏, 環保毛毯,
// 香積飯, 香積麵, 五穀粉, rice, water, washing things and a letter of blessing.

export type ReliefItemId =
  | "blanket"
  | "bed"
  | "screen"
  | "wash"
  | "letter"
  | "xiangji"
  | "noodle"
  | "grain"
  | "rice"
  | "water";

export interface ReliefItem {
  id: ReliefItemId;
  name: string;
}

/** Shelf order: things to live with on top, food and drink below. Slips use it too. */
export const RELIEF_ITEMS: ReliefItem[] = [
  { id: "blanket", name: "環保毛毯" },
  { id: "bed", name: "福慧床" },
  { id: "screen", name: "福慧隔屏" },
  { id: "wash", name: "盥洗用品" },
  { id: "letter", name: "祝福信" },
  { id: "xiangji", name: "香積飯" },
  { id: "noodle", name: "香積麵" },
  { id: "grain", name: "五穀粉" },
  { id: "rice", name: "白米" },
  { id: "water", name: "飲用水" },
];

export const itemName = (id: ReliefItemId) => RELIEF_ITEMS.find((i) => i.id === id)!.name;

export interface SlipLine {
  id: ReliefItemId;
  need: number;
  have: number;
}

export const ROUND_SECONDS = 60;
/** Points for each item that goes in, and the extra for closing a full box. */
export const ITEM_POINTS = 1;
export const BOX_BONUS = 5;
const MAX_COUNT = 3;

/**
 * How big the next slip is, by boxes already packed this round:
 * kinds of item, and how many extra pieces on top of one of each.
 * Box 1–2: 4 pieces, 3–5: 5, 6–8: 6, then 7.
 */
export function slipSize(boxesDone: number): { kinds: number; extra: number } {
  if (boxesDone < 2) return { kinds: 3, extra: 1 };
  if (boxesDone < 5) return { kinds: 4, extra: 1 };
  if (boxesDone < 8) return { kinds: 4, extra: 2 };
  return { kinds: 5, extra: 2 };
}

/**
 * What each box is for. Plain, everyday situations only; the items named in
 * `more` are always on the slip and come one extra each.
 */
export interface BoxRequest {
  tag: string;
  text: string;
  more: ReliefItemId[];
}

export const REQUESTS: BoxRequest[] = [
  { tag: "寒流來了，晚上很冷", text: "請多裝環保毛毯", more: ["blanket"] },
  { tag: "收容所要讓大家休息", text: "請多裝福慧床和隔屏", more: ["bed", "screen"] },
  { tag: "收容所準備過夜", text: "請多裝福慧床和毛毯", more: ["blanket", "bed"] },
  { tag: "停水了，沒有水喝", text: "請多裝飲用水", more: ["water"] },
  { tag: "天氣很熱，容易口渴", text: "請多裝飲用水", more: ["water"] },
  { tag: "家裡沒辦法煮飯", text: "請多裝香積飯", more: ["xiangji"] },
  { tag: "災區只有熱水，不能煮飯", text: "請多裝香積飯和香積麵", more: ["xiangji", "noodle"] },
  { tag: "要準備大家的早餐", text: "請多裝五穀粉", more: ["grain"] },
  { tag: "大家需要梳洗", text: "請多裝盥洗用品", more: ["wash"] },
  { tag: "志工要去家裡關心", text: "請多裝祝福信", more: ["letter"] },
  { tag: "冬天要送到家裡", text: "請多裝白米和毛毯", more: ["blanket", "rice"] },
];

/** A request that isn't the same as the last one. Event handlers only. */
export function pickRequest(last: BoxRequest | null, easy = false, random: () => number = Math.random): BoxRequest {
  const pool = REQUESTS.filter((r) => r !== last && (!easy || r.more.length === 1));
  return pool[Math.floor(random() * pool.length)];
}

export const slipPieces = (slip: SlipLine[]) => slip.reduce((n, l) => n + l.need, 0);

/** A rush box: a short clock of its own, and a bonus if it's packed in time. */
export const URGENT_BONUS = 5;
export const urgentMs = (slip: SlipLine[]) => 3000 + slipPieces(slip) * 1500;

/** A fresh slip. Call from event handlers only (it uses randomness). */
export function makeSlip(
  boxesDone: number,
  request: BoxRequest | null = null,
  random: () => number = Math.random
): SlipLine[] {
  const size = slipSize(boxesDone);
  const more = request?.more ?? [];
  const kinds = Math.max(size.kinds, more.length);
  const extra = Math.max(size.extra, more.length);
  const pool = RELIEF_ITEMS.map((i) => i.id).filter((id) => !more.includes(id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = [...more, ...pool.slice(0, kinds - more.length)];
  const lines = picked.map((id) => ({ id, need: more.includes(id) ? 2 : 1, have: 0 }));
  for (let n = more.length; n < extra; n++) {
    const open = lines.filter((l) => l.need < MAX_COUNT);
    open[Math.floor(random() * open.length)].need++;
  }
  const order = (id: ReliefItemId) => RELIEF_ITEMS.findIndex((i) => i.id === id);
  return lines.sort((a, b) => order(a.id) - order(b.id));
}

/** 長輩模式: two of what the box is for and one other thing, every time. */
export function easySlip(request: BoxRequest, random: () => number = Math.random): SlipLine[] {
  const main = request.more[0];
  const rest = RELIEF_ITEMS.filter((i) => i.id !== main);
  const other = rest[Math.floor(random() * rest.length)].id;
  return RELIEF_ITEMS.filter((i) => i.id === main || i.id === other).map((i) => ({ id: i.id, need: i.id === main ? 2 : 1, have: 0 }));
}

export const slipDone = (slip: SlipLine[]) => slip.every((l) => l.have >= l.need);

export type PackResult =
  | { kind: "in"; slip: SlipLine[]; full: boolean }
  | { kind: "not-listed" }
  | { kind: "enough" };

/** Tries to put one of `id` in the box. */
export function pack(slip: SlipLine[], id: ReliefItemId): PackResult {
  const line = slip.find((l) => l.id === id);
  if (!line) return { kind: "not-listed" };
  if (line.have >= line.need) return { kind: "enough" };
  const next = slip.map((l) => (l.id === id ? { ...l, have: l.have + 1 } : l));
  return { kind: "in", slip: next, full: slipDone(next) };
}

/** The shelf in a new order, used when a delivery arrives. Event handlers only. */
export function shuffledShelf(current: ReliefItemId[], random: () => number = Math.random): ReliefItemId[] {
  const next = [...current];
  for (let tries = 0; tries < 5; tries++) {
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    if (next.some((id, i) => id !== current[i])) break;
  }
  return next;
}
