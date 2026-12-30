// Rules for 物資打包: pack each box to match its slip before time runs out.
// The supplies are ordinary relief goods, not any particular product.

export type ReliefItemId =
  | "blanket"
  | "rice"
  | "water"
  | "food"
  | "mat"
  | "med"
  | "light"
  | "coat"
  | "mask"
  | "flask";

export interface ReliefItem {
  id: ReliefItemId;
  name: string;
}

/** Shelf order. Slips list their lines in this order too, so they're easy to scan. */
export const RELIEF_ITEMS: ReliefItem[] = [
  { id: "blanket", name: "毛毯" },
  { id: "rice", name: "白米" },
  { id: "water", name: "礦泉水" },
  { id: "food", name: "乾糧" },
  { id: "mat", name: "睡墊" },
  { id: "med", name: "醫藥包" },
  { id: "light", name: "手電筒" },
  { id: "coat", name: "雨衣" },
  { id: "mask", name: "口罩" },
  { id: "flask", name: "保溫杯" },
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
  { tag: "寒流", text: "多帶毛毯", more: ["blanket"] },
  { tag: "寒流", text: "毛毯、保溫杯", more: ["blanket", "flask"] },
  { tag: "大雨", text: "雨衣和手電筒", more: ["coat", "light"] },
  { tag: "停電", text: "手電筒要夠", more: ["light"] },
  { tag: "停水", text: "多帶礦泉水", more: ["water"] },
  { tag: "大熱天", text: "水多帶一些", more: ["water"] },
  { tag: "臨時安置", text: "睡墊和毛毯", more: ["mat", "blanket"] },
  { tag: "流感季", text: "口罩和醫藥包", more: ["mask", "med"] },
  { tag: "路程遠", text: "乾糧多一點", more: ["food"] },
  { tag: "大家一起煮", text: "白米要夠", more: ["rice"] },
  { tag: "一般補給", text: "照清單裝", more: [] },
];

/** A request that isn't the same as the last one. Event handlers only. */
export function pickRequest(last: BoxRequest | null, random: () => number = Math.random): BoxRequest {
  const pool = REQUESTS.filter((r) => r !== last);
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
