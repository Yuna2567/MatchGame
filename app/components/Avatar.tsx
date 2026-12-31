import type { ReactNode } from "react";
// The player's character on 慈濟島, drawn with its feet at (0, 0)
// and about 64 units tall. Everything it can wear is listed here.

export interface Look {
  outfit: OutfitId;
  hair: HairId;
  hairColor: string;
  skin: string;
  /** Everything worn or held, at most one per slot (two in the hands). */
  accessories: AccessoryId[];
}

export type OutfitId =
  | "festive"
  | "volunteer"
  | "vest"
  | "sailor"
  | "tee"
  | "sport"
  | "tang"
  | "apron"
  | "sweater"
  | "overalls"
  | "raincoat"
  | "puffer"
  | "grey"
  | "eightfold"
  | "qipao"
  | "suit"
  | "youth"
  | "lion"
  | "padded"
  | "hoodie"
  | "plaid"
  | "denim"
  | "bear"
  | "chef"
  | "coat";
export type HairId =
  | "short"
  | "buzz"
  | "sidepart"
  | "spiky"
  | "mushroom"
  | "long"
  | "ponytail"
  | "bun"
  | "twintails"
  | "braids"
  | "plaits"
  | "curly"
  | "bob";
export type AccessoryId =
  | "none"
  | "strawhat"
  | "beanie"
  | "flower"
  | "lantern"
  | "ecobag"
  | "bamboo"
  | "backpack"
  | "balloon"
  | "medal"
  | "glasses"
  | "earmuffs"
  | "hairclip"
  | "scarf"
  | "fu"
  | "lionhat"
  | "chefhat"
  | "redpacket"
  | "drum"
  | "beret"
  | "cap"
  | "bucket"
  | "sunhat"
  | "cathat"
  | "sheephat";

interface Outfit {
  id: OutfitId;
  name: string;
  top: string;
  sleeve: string;
  pants: string;
  vest?: string;
  trim?: string;
  /** 福氣點 to buy it in the closet; free when unset. Never set on Tzu Chi uniforms. */
  price?: number;
}

export const OUTFITS: Outfit[] = [
  { id: "festive", name: "新年紅衣", top: "#d4686a", sleeve: "#d4686a", pants: "#2f4b6e", trim: "#fbe3b4" },
  { id: "volunteer", name: "藍天白雲", top: "#3b5679", sleeve: "#3b5679", pants: "#f9f9f9" },
  // Tzu Chi uniforms, after tzuchi.org.tw「慈濟制服」: 灰天白雲 is a grey top
  // with a white collar and white trousers. From tzuchiculture.org「以衣載道」:
  // 八正道 is a long navy dress with a stand collar, eight buttons down one side
  // and a six-panel skirt; 旗袍 is ankle-length navy with red piping and red knots,
  // and a gold ship pin. Men wear a navy suit over a light blue shirt.
  { id: "grey", name: "灰天白雲", top: "#8d969e", sleeve: "#8d969e", pants: "#f9f9f9" },
  { id: "eightfold", name: "八正道", top: "#2f4468", sleeve: "#2f4468", pants: "#2f4468" },
  { id: "qipao", name: "旗袍", top: "#2c3d61", sleeve: "#2c3d61", pants: "#2c3d61", trim: "#b8433f" },
  // The periwinkle polo the young volunteers wear in tzuchi.org.tw「認識慈濟-青年篇」.
  { id: "youth", name: "青年志工", top: "#8286de", sleeve: "#8286de", pants: "#f9f9f9" },
  { id: "suit", name: "西裝", top: "#2b3f58", sleeve: "#2b3f58", pants: "#2b3f58" },
  // At the recycling stations: a grey shirt, dark trousers and a navy apron
  // (photos in 人醫心傳 266). In the kitchen: 藍天白雲 under a grey apron with a
  // white head wrap. Children: the navy sailor suit of 大愛幼兒園.
  { id: "vest", name: "環保志工", top: "#9aa2a9", sleeve: "#9aa2a9", pants: "#38485c", vest: "#34506f" },
  { id: "sailor", name: "幼兒園制服", top: "#2f4468", sleeve: "#2f4468", pants: "#2f4468" },
  { id: "tee", name: "休閒 T 恤", top: "#f5d48a", sleeve: "#f5d48a", pants: "#3f6ba3" },
  { id: "sport", name: "運動服", top: "#86b9dc", sleeve: "#86b9dc", pants: "#86b9dc", trim: "#ffffff" },
  { id: "tang", name: "福氣唐裝", top: "#bd5658", sleeve: "#bd5658", pants: "#303c44", trim: "#f5d48a" },
  { id: "apron", name: "香積圍裙", top: "#3b5679", sleeve: "#3b5679", pants: "#f9f9f9", vest: "#7d8894" },
  { id: "sweater", name: "暖暖毛衣", top: "#e9b48c", sleeve: "#e9b48c", pants: "#5d7083", trim: "#fffff3" },
  { id: "overalls", name: "背帶褲", top: "#fbe3b4", sleeve: "#fbe3b4", pants: "#5f8bb8", vest: "#5f8bb8" },
  { id: "raincoat", name: "小雨衣", top: "#f2cf6b", sleeve: "#f2cf6b", pants: "#3f6ba3" },
  { id: "puffer", name: "羽絨外套", top: "#9cc3d3", sleeve: "#9cc3d3", pants: "#4a5a68" },
  // Bought with 福氣點 in the closet.
  { id: "plaid", name: "格子襯衫", top: "#e4a08f", sleeve: "#e4a08f", pants: "#4a5a68", price: 50 },
  { id: "hoodie", name: "連帽衫", top: "#8fbca8", sleeve: "#8fbca8", pants: "#5d7083", price: 60 },
  { id: "chef", name: "廚師服", top: "#ffffff", sleeve: "#ffffff", pants: "#5d7083", price: 60 },
  { id: "denim", name: "牛仔外套", top: "#6f97c2", sleeve: "#6f97c2", pants: "#3f5060", price: 70 },
  { id: "padded", name: "紅棉襖", top: "#cf6366", sleeve: "#cf6366", pants: "#303c44", trim: "#f6c9c4", price: 80 },
  { id: "coat", name: "冬季大衣", top: "#c9a27e", sleeve: "#c9a27e", pants: "#4a5a68", price: 90 },
  { id: "lion", name: "舞獅裝", top: "#d4686a", sleeve: "#d4686a", pants: "#f5d48a", trim: "#fbe3b4", price: 120 },
  { id: "bear", name: "小熊連身裝", top: "#b98a66", sleeve: "#b98a66", pants: "#b98a66", price: 150 },
];

export const HAIRS: { id: HairId; name: string }[] = [
  { id: "short", name: "短髮" },
  { id: "buzz", name: "平頭" },
  { id: "sidepart", name: "旁分" },
  { id: "spiky", name: "刺刺頭" },
  { id: "mushroom", name: "西瓜皮" },
  { id: "long", name: "長髮" },
  { id: "ponytail", name: "馬尾" },
  { id: "bun", name: "包包頭" },
  { id: "twintails", name: "雙馬尾" },
  { id: "braids", name: "蜈蚣辮" },
  { id: "plaits", name: "雙辮子" },
  { id: "curly", name: "捲髮" },
  { id: "bob", name: "妹妹頭" },
];

/** Haircuts that read as a boy's and as a girl's, for the closet's quick pick and random starter looks. */
export const BOY_HAIRS: HairId[] = ["short", "buzz", "sidepart", "spiky", "mushroom"];
export const GIRL_HAIRS: HairId[] = ["long", "ponytail", "bun", "twintails", "braids", "plaits", "curly", "bob"];

export const HAIR_COLORS: { color: string; name: string }[] = [
  { color: "#303c44", name: "黑色" },
  { color: "#7a5440", name: "棕色" },
  { color: "#c9c4bc", name: "銀白" },
  { color: "#a8744f", name: "栗色" },
  { color: "#8c4b4e", name: "酒紅" },
];

export const SKINS: { color: string; name: string }[] = [
  { color: "#f9dec4", name: "白皙" },
  { color: "#eec29d", name: "小麥" },
  { color: "#c08d6b", name: "古銅" },
  { color: "#dcae86", name: "蜜色" },
  { color: "#8f5f45", name: "深棕" },
];

export const ACCESSORIES: { id: AccessoryId; name: string; price?: number }[] = [
  { id: "none", name: "不戴" },
  { id: "strawhat", name: "草帽" },
  { id: "beanie", name: "毛線帽" },
  { id: "flower", name: "小花" },
  { id: "lantern", name: "小燈籠" },
  { id: "ecobag", name: "環保袋" },
  { id: "bamboo", name: "小竹筒" },
  { id: "backpack", name: "救援背包" },
  { id: "balloon", name: "彩虹氣球" },
  { id: "medal", name: "通關金牌" },
  { id: "glasses", name: "圓眼鏡" },
  { id: "earmuffs", name: "毛毛耳罩" },
  { id: "hairclip", name: "小髮夾" },
  { id: "scarf", name: "紅圍巾" },
  { id: "fu", name: "福字春聯" },
  { id: "redpacket", name: "紅包袋", price: 40 },
  { id: "chefhat", name: "香積頭巾", price: 60 },
  { id: "drum", name: "小鼓", price: 80 },
  { id: "lionhat", name: "獅子帽", price: 100 },
  { id: "cap", name: "棒球帽" },
  { id: "bucket", name: "漁夫帽" },
  { id: "beret", name: "貝雷帽" },
  { id: "sunhat", name: "花朵遮陽帽" },
  { id: "cathat", name: "貓咪毛帽" },
  { id: "sheephat", name: "小羊帽", price: 100 },
];

/** Where each accessory goes. One thing per slot, except the hands, which hold two. */
export type SlotId = "head" | "hair" | "face" | "neck" | "chest" | "back" | "hand";
export const SLOTS: { id: SlotId; name: string; max: number; items: AccessoryId[] }[] = [
  // Hats and earmuffs both sit on the head, so only one of them at a time.
  { id: "head", name: "帽子・耳罩", max: 1, items: ["cap", "bucket", "strawhat", "beanie", "beret", "sunhat", "cathat", "chefhat", "lionhat", "sheephat", "earmuffs"] },
  { id: "hair", name: "髮飾", max: 1, items: ["flower", "hairclip"] },
  { id: "face", name: "眼鏡", max: 1, items: ["glasses"] },
  { id: "neck", name: "脖子", max: 1, items: ["scarf"] },
  { id: "chest", name: "胸前", max: 1, items: ["medal"] },
  { id: "back", name: "背著", max: 1, items: ["backpack", "ecobag"] },
  { id: "hand", name: "手上拿", max: 2, items: ["lantern", "bamboo", "balloon", "redpacket", "drum", "fu"] },
];
const HAND_ITEMS = SLOTS.find((s) => s.id === "hand")!.items;
export const slotOf = (id: AccessoryId) => SLOTS.find((s) => s.items.includes(id));
/** Things that can't be worn together in real life (a flower under a hat, earmuffs under a beanie…). */
const CLASH: Partial<Record<AccessoryId, AccessoryId[]>> = {
  strawhat: ["flower"],
  chefhat: ["flower"],
  beanie: ["flower"],
  lionhat: ["flower", "hairclip"],
  earmuffs: ["flower"],
  cap: ["flower"],
  bucket: ["flower"],
  beret: ["flower"],
  sunhat: ["flower"],
  cathat: ["flower"],
  sheephat: ["flower", "hairclip"],
};
/** Everything that covers the top of the head (earmuffs don't). */
const HATS = SLOTS.find((s) => s.id === "head")!.items.filter((id) => id !== "earmuffs");
const clashes = (a: AccessoryId, b: AccessoryId) => !!(CLASH[a]?.includes(b) || CLASH[b]?.includes(a));

/**
 * Puts something on (or takes it off if already worn). Anything in the same full slot,
 * or anything that can't be worn with it, comes off.
 */
export function toggleAccessory(worn: AccessoryId[], id: AccessoryId): AccessoryId[] {
  if (worn.includes(id)) return worn.filter((a) => a !== id);
  const slot = slotOf(id);
  if (!slot) return worn;
  let next = worn.filter((a) => !clashes(a, id));
  const same = next.filter((a) => slot.items.includes(a));
  // A full slot gives up its oldest thing.
  if (same.length >= slot.max) next = next.filter((a) => a !== same[0]);
  return [...next, id];
}

/** Keeps only real accessories, in slot limits, with no clashes. */
export function cleanAccessories(list: unknown): AccessoryId[] {
  if (!Array.isArray(list)) return [];
  return list.reduce<AccessoryId[]>(
    (worn, a) => (ACCESSORIES.some((x) => x.id === a && x.id !== "none") && !worn.includes(a) ? toggleAccessory(worn, a) : worn),
    []
  );
}

export const DEFAULT_LOOK: Look = {
  outfit: "festive",
  hair: "short",
  hairColor: HAIR_COLORS[0].color,
  skin: SKINS[0].color,
  accessories: [],
};

// Colours saved by the earlier drawing style, mapped to today's palette.
const OLD_COLORS: Record<string, string> = {
  "#2b2118": "#303c44",
  "#7a4a24": "#7a5440",
  "#ffe0c7": "#f9dec4",
  "#f2c39b": "#eec29d",
  "#b9805a": "#c08d6b",
};
const current = (c: unknown) => (typeof c === "string" ? (OLD_COLORS[c] ?? c) : c);

/** Reads a saved look, ignoring anything that isn't one of the options. */
export function parseLook(text: string | null): Look {
  try {
    const v = JSON.parse(text ?? "");
    v.hairColor = current(v.hairColor);
    v.skin = current(v.skin);
    return {
      outfit: OUTFITS.some((o) => o.id === v.outfit) ? v.outfit : DEFAULT_LOOK.outfit,
      hair: HAIRS.some((h) => h.id === v.hair) ? v.hair : DEFAULT_LOOK.hair,
      hairColor: HAIR_COLORS.some((h) => h.color === v.hairColor) ? v.hairColor : DEFAULT_LOOK.hairColor,
      skin: SKINS.some((s) => s.color === v.skin) ? v.skin : DEFAULT_LOOK.skin,
      // Older saves had a single "accessory".
      accessories: cleanAccessories(Array.isArray(v.accessories) ? v.accessories : [v.accessory]),
    };
  } catch {
    return DEFAULT_LOOK;
  }
}

// Flat drawing after the owner's 懶人包 volunteer kids: no outlines, no
// gradients; every shape is one flat colour, with at most one slightly
// darker tone for the side in shade. A big round head (about 40% of the
// height) on a short, simple body.
const INK = "#303c44"; // eyes, belt, dark details
const MOUTH = "#cf6f6c";
const BLUSH = "#f1a7a5";
const WHITE = "#f9f9f9";
const WHITE_SHADE = "#d8d8d8";
const SCRUNCHIE = "#4877af";
const GOLD = "#e3b955";
const RED = "#d9625f";
const CORAL = "#dd7b7c";
const CREAM = "#fbe3b4";
const STRAW = "#e8cd94";
const STRAW_LIGHT = "#f1dba8";
const LION = "#d9625f";
const FUR = "#fbf3ea";
const DRESS_SHOE = "#3a4552";
const n2 = (v: number) => Math.round(v * 100) / 100;
/** Head centre and size: the head is drawn around (0, 0) at radius 10, then placed here. */
const HEAD_Y = -49;
const HEAD_K = 1.26;
const HEAD = `translate(0 ${HEAD_Y}) scale(${HEAD_K})`;

function rgb(color: string): number[] | null {
  let h = color.replace("#", "");
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isNaN(n) ? null : [n >> 16, (n >> 8) & 255, n & 255];
}
const hex = (c: number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

/** The same colour a little darker, for the shaded side of a shape. */
function shade(color: string, f = 0.87): string {
  const c = rgb(color);
  return c ? hex(c.map((v) => v * f)) : color;
}
/** Blends two colours; t = 0 gives a, 1 gives b. */
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return x && y ? hex(x.map((v, i) => v + (y[i] - v) * t)) : a;
}

/** An ellipse as a path. */
function oval(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  const p = (x: number, y: number) => `${n2(cx + rx * x)} ${n2(cy + ry * y)}`;
  return `M${p(-1, 0)}C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)}C${p(k, -1)} ${p(1, -k)} ${p(1, 0)}C${p(1, k)} ${p(k, 1)} ${p(0, 1)}C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)}Z`;
}
/** A rounded box. */
function box(x: number, y: number, w: number, h: number, r: number): string {
  const v = n2;
  return `M${v(x + r)} ${v(y)}H${v(x + w - r)}Q${v(x + w)} ${v(y)} ${v(x + w)} ${v(y + r)}V${v(y + h - r)}Q${v(x + w)} ${v(y + h)} ${v(x + w - r)} ${v(y + h)}H${v(x + r)}Q${v(x)} ${v(y + h)} ${v(x)} ${v(y + h - r)}V${v(y + r)}Q${v(x)} ${v(y)} ${v(x + r)} ${v(y)}Z`;
}

/**
 * A band that wraps round the head (a hat's cuff or ribbon): half-width w,
 * top and bottom edges at the sides, each dipping by `dip` in the middle.
 */
function wrap(w: number, top: number, bottom: number, dip: number, c: string) {
  const q = (y: number) => n2(y + 2 * dip);
  return <F d={`M${-w} ${top}Q0 ${q(top)} ${w} ${top}L${n2(w - 0.2)} ${bottom}Q0 ${q(bottom)} ${n2(0.2 - w)} ${bottom}Z`} c={c} />;
}

/**
 * A dome (a hat's crown) from (-a, y0) over to (a, y0), and its shaded right
 * side: the same outline from `t` of the way round, back down an inner curve
 * `back` units in from the edge.
 */
function dome(a: number, y0: number, b: number, yc: number): string {
  return `M${-a} ${y0}C${-b} ${yc} ${b} ${yc} ${a} ${y0}Z`;
}
function domeShade(a: number, y0: number, b: number, yc: number, t: number, back: number): string {
  const P = [
    [-a, y0],
    [-b, yc],
    [b, yc],
    [a, y0],
  ];
  const lerp = (p: number[], q: number[]) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [a1, b1, c1] = [lerp(P[0], P[1]), lerp(P[1], P[2]), lerp(P[2], P[3])];
  const [a2, b2] = [lerp(a1, b1), lerp(b1, c1)];
  const m = lerp(a2, b2);
  const p = (q: number[]) => `${n2(q[0])} ${n2(q[1])}`;
  const inner = [a - back + (m[0] - a + back) * 0.1 + back * 0.35, (y0 + m[1]) / 2 + 1];
  return `M${p(m)}C${p(b2)} ${p(c1)} ${p(P[3])}L${n2(a - back)} ${y0}Q${p(inner)} ${p(m)}Z`;
}

/** One flat shape. */
function F({ d, c, o }: { d: string; c: string; o?: number }) {
  return <path d={d} fill={c} opacity={o} />;
}
/** A painted stripe (pattern, trim or crease), not an outline. */
function S({ d, c, w = 0.8, o }: { d: string; c: string; w?: number; o?: number }) {
  return <path d={d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeLinecap="round" strokeLinejoin="round" />;
}
/** The blue scrunchie the 懶人包 kids wear: a little ruffle of three puffs. */
function Scrunchie({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x + 0.9} cy={y + 0.9} r={1.25} fill={shade(SCRUNCHIE, 0.82)} />
      <circle cx={x - 0.6} cy={y + 0.4} r={1.25} fill={SCRUNCHIE} />
      <circle cx={x + 0.4} cy={y - 0.8} r={1.25} fill={SCRUNCHIE} />
    </>
  );
}
function Dot({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return <circle cx={x} cy={y} r={r} fill={c} />;
}

/** A shirt collar: the neck shows in a small V, and a flap folds down on each side of it. */
function Collar({ c, c2, skin }: { c: string; c2: string; skin: string }) {
  return (
    <>
      <F d="M-2.9 -38.4H2.9L0 -33.7Z" c={skin} />
      <F d="M-2.7 -38.3L0 -33.8L-2.5 -31.9L-5.4 -36.2Q-4.4 -37.9 -2.7 -38.3Z" c={c} />
      <F d="M2.7 -38.3L0 -33.8L2.5 -31.9L5.4 -36.2Q4.4 -37.9 2.7 -38.3Z" c={c2} />
    </>
  );
}

/** The volunteer's name card, pinned on the left side of the chest. */
function NameCard() {
  return (
    <>
      <F d={box(3.6, -31.4, 4.2, 2.8, 0.4)} c="#dfe6ee" />
      <F d={box(4, -31, 1.3, 1.9, 0.2)} c="#9fb2c8" />
    </>
  );
}

/** Outfits whose sleeves reach the wrist. */
const LONG_SLEEVES: OutfitId[] = [
  "padded", "hoodie", "denim", "bear", "chef", "coat", "lion", "plaid", "suit", "tang", "sweater", "raincoat", "puffer", "sport",
];
/** Outfits with a white polo collar and a belt: the Tzu Chi volunteer uniforms. */
const POLOS: OutfitId[] = ["volunteer", "grey", "youth"];

// The body: square-ish shoulders and a straight short shirt, hem at y = -20.6.
const TORSO = "M-4.4 -36.6Q-8.9 -36.5 -9.9 -33.6L-9.4 -21.2Q0 -20 9.4 -21.2L9.9 -33.6Q8.9 -36.5 4.4 -36.6Q0 -35.5 -4.4 -36.6Z";
/** The darker side of the shirt, under the far arm. */
const TORSO_SHADE = "M6.6 -36.3Q9 -36 9.9 -33.6L9.4 -21.2Q8.2 -21 7 -20.9Q7.8 -28 6.6 -36.3Z";
const FACE_D = "M-9.7 0.4C-9.7 -5.8 -5.4 -9.6 0 -9.6C5.4 -9.6 9.7 -5.8 9.7 0.4C9.7 6 5.6 9.6 0 9.6C-5.6 9.6 -9.7 6 -9.7 0.4Z";
/** Soft airy bangs in four rounded locks, on a full round crown. */
const CROWN = "M-11 3C-12.6 -8.4 -7 -12.9 0 -12.9C7 -12.9 12.6 -8.4 11 3";
const BANGS = `${CROWN}Q10.5 0.4 9.2 -0.9Q8.5 -2.7 7.5 -3.7Q6.6 -1.5 4.1 -1.2Q4 -2.9 3.1 -3.9Q1.7 -1.4 -1.3 -1.3Q-1.1 -3 -1.8 -4.1Q-3.8 -1.6 -6.5 -1.5Q-6 -2.8 -6.4 -3.8Q-8.6 -2.1 -9.2 -0.5Q-10.5 0.6 -11 3Z`;
/**
 * The Tzu Chi sisters' neat hair, as on the 懶人包: parted, combed smooth to
 * each temple with no loose bangs, for the styles tied with the blue band.
 */
const COMBED = `${CROWN}Q10.2 -0.2 9 -1C5.8 -1.4 0.6 -2.8 -2.2 -6.6C-3.6 -3.8 -6.4 -1.6 -9 -1Q-10.2 -0.2 -11 3Z`;

// Boys' haircuts: short at the sides with the ears showing. Each is one soft
// shape drawn over the face; under a hat the tall top (tufts, quiff) is left off.
/** The plain rounded crown the short cuts share, ending in a short sideburn at each ear. */
const CAP_TOP = "M-10.8 1.6C-12 -8 -6.8 -12.4 0 -12.4C6.8 -12.4 12 -8 10.8 1.6";
const BOY_TOP: Partial<Record<HairId, string>> = {
  // A fluffy crown with one little tuft standing up.
  short: "M-10.8 1.6C-12.6 -7.6 -7.8 -12.7 -1.2 -12.8Q0 -15.6 3.4 -15.4Q1.8 -14.2 2.6 -12.8C8.6 -12.1 12.6 -7.6 10.8 1.6",
  buzz: "M-10.2 0.8C-11 -7.4 -6.8 -11.5 0 -11.5C6.8 -11.5 11 -7.4 10.2 0.8",
  sidepart: "M-10.8 1.6C-12.2 -6.4 -9 -12.2 -3.4 -12.8C3.4 -15 11.8 -12.2 11.5 -4.8Q11.4 -1 10.8 1.6",
  // Soft rounded tufts, like a chick.
  spiky:
    "M-10.8 1.6Q-11.2 -3 -13 -5.4Q-11 -5.8 -10.3 -7.4Q-10.9 -9.8 -10.4 -11.8Q-8 -10.7 -6.4 -11.2Q-5.4 -14 -3.4 -15.6Q-2 -13.2 0.2 -12.7Q2.2 -14.9 5 -15.6Q4.8 -13 6.2 -11.5Q8.4 -12 10.6 -11.4Q9.8 -9.2 10.4 -7.4Q11.4 -5.8 13.1 -5.2Q11.4 -2.8 10.8 1.6",
  mushroom: "M-11.2 1.4C-12.9 -9.4 -7.2 -13.1 0 -13.1C7.2 -13.1 12.9 -9.4 11.2 1.4Q10.6 3.2 9.4 2.4",
};
const BOY_BANGS = "L9.5 1.6Q9.6 -1 8.3 -2.9Q7.2 -1.1 4.7 -1.2Q5 -2.9 4.3 -4Q2.1 -1.3 -1.6 -1.6Q-0.8 -3.1 -1.1 -4.3Q-4.3 -1.4 -7.4 -2.2Q-9.3 -1 -9.5 1.6Z";
/** The hairline of each boys' cut, from the right sideburn back round to the left one. */
const BOY_LINE: Partial<Record<HairId, string>> = {
  short: BOY_BANGS,
  buzz: "Q9.7 1.2 9.2 0.8Q9 -2.4 8 -3.9Q4.4 -5.6 0 -5.6Q-4.4 -5.6 -8 -3.9Q-9 -2.4 -9.2 0.8Q-9.7 1.2 -10.2 0.8Z",
  // Parted on the left, the rest swept softly across the forehead.
  sidepart: "L9.5 1.4Q9.5 -0.8 8.7 -2Q6.6 -1.1 3.4 -2Q-1.8 -3.6 -4.5 -7.6Q-5.8 -4 -9 -2.2Q-9.5 -0.6 -9.5 1.6Z",
  spiky: BOY_BANGS,
  // A round bowl, dipping a little in the middle.
  mushroom: "Q9.7 -0.4 9 -1.8Q4.8 -0.8 0 -1Q-4.8 -0.8 -9 -1.8Q-9.7 -0.4 -9.4 2.4Q-10.6 3.2 -11.2 1.4Z",
};
/** A hood worn up: a ring round the face, drawn over the hair so only the bangs show. */
const HOOD_HOLE = oval(0, 2.1, 9.5, 8.3);
/** Behind the head: just a little hair showing round the ears. */
const BOY_BACK = "M-10.4 2.8C-11.3 -7 -6.4 -11.6 0 -11.6S11.3 -7 10.4 2.8Q0 4.2 -10.4 2.8Z";

function Arm({ side, sleeve, skin, long, elbow, cuff, trim, still }: { side: 1 | -1; sleeve: string; skin: string; long: boolean; elbow?: boolean; cuff?: string; trim?: ReactNode; /** Holding something, so it doesn't swing away from it. */ still?: boolean }) {
  // Drawn for the right side (x > 0) and mirrored for the left.
  return (
    <g className={`${side === 1 ? "avatar-arm-r" : "avatar-arm-l"}${still ? " avatar-still" : ""}`}>
      <g transform={`scale(${side} 1)`}>
        {!long && <F d="M8.7 -29.6L12.1 -29.8Q12.3 -25.6 12 -22.6L9.1 -22.4Q8.9 -25.6 8.7 -29.6Z" c={skin} />}
        {long ? (
          <>
            <F d="M5.4 -36.6Q10.2 -36.6 11.4 -33.6L12.6 -23.4Q10.6 -22.6 8.6 -23.2L7.8 -31.4Z" c={sleeve} />
            <F d="M8.4 -24.9Q10.5 -24.6 12.4 -25L12.6 -23.4Q10.6 -22.6 8.6 -23.2Z" c={shade(sleeve)} />
          </>
        ) : elbow ? (
          // To the elbow, as on the sisters' two dresses.
          <>
            <F d="M5.4 -36.6Q10.2 -36.6 11.4 -33.6L13 -26.4Q10.8 -25.2 8.5 -25.8L7.8 -31.4Z" c={sleeve} />
            <F d="M8.4 -27Q10.8 -26.4 12.75 -27.5L13 -26.4Q10.8 -25.2 8.5 -25.8Z" c={cuff ?? shade(sleeve)} />
          </>
        ) : (
          <>
            <F d="M5.4 -36.6Q10.2 -36.6 11.4 -33.6L13.1 -28.6Q10.8 -27.3 8.4 -28L7.8 -31.4Z" c={sleeve} />
            <F d="M8.2 -29.4Q10.6 -28.8 12.7 -29.8L13.1 -28.6Q10.8 -27.3 8.4 -28Z" c={shade(sleeve)} />
          </>
        )}
        {/* Trim on the sleeve moves with the arm. */}
        {trim}
        <F d={oval(10.55, -21.4, 2, 2.2)} c={skin} />
      </g>
    </g>
  );
}

/** Both arms folded across the chest, in front of the clothes (the 抱一抱 move). */
function HugArms({ sleeve, skin, long, elbow }: { sleeve: string; skin: string; long: boolean; elbow: boolean }) {
  return [-1, 1].map((side) => {
    const c = side === 1 ? shade(sleeve, 0.86) : shade(sleeve, 0.93);
    return (
      <g key={side} transform={`scale(${side} 1)`}>
        <S d="M8.4 -33.6L10.2 -27.4L-3.6 -29.6" c={long ? c : skin} w={3.9} />
        {!long && <S d={elbow ? "M8.4 -33.6L10.2 -27.6" : "M8.4 -33.6L9.4 -30.4"} c={c} w={4.6} />}
        <Dot x={-4.6} y={-29.8} r={2.1} c={skin} />
      </g>
    );
  });
}

function Leg({ side, color, skinny, stripe, dark = skinny }: { side: 1 | -1; color: string; skinny: boolean; stripe?: string; dark?: boolean }) {
  const shoeColor = dark ? DRESS_SHOE : WHITE;
  const sole = dark ? shade(DRESS_SHOE, 0.75) : "#c9c9c9";
  return (
    <g className={side === 1 ? "avatar-leg-r" : "avatar-leg-l"}>
      <g transform={`scale(${side} 1)`}>
        {skinny ? (
          <>
            <F d="M1.3 -20.5H4.5L4.2 -2.8H1.7Z" c={color} />
            <F d="M1.3 -20.5H2.3L2.5 -2.8H1.7Z" c={shade(color, 0.9)} />
          </>
        ) : (
          <>
            <F d="M0.2 -22H8.6L8 -2.7H1Z" c={color} />
            <F d="M0.2 -22H2.1L2.6 -2.7H1Z" c={shade(color)} />
            <F d="M1 -4.1H8.05L8 -2.7H1Z" c={shade(color)} />
            {stripe && <F d="M7.1 -21H8L7.7 -4.2H6.9Z" c={stripe} />}
          </>
        )}
        <F d="M0.9 -0.1C0.5 -2.3 1.8 -3.5 3.7 -3.5H5.4C7.6 -3.5 8.6 -1.9 8.2 -0.1Z" c={shoeColor} />
        <F d="M0.75 -1.1H8.35L8.2 -0.1H0.9Z" c={sole} />
      </g>
    </g>
  );
}

/** What shows on the back of an outfit: belts, a vest, crossed straps, apron ties. */
function OutfitBack({ id, top, vest, hemBand }: { id: OutfitId; top: string; vest?: string; hemBand: (c: string) => ReactNode }) {
  if (POLOS.includes(id))
    return (
      <>
        <F d="M-4.6 -36.8Q0 -34.6 4.6 -36.8L4.9 -34.6Q0 -32.6 -4.9 -34.6Z" c={WHITE} />
        <F d="M-9.45 -22.8Q0 -21.6 9.45 -22.8L9.5 -21Q0 -19.8 -9.5 -21Z" c={INK} />
      </>
    );
  if (id === "overalls") return <S d="M-5.4 -36L4.6 -21.4M5.4 -36L-4.6 -21.4" c="#5e8bb8" w={1.7} />;
  if (id === "apron" || id === "vest") {
    const tie = vest ?? top;
    return (
      <>
        <F d="M-4.6 -36.8Q0 -34.6 4.6 -36.8L4.9 -34.6Q0 -32.6 -4.9 -34.6Z" c={id === "vest" ? shade(top) : WHITE} />
        <S d="M-5 -35.4L4.4 -24.4M5 -35.4L-4.4 -24.4" c={tie} w={1.3} />
        <S d="M-9.4 -24.6Q0 -23.4 9.4 -24.6" c={tie} w={1.5} />
        <S d="M0 -24q-4 -3.4 -4.2 -0.4t4.2 0.4q4 -3.4 4.2 -0.4t-4.2 0.4l-1.8 4.4M0 -24l1.8 4.4" c={shade(tie, 0.8)} w={0.9} />
      </>
    );
  }
  if (id === "sailor")
    return (
      <>
        <F d="M-7 -36.4H7L7.6 -28.4Q0 -27.4 -7.6 -28.4Z" c={WHITE} />
        <S d="M-6 -35.4L-6.4 -29.7Q0 -28.9 6.4 -29.7L6 -35.4" c={top} w={0.6} />
      </>
    );
  if (id === "coat") return <F d="M-9.6 -25.2Q0 -24 9.6 -25.2L9.6 -23.6Q0 -22.4 -9.6 -23.6Z" c={shade(top, 0.78)} />;
  if (id === "bear")
    return (
      <>
        {hemBand(shade(top))}
        <Dot x={0} y={-19.6} r={2.4} c={shade(top, 0.86)} />
      </>
    );
  if (id === "sport" || id === "festive") return hemBand(WHITE);
  return null;
}

/** Hair parted in the middle and drawn back to both sides, as 蜈蚣辮 needs. */
const MIDDLE_PART = "M-10.7 1.8C-11.8 -8 -6.4 -12.8 0 -12.8S11.8 -8 10.7 1.8Q9.8 -2.8 6 -5Q2.2 -6.6 0 -8.8Q-2.2 -6.6 -6 -5Q-9.8 -2.8 -10.7 1.8Z";

/** A plait: plump rounded links in one smooth rope, each marked with a small V where the strands cross. */
function Plait({ pts, color, line }: { pts: [number, number, number][]; color: string; line: string }) {
  return (
    <>
      {pts.map(([x, y, w], i) => (
        <F key={i} d={oval(x, y, w, 1.7)} c={color} />
      ))}
      {pts.map(([x, y, w], i) => (
        <S key={i} d={`M${n2(x - w * 0.62)} ${n2(y - 0.75)}Q${n2(x - w * 0.3)} ${n2(y + 0.35)} ${n2(x)} ${n2(y + 0.6)}Q${n2(x + w * 0.3)} ${n2(y + 0.35)} ${n2(x + w * 0.62)} ${n2(y - 0.75)}`} c={line} w={0.45} />
      ))}
    </>
  );
}

/** The hair from behind: the crown combed down over the nape, and whatever is tied up. */
function BackHair({ hair, color, skin, hat, hood, ownHood, top }: { hair: HairId; color: string; skin: string; hat: boolean; hood: boolean; ownHood: "bear" | "raincoat" | null; top: string }) {
  const dark = shade(color, 0.86);
  const nape = `${CROWN}Q10.8 7.4 7 9.4Q0 11 -7 9.4Q-10.8 7.4 -11 3Z`;
  if (ownHood) return <F d={oval(0, -0.4, 12.9, 12.4)} c={top} />;
  if (hood && !hat) return <F d={nape} c={color} />;
  const boy = BOY_HAIRS.includes(hair);
  return (
    <>
      {boy ? (
        <>
          <F d={`${hat ? CAP_TOP : BOY_TOP[hair]}Q9.6 6 5.6 7.4Q0 8.4 -5.6 7.4Q-9.6 6 -10.4 1.2Z`} c={hair === "buzz" ? mix(color, skin, 0.07) : color} />
          {hair !== "mushroom" && [-1, 1].map((k) => <F key={k} d={oval(k * 10.5, 2.4, 1.4, 1.9)} c={skin} />)}
        </>
      ) : hair === "long" ? (
        <F d="M-11.2 0C-12.8 -8.6 -7 -12.9 0 -12.9S12.8 -8.6 11.2 0C12 8 12 13 13 18.4Q9.4 20.4 6 19.2Q0 21.2 -6 19.2Q-9.4 20.4 -13 18.4C-12 13 -12 8 -11.2 0Z" c={color} />
      ) : hair === "bob" ? (
        <F d="M-11.2 0C-12.8 -8.6 -7 -12.9 0 -12.9S12.8 -8.6 11.2 0Q13.4 6 11.6 9.6Q0 12.4 -11.6 9.6Q-13.4 6 -11.2 0Z" c={color} />
      ) : (
        <F d={nape} c={color} />
      )}
      {hair === "curly" &&
        [[-8.6, -4], [-5, -9.6], [0, -11.2], [5, -9.6], [8.6, -4], [-10, 2.4], [10, 2.4], [-7.4, 8], [-2.6, 9.6], [2.6, 9.6], [7.4, 8]]
          .filter(([, y]) => !hat || y > -5)
          .map(([x, y]) => <F key={`${x},${y}`} d={oval(x, y, 3.4, 3.2)} c={color} />)}
      {hair === "ponytail" && (
        <>
          <F d="M-3.2 -3.4C-5.4 3 -4.6 9 -1.6 14.6Q0 16.4 1.6 14.6C4.6 9 5.4 3 3.2 -3.4Z" c={dark} />
          <F d={oval(0, -3.6, 3.2, 1.7)} c={SCRUNCHIE} />
        </>
      )}
      {hair === "bun" && (
        <>
          {/* The low bun, held by a plain dark blue band. */}
          <F d={oval(0, 3, 4.6, 4.4)} c={SCRUNCHIE} />
          <F d={oval(0, 5.2, 5.6, 5)} c={dark} />
          <F d={oval(0, 4.7, 5, 4.5)} c={mix(color, "#ffffff", 0.07)} />
        </>
      )}
      {(hair === "twintails" || hair === "braids" || hair === "plaits") && <S d="M0 -12.4V8.8" c={mix(color, "#ffffff", 0.16)} w={0.5} />}
      {hair === "twintails" && [-1, 1].map((k) => <Dot key={k} x={k * 10.2} y={hat ? 1 : -3.4} r={1.9} c={CORAL} />)}
      {hair === "plaits" &&
        [-1, 1].map((k) => (
          <g key={k}>
            <Plait pts={[0, 1, 2, 3, 4, 5].map((i) => [k * (7.8 - i * 0.12), 5.6 + i * 2.3, 2.9 - i * 0.18] as [number, number, number])} color={mix(color, "#ffffff", 0.06)} line={mix(color, "#ffffff", 0.26)} />
            <Dot x={k * 7.8} y={4} r={1.7} c={CORAL} />
            <F d={`M${k * 7.1 - 1.3} 18.4h2.6L${k * 7.1} 22Z`} c={color} />
            <F d={box(k * 7.1 - 1.6, 17.8, 3.2, 1.5, 0.7)} c={CORAL} />
          </g>
        ))}
      {hair === "braids" &&
        [-1, 1].map((k) => (
          <g key={k}>
            <Plait
              pts={Array.from({ length: hat ? 7 : 11 }, (_, j) => {
                const i = hat ? j + 4 : j;
                return [k * (4.4 + Math.min(i, 5) * 0.5), -8.4 + i * 2.3, i < 6 ? 2.7 : 2.6 - (i - 6) * 0.16] as [number, number, number];
              })}
              color={mix(color, "#ffffff", 0.06)}
              line={mix(color, "#ffffff", 0.26)}
            />
            <F d={box(k * 6.9 - 1.5, 16.2, 3, 1.4, 0.7)} c={SCRUNCHIE} />
            <F d={`M${k * 6.9 - 1.2} 17.6h2.4L${k * 6.9} 21Z`} c={color} />
          </g>
        ))}
    </>
  );
}

export function Avatar({ look, walking = false, facing = 1, hug = false, back = false }: { look: Look; walking?: boolean; facing?: 1 | -1; /** Arms folded across the chest. */ hug?: boolean; /** Seen from behind, walking away up the screen. */ back?: boolean }) {
  const outfit = OUTFITS.find((o) => o.id === look.outfit) ?? OUTFITS[0];
  const hair = current(look.hairColor) as string;
  const skin = current(look.skin) as string;
  const hairBack = shade(hair, 0.8); // the darker nape tone
  const hairShade = shade(hair, 0.9);
  const partLine = mix(hair, "#ffffff", 0.16);
  const skinShade = shade(skin, 0.9);
  const id = outfit.id;
  const dress = id === "eightfold" || id === "qipao";
  const long = LONG_SLEEVES.includes(id);
  const top = outfit.top;
  const topShade = shade(top);
  const worn = look.accessories ?? [];
  const has = (a: AccessoryId) => worn.includes(a);
  const held = worn.filter((a) => HAND_ITEMS.includes(a)).slice(0, 2);
  const hat = HATS.some(has);
  // The lion and sheep hats are hoods: whatever is tied up on the head goes inside them.
  // The bear suit and the raincoat have their own hood, worn up unless there is a hat.
  const ownHood = (id === "bear" || id === "raincoat") && !hat;
  const hood = has("lionhat") || has("sheephat") || ownHood;
  const sleeveTrim =
    id === "sport" ? (
      <S d="M10.6 -33.4L11.8 -24.4" c={WHITE} w={0.75} />
    ) : id === "lion" ? (
      <Dot x={10.6} y={-23.6} r={1.35} c={outfit.trim ?? WHITE} />
    ) : id === "tang" ? (
      <S d="M8.6 -24.6L12.5 -24.9" c={outfit.trim ?? GOLD} w={1} />
    ) : null;
  const scarf = has("scarf") && (
      <>
        <F d="M-6.4 -38.4Q0 -35.4 6.4 -38.4L6.8 -35Q0 -32 -6.8 -35Z" c={RED} />
        {!back && (
          <>
            <F d="M1.8 -35H5.4L5.9 -27.4Q4.2 -27 2.4 -27.6Z" c={shade(RED)} />
            <F d="M2.2 -29.4H5.8V-28.6H2.2Z" c="#fbe3b4" />
          </>
        )}
      </>
  );
  const boy = BOY_HAIRS.includes(look.hair);
  // Under a hat a boy's cut is just its rounded crown, so nothing pokes through.
  const boyTop = boy ? ((hat || hood) && look.hair !== "buzz" ? CAP_TOP : BOY_TOP[look.hair]) : undefined;
  const hemBand = (c: string) => <F d="M-9.45 -22.6Q0 -21.4 9.45 -22.6L9.4 -21.2Q0 -20 -9.4 -21.2Z" c={c} />;
  const knit = (c: string) => <F d="M-4.3 -36.6Q0 -34.8 4.3 -36.6L5.1 -34.6Q0 -32.6 -5.1 -34.6Z" c={c} />;
  const crew = (c: string) => <F d="M-3.6 -35.7Q0 -33.2 3.6 -35.7L4.3 -35.4Q0 -32 -4.3 -35.4Z" c={c} />;
  return (
    <g className={walking ? "avatar-walk" : "avatar-idle"}>
      <ellipse cx="0" cy="0.2" rx="10.5" ry="2.2" fill="rgb(48 60 68 / 0.14)" />
      <g transform={`scale(${facing} 1)`}>
        {/* Things behind the body. */}
        {has("backpack") && !back && (
          <>
            <F d={box(-15, -34.6, 9.6, 14.6, 3)} c="#dd8a6a" />
            <F d={box(-15, -34.6, 3, 14.6, 1.6)} c={shade("#dd8a6a")} />
            <F d={box(-14.2, -27.4, 7.6, 5.4, 1.6)} c="#efb193" />
          </>
        )}
        {(id === "hoodie" || ((id === "bear" || id === "raincoat") && hat)) && <F d="M-10.2 -33.4Q-12.8 -39.2 -6.6 -40.6Q0 -41.6 6.6 -40.6Q12.8 -39.2 10.2 -33.4Z" c={topShade} />}

        <g transform={HEAD}>
          {ownHood && (
            <>
              {id === "bear" &&
                [-1, 1].map((s) => (
                  <g key={s}>
                    <F d={oval(s * 9.2, -9.8, 4.1, 4)} c={s === 1 ? topShade : top} />
                    <F d={oval(s * 9.2, -9.4, 2.3, 2.2)} c="#f0cdb0" />
                  </g>
                ))}
              <F d={oval(0, -0.4, 13, 12.6)} c={topShade} />
            </>
          )}

          {/* Hair behind the head: the darker nape tone. */}
          {boy && look.hair !== "buzz" && <F d={BOY_BACK} c={hairBack} />}
          {(look.hair === "ponytail" || look.hair === "bun" || look.hair === "twintails" || look.hair === "braids" || look.hair === "plaits") && !ownHood && (
            <F d="M-10.8 1.4C-11.5 -6.6 -6.4 -11 0 -11S11.5 -6.6 10.8 1.4Q9.6 4.6 7.6 6Q0 7 -7.6 6Q-9.6 4.6 -10.8 1.4Z" c={hairBack} />
          )}
          {look.hair === "long" && !ownHood && (
            // Falls past the shoulders and flicks out softly at the ends.
            <F d="M-11 -2C-12.4 6 -12 12 -13.4 18.6Q-10.8 20.6 -8 19.2Q-4 21.4 0 20.4Q4 21.4 8 19.2Q10.8 20.6 13.4 18.6C12 12 12.4 6 11 -2Z" c={hairBack} />
          )}
          {look.hair === "bob" && !ownHood && (
            // A round bob, the ends curling in under the cheeks.
            <>
              <F d="M-11.2 -2C-12.4 -12.6 12.4 -12.6 11.2 -2C12.8 2 13.4 6.4 11.8 9.2Q9.6 11.4 6.6 10H-6.6Q-9.6 11.4 -11.8 9.2C-13.4 6.4 -12.8 2 -11.2 -2Z" c={hair} />
              <F d="M-7.4 2H7.4V10H-7.4Z" c={hairBack} />
            </>
          )}
          {look.hair === "ponytail" && !hood && !back && (
            // A plump, bouncy tail tied high; under a hat it is tied lower, below the brim.
            <g transform={hat ? "translate(-1 5.4) scale(-1 1)" : "scale(-1 1)"}>
              <F d="M7.4 -9.2C13.4 -13 18.6 -7.6 17.4 -0.6C16.8 3.4 17.6 5.6 19 7.4C14.6 8.6 11 6.4 10.8 1.6C10.7 -2.4 9.8 -5 7.4 -9.2Z" c={hair} />
              <F d="M15.4 -8.6C18.2 -6 17.9 -3.4 17.4 -0.6C16.8 3.4 17.6 5.6 19 7.4Q16.6 8 14.6 7.2C15.6 3.4 14.8 0.4 15.6 -2.8Q16.2 -6 15.4 -8.6Z" c={hairBack} />
            </g>
          )}
          {look.hair === "bun" && !hood && !back && (
            // The sisters' low bun at the nape, with its blue ribbon above.
            <g transform={hat ? "translate(0 1) scale(-1 1)" : "scale(-1 1)"}>
              <F d={oval(12, 5, 4.2, 4)} c={hair} />
              <F d="M15.8 3.4C16.6 7 14.2 9.4 11 8.8C13.6 8.2 15.4 6.2 15.8 3.4Z" c={hairBack} />
              <F d="M10 -4.6Q11.6 -6.4 12.8 -4.4Q14 -3 13.4 -1.2Q15.4 0.4 14.8 2Q12.6 2.8 10 1.4Z" c={SCRUNCHIE} />
              <S d="M10.4 -1.4Q12 -1.8 13.4 -1.2" c={shade(SCRUNCHIE, 0.82)} w={0.6} />
            </g>
          )}
          {look.hair === "twintails" &&
            !ownHood &&
            [-1, 1].map((s) => (
              <g key={s} transform={`translate(0 ${hat ? 4 : 0}) scale(${s} 1)`}>
                {/* Puffy tails that curl out at the tips. */}
                <F d="M9.2 -4.6C14 -7.4 18.4 -2.6 17 3.4C16.2 7 17 9 18.6 10.6C14 12.4 10.2 10 10.4 4.6C10.5 1 10.4 -1.8 9.2 -4.6Z" c={s === 1 ? hairShade : hair} />
              </g>
            ))}
          {look.hair === "curly" &&
            !hood &&
            [-1, 1].map((s) => (
              <g key={s}>
                {[
                  [9.9, 1, 3.6],
                  [9.6, 5.8, 3.4],
                  [7.4, 9, 3],
                ].map(([x, y, r]) => (
                  <F key={y} d={oval(s * x, y, r, r * 0.96)} c={hairBack} />
                ))}
              </g>
            ))}
          {/* The back of the lion hood, framing the face. */}
          {hood && !ownHood && <F d="M-12.3 4.6C-15 -17.4 15 -17.4 12.3 4.6Q11 8.6 7.4 8.6H-7.4Q-11 8.6 -12.3 4.6Z" c={shade(has("sheephat") ? FUR : LION, has("sheephat") ? 0.88 : 0.78)} />}
        </g>

        {/* Legs and shoes. */}
        <Leg side={-1} color={dress ? skin : outfit.pants} skinny={dress} dark={dress || id === "suit"} stripe={id === "sport" ? WHITE : undefined} />
        <Leg side={1} color={dress ? skin : outfit.pants} skinny={dress} dark={dress || id === "suit"} stripe={id === "sport" ? WHITE : undefined} />
        {!dress && <F d="M-9.3 -22.4H9.3L8.9 -15.4Q4 -14.6 0 -15.6Q-4 -14.6 -8.9 -15.4Z" c={outfit.pants} />}

        {/* Arms hang loosely at the sides, just behind the body so a swing never crosses in front of it. */}
        {!hug &&
          ([-1, 1] as const).map((side) => (
            <Arm key={side} side={side} sleeve={outfit.sleeve} skin={skin} long={long} elbow={dress} cuff={id === "qipao" ? outfit.trim : undefined} trim={sleeveTrim} still={held.length > (side === 1 ? 0 : 1)} />
          ))}
        {/* Neck, then the shirt. */}
        <F d="M-2.5 -39.4V-34.6H2.5V-39.4Z" c={skinShade} />
        <F d={TORSO} c={top} />
        {id !== "plaid" && <F d={TORSO_SHADE} c={topShade} />}

        {/* Skirts and long hems hang from the waist, over the shirt. */}
        {id === "eightfold" && (
          <>
            {/* A long six-panel skirt. */}
            <F d="M-9.5 -26.4Q0 -25.6 9.5 -26.4L11.6 -4.6Q0 -3.2 -11.6 -4.6Z" c={top} />
            <F d="M7.4 -26.2Q8.6 -26.3 9.5 -26.4L11.6 -4.6Q10 -4.3 8.6 -4.1Z" c={topShade} />
            <S d="M-3.1 -22.4L-4 -4M3.1 -22.4L4 -4" c={topShade} w={0.55} />
          </>
        )}
        {id === "qipao" && (
          <>
            <F d="M-9.5 -26.4Q0 -25.6 9.5 -26.4L8.9 -3.8Q0 -2.8 -8.9 -3.8Z" c={top} />
            <F d="M7.6 -26.2L9.5 -26.4L8.9 -3.8L7.1 -3.5Z" c={topShade} />
          </>
        )}
        {id === "coat" && (
          <>
            <F d="M-9.6 -25.4Q0 -24.6 9.6 -25.4L10.6 -11.4Q0 -10.2 -10.6 -11.4Z" c={top} />
            <F d="M7.6 -25.3L9.6 -25.4L10.6 -11.4L8.4 -11.2Z" c={topShade} />
          </>
        )}
        {id === "raincoat" && (
          <>
            <F d="M-9.6 -25.4Q0 -24.6 9.6 -25.4L10.8 -14.4Q0 -13.2 -10.8 -14.4Z" c={top} />
            <F d="M7.6 -25.3L9.6 -25.4L10.8 -14.4L8.6 -14.2Z" c={topShade} />
          </>
        )}

        {!back && (
          <>
        {/* Outfit details. */}
        {id === "sailor" && (
          <>
            <F d="M-6.6 -36.4Q-8.4 -35.6 -8.2 -33L0 -26.2L8.2 -33Q8.4 -35.6 6.6 -36.4L0 -29.6Z" c={WHITE} />
            <S d="M-6.9 -33.4L0 -27.7L6.9 -33.4" c={outfit.top} w={0.6} />
            <F d="M-1.7 -28.4h3.4l1 4.6l-2.7 -1.5l-2.7 1.5z" c={shade(outfit.top, 0.8)} />
          </>
        )}
        {(id === "apron" || id === "vest") && <Collar c={id === "vest" ? shade(outfit.top, 0.86) : WHITE} c2={id === "vest" ? shade(outfit.top, 0.8) : "#ececec"} skin={skinShade} />}
        {POLOS.includes(id) && (
          <>
            <F d="M-0.2 -34.4V-30.6H0.2V-34.4Z" c={topShade} />
            <Collar c={WHITE} c2="#ececec" skin={skinShade} />
            <F d="M-9.45 -22.8Q0 -21.6 9.45 -22.8L9.5 -21Q0 -19.8 -9.5 -21Z" c={INK} />
            <F d={box(-1.2, -22.6, 2.4, 1.9, 0.4)} c="#6e7a84" />
          </>
        )}
        {id === "festive" && (
          <>
            {crew(outfit.trim ?? WHITE)}
            {hemBand(outfit.trim ?? WHITE)}
            <Dot x={0} y={-29} r={1.7} c={GOLD} />
            <Dot x={0} y={-29} r={0.75} c={RED} />
          </>
        )}
        {id === "tee" && (
          <>
            {crew(topShade)}
            <F d={box(-5, -30.4, 3.6, 3.2, 0.6)} c={topShade} />
          </>
        )}
        {id === "eightfold" && (
          <>
            {/* Stand collar, then eight buttons from the shoulder down one side. */}
            <F d="M-3.6 -38.4Q0 -37.2 3.6 -38.4L4.2 -36Q0 -34.6 -4.2 -36Z" c={shade(top, 1.16)} />
            <S d="M-3.8 -35.7Q-5.8 -35 -6.4 -33.2L-6.6 -21.6L-7.6 -9" c={topShade} w={0.5} />
            {[
              [-4.9, -35.2], [-6.3, -33.2], [-6.5, -30.4], [-6.6, -27.6], [-6.6, -24.8], [-6.7, -22], [-6.9, -19.2], [-7.1, -16.4],
            ].map(([x, y]) => (
              <Dot key={y} x={x} y={y} r={0.62} c="#d9c48c" />
            ))}
            <NameCard />
          </>
        )}
        {id === "qipao" && (
          <>
            {/* Stand collar, red piping curving to the side with its knots, and the gold ship pin. */}
            <F d="M-3.6 -38.4Q0 -37.2 3.6 -38.4L4.2 -36Q0 -34.6 -4.2 -36Z" c={shade(top, 1.18)} />
            <S d="M-3.6 -38.4Q-1.6 -37.7 -0.2 -37.7L0.2 -35.2Q-3.6 -34.6 -5.6 -32.4Q-7.4 -30.4 -8.4 -28.2" c={outfit.trim!} w={0.6} />
            <S d="M-1.5 -35.7L1.8 -34.5M-5.4 -34L-3.6 -31.6" c={outfit.trim!} w={0.75} />
            <Dot x={0.1} y={-35.1} r={0.75} c={outfit.trim!} />
            <Dot x={-4.5} y={-32.9} r={0.75} c={outfit.trim!} />
            <F d="M0.4 -33.2L1.1 -34L1.7 -33.4L2.2 -34.4L2.7 -33.4L3.3 -34L4 -33.2Q3.6 -31.6 2.2 -31.6Q0.8 -31.6 0.4 -33.2Z" c="#e3bd5b" />
            <NameCard />
            <S d="M-8.9 -3.8L-8.95 -9.6" c={outfit.trim!} w={0.6} />
          </>
        )}
        {id === "suit" && (
          <>
            <F d="M-3.5 -36.6H3.5L0 -27.6Z" c="#cfe0f0" />
            <F d="M-2.5 -38.2H2.5L0 -35Z" c={skinShade} />
            <F d="M-2.4 -38.1L0 -35L-1.7 -33.4L-3.6 -36.4ZM2.4 -38.1L0 -35L1.7 -33.4L3.6 -36.4Z" c="#e6f0f9" />
            <F d="M-0.9 -34.8H0.9L1.3 -29.4L0 -28L-1.3 -29.4Z" c="#3a5480" />
            <F d={box(-1.3, -31.4, 2.6, 0.6, 0.2)} c="#e3bd5b" />
            <F d="M-3.5 -36.6L0 -27.4L-1.6 -27.2L-5.2 -32.6L-3.8 -33.2L-5.4 -35.2ZM3.5 -36.6L0 -27.4L1.6 -27.2L5.2 -32.6L3.8 -33.2L5.4 -35.2Z" c={topShade} />
            <Dot x={0.9} y={-25} r={0.55} c="#9aa6b6" />
            <Dot x={0.9} y={-22.6} r={0.55} c="#9aa6b6" />
            <F d="M-7.4 -31.2H-4.6V-30.4H-7.4Z" c={WHITE} />
          </>
        )}
        {id === "sport" && (
          <>
            <F d={box(-3.4, -37.2, 6.8, 2.4, 1)} c={topShade} />
            <F d="M-0.35 -35V-21H0.35V-35Z" c={WHITE} />
            {hemBand(WHITE)}
          </>
        )}
        {id === "tang" && (
          <>
            <F d={box(-3.5, -37.4, 7, 2.4, 1)} c={topShade} />
            <F d="M-0.35 -35V-20.8H0.35V-35Z" c={outfit.trim ?? GOLD} />
            {[-32.6, -29.6, -26.6, -23.6].map((y) => (
              <F key={y} d={box(-1.8, y - 0.5, 3.6, 1, 0.5)} c={outfit.trim ?? GOLD} />
            ))}
          </>
        )}
        {(id === "apron" || id === "vest") && (
          <>
            <S d="M-4.4 -31.6L-4.2 -35.6M4.4 -31.6L4.2 -35.6" c={outfit.vest ?? top} w={1.3} />
            <F d="M-4.9 -31.8Q0 -32.2 4.9 -31.8L5.7 -27Q8.6 -25.8 8.4 -21.6L8 -14.2Q0 -13 -8 -14.2L-8.4 -21.6Q-8.6 -25.8 -5.7 -27Z" c={outfit.vest ?? top} />
            <F d={box(-3.4, -22.6, 6.8, 4, 0.8)} c={shade(outfit.vest ?? top, 0.88)} />
            <F d={oval(0, -28.4, 1.5, 1.2)} c={WHITE} />
          </>
        )}
        {id === "sweater" && (
          <>
            {knit(topShade)}
            <S d="M-7.8 -28.4l1.95-1.5 1.95 1.5 1.95-1.5 1.95 1.5 1.95-1.5 1.95 1.5 1.95-1.5 1.95 1.5" c={outfit.trim ?? WHITE} w={0.85} />
            {[-5.8, -1.95, 1.95, 5.8].map((x) => (
              <Dot key={x} x={x} y={-26.2} r={0.55} c={outfit.trim ?? WHITE} />
            ))}
            {hemBand(topShade)}
          </>
        )}
        {id === "overalls" && (
          <>
            {crew(topShade)}
            <S d="M-4 -29.8L-6.2 -35.4M4 -29.8L6.2 -35.4" c={outfit.vest ?? top} w={1.4} />
            <F d="M-5.2 -30.2Q0 -30.6 5.2 -30.2L5.5 -24.6Q7 -24 9 -23.2L9.4 -20.6Q0 -19.4 -9.4 -20.6L-9 -23.2Q-7 -24 -5.5 -24.6Z" c={outfit.vest ?? top} />
            <Dot x={-3.8} y={-29} r={0.7} c={GOLD} />
            <Dot x={3.8} y={-29} r={0.7} c={GOLD} />
            <F d={box(-2.2, -27.8, 4.4, 2.8, 0.7)} c={shade(outfit.vest ?? top, 0.88)} />
          </>
        )}
        {id === "raincoat" && (
          <>
            <F d="M0.1 -35V-14.2H0.6V-35Z" c={topShade} />
            {[-32, -28, -24, -20].map((y) => (
              <Dot key={y} x={2} y={y} r={0.7} c={WHITE} />
            ))}
            <F d="M-7 -20.6H-3.6V-19.8H-7ZM3.8 -20.6H7.2V-19.8H3.8Z" c={topShade} />
          </>
        )}
        {id === "puffer" && (
          <>
            {[-31.4, -27, -22.6].map((y) => (
              <S key={y} d={`M-9.6 ${y}Q0 ${y + 1.1} 9.6 ${y}`} c={topShade} w={0.7} />
            ))}
            <F d="M-0.3 -35V-20.8H0.3V-35Z" c={WHITE} />
            <F d="M-4.6 -38.2Q0 -36.8 4.6 -38.2L5 -35Q0 -33.6 -5 -35Z" c={topShade} />
          </>
        )}
        {id === "plaid" && (
          <>
            <path d="M-9.7 -31.8h19.4M-9.5 -26.6h19M-9.4 -22.2h18.8M-4.4 -35.2v14.2M4.4 -35.2v14.2" stroke={shade(top, 0.8)} strokeWidth={1} />
            <path d="M-9.7 -29.2h19.4M-1.6 -35v14.2M1.6 -35v14.2" stroke={WHITE} strokeOpacity={0.45} strokeWidth={0.45} />
            <F d="M-0.35 -34V-20.8H0.35V-34Z" c={shade(top, 0.72)} />
            <Collar c={mix(top, "#ffffff", 0.35)} c2={mix(top, "#ffffff", 0.2)} skin={skinShade} />
          </>
        )}
        {id === "hoodie" && (
          <>
            <S d="M-1.8 -35v4.2M1.8 -35v4.2" c={WHITE} w={0.6} />
            <Dot x={-1.8} y={-30.6} r={0.55} c={WHITE} />
            <Dot x={1.8} y={-30.6} r={0.55} c={WHITE} />
            <F d="M-5 -27.4Q0 -27.8 5 -27.4L6.4 -23Q0 -22.6 -6.4 -23Z" c={topShade} />
            {hemBand(topShade)}
          </>
        )}
        {id === "chef" && (
          <>
            <F d={box(-3.5, -37.2, 7, 2.4, 1)} c="#ececec" />
            <F d="M-3.4 -35L5.4 -33.8L4.4 -21H-3.4Z" c="#f1f1f1" />
            {[-32, -28.4, -24.8].map((y) => (
              <g key={y}>
                <Dot x={-1.6} y={y} r={0.55} c="#8a98a6" />
                <Dot x={3} y={y} r={0.55} c="#8a98a6" />
              </g>
            ))}
            <F d="M-7.4 -30.4H-4.8V-29.6H-7.4Z" c={RED} />
          </>
        )}
        {id === "denim" && (
          <>
            <F d="M-3 -35.6H3L2.6 -20.6H-2.6Z" c="#f4efe4" />
            <F d="M-3.6 -36.6L-6.4 -35.2L-4.6 -31L-2.2 -33ZM3.6 -36.6L6.4 -35.2L4.6 -31L2.2 -33Z" c={topShade} />
            <F d={box(-7.2, -30.2, 3.4, 2.6, 0.6)} c={topShade} />
            <F d={box(3.8, -30.2, 3.4, 2.6, 0.6)} c={topShade} />
            {hemBand(topShade)}
          </>
        )}
        {id === "padded" && (
          <>
            <F d={box(-3.5, -37.4, 7, 2.4, 1)} c={topShade} />
            <F d="M-0.3 -35V-20.8H0.3V-35Z" c={topShade} />
            {[-32.6, -29.6, -26.6].map((y) => (
              <F key={y} d={box(-1.7, y - 0.5, 3.4, 1, 0.5)} c={GOLD} />
            ))}
            {[
              [-5, -31],
              [4.4, -24.4],
              [-4.6, -24],
              [5, -31.6],
            ].map(([x, y]) => (
              <g key={`${x},${y}`} fill={outfit.trim}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <circle key={a} cx={n2(x + Math.cos((a * Math.PI) / 180) * 0.85)} cy={n2(y + Math.sin((a * Math.PI) / 180) * 0.85)} r="0.55" />
                ))}
              </g>
            ))}
            {hemBand(topShade)}
          </>
        )}
        {id === "coat" && (
          <>
            <F d="M-3.6 -36.6L0 -30.4L3.6 -36.6L5.6 -34.8L3.2 -29.4L0 -30.4L-3.2 -29.4L-5.6 -34.8Z" c={topShade} />
            <F d="M-3.6 -36.6H3.6L0 -30.4Z" c="#f4e6d2" />
            <F d="M-9.6 -25.2Q0 -24 9.6 -25.2L9.6 -23.6Q0 -22.4 -9.6 -23.6Z" c={shade(top, 0.78)} />
            <F d={box(-1.4, -25.2, 2.8, 2, 0.5)} c={GOLD} />
            {[-28, -20.4, -16.4, -12.8].map((y) => (
              <Dot key={y} x={1.4} y={y} r={0.55} c="#7d5f47" />
            ))}
          </>
        )}
        {id === "lion" && (
          <>
            {[-31.6, -27.4, -23.6].map((y) => (
              <S key={y} d={`M-6.6 ${y}q1.65 1.6 3.3 0q1.65 1.6 3.3 0q1.65 1.6 3.3 0q1.65 1.6 3.3 0`} c={GOLD} w={0.8} />
            ))}
            {[-6.6, -3.3, 0, 3.3, 6.6].map((x) => (
              <Dot key={x} x={x} y={-21.2} r={1.45} c={outfit.trim ?? WHITE} />
            ))}
            {[-3.6, -1.2, 1.2, 3.6].map((x) => (
              <Dot key={x} x={x} y={-35.6} r={1.25} c={outfit.trim ?? WHITE} />
            ))}
          </>
        )}
        {id === "bear" && (
          <>
            <F d={oval(0, -27.6, 4.4, 4.8)} c="#e6c2a2" />
            {hemBand(topShade)}
          </>
        )}
          </>
        )}
        {back && <OutfitBack id={id} top={top} vest={outfit.vest} hemBand={hemBand} />}

        {/* Worn over the clothes. */}
        {!back && has("backpack") && [-1, 1].map((s) => <S key={s} d={`M${s * 4.8} -35.6Q${s * 5.6} -30 ${s * 5.4} -25`} c="#b9694c" w={1.3} />)}
        {!back && has("medal") && (
          <>
            <S d="M-3.4 -35.6L0 -29.2L3.4 -35.6" c={SCRUNCHIE} w={1.4} />
            <F d={oval(0, -27.4, 2.6, 2.6)} c={GOLD} />
            <path d="M0 -28.9l0.5 1 1.1 0.1-0.8 0.7 0.3 1.1-1.1-0.6-1.1 0.6 0.3-1.1-0.8-0.7 1.1-0.1z" fill="#f6dd9a" />
          </>
        )}
        {back && has("medal") && <S d="M-3.6 -35.2Q0 -33.6 3.6 -35.2" c={SCRUNCHIE} w={1.4} />}
        {has("ecobag") && (
          <g transform={back ? "scale(-1 1)" : undefined}>
            <S d="M-5.6 -35.6C-1 -31 4 -26 8.4 -21.8" c="#5f9a5c" w={1.1} />
            <F d="M6.4 -22.6h7.4q0.8 0 0.7 0.8l-0.9 8.2q-0.2 1.2-1.4 1.2h-4.6q-1.2 0-1.4-1.2l-0.9-8.2q-0.1-0.8 0.7-0.8z" c="#8fbf78" />
            <F d="M12.2 -22.6h1.6q0.8 0 0.7 0.8l-0.9 8.2q-0.2 1.2-1.4 1.2h-1z" c={shade("#8fbf78")} />
            <S d="M8.4 -18l1.4 1.4 2.4-2.8" c={WHITE} w={0.8} />
          </g>
        )}
        {!hood && scarf}
        {hug && <HugArms sleeve={outfit.sleeve} skin={skin} long={long} elbow={dress} />}

        {/* Plaits come from behind the ears, under the cheeks, and lie over the shoulders in front of the clothes. */}
        {!back && !ownHood && (look.hair === "plaits" || look.hair === "braids") && (
          <g transform={HEAD}>
            {[-1, 1].map((s) => {
              const tie = look.hair === "plaits" ? CORAL : SCRUNCHIE;
              return (
                <g key={s}>
                  <F d={`M${s * 8.2 - 1.2} 17.2h2.4Q${s * 8.2 + 1.1} 19.4 ${s * 8.2} 20.8Q${s * 8.2 - 1.1} 19.4 ${s * 8.2 - 1.2} 17.2Z`} c={hair} />
                  <Plait pts={[0, 1, 2, 3, 4, 5].map((i) => [s * (9.7 - i * 0.28), 4.8 + i * 2.2, 2.4 - i * 0.13] as [number, number, number])} color={hair} line={mix(hair, "#ffffff", 0.26)} />
                  {look.hair === "plaits" && <Dot x={s * 10} y={4.4} r={1.6} c={CORAL} />}
                  <F d={box(s * 8.2 - 1.5, 16.6, 3, 1.4, 0.7)} c={tie} />
                </g>
              );
            })}
          </g>
        )}

        {/* Head: small ears, a big round face, then the hair on top. */}
        <g transform={HEAD}>
          {[-1, 1].map((s) => (
            <g key={s}>
              <F d={oval(s * 9.6, 2, 1.6, 2)} c={skin} />
              <F d={oval(s * 9.85, 2.1, 0.7, 1)} c={skinShade} />
            </g>
          ))}
          <F d={FACE_D} c={skin} />
          {back ? (
            <BackHair hair={look.hair} color={hair} skin={skin} hat={hat} hood={hood} ownHood={ownHood ? (id === "bear" ? "bear" : "raincoat") : null} top={top} />
          ) : (
            <>
              {/* While walking the face turns a little to where it is going. */}
              <g transform={walking ? "translate(1.7 0)" : undefined}>
          {/* Eyes, blush, nose and a tiny smile. */}
          {[-1, 1].map((s) => (
            <g key={s}>
              <ellipse cx={s * 6.5} cy="4.4" rx="1.7" ry="1.1" fill={BLUSH} opacity={0.6} />
              <ellipse cx={s * 4.15} cy="1.9" rx="1.2" ry="1.5" fill={INK} />
              <circle cx={s * 4.15 + 0.4} cy="1.35" r="0.46" fill="#ffffff" />
              {/* Thin brows; a boy's cut gets them a touch straighter and bolder. */}
              <path
                d={boy ? `M${s * 3.3} -0.45Q${s * 4.15} -0.8 ${s * 5} -0.75` : `M${s * 3.4} -0.45Q${s * 4.15} -0.9 ${s * 4.9} -0.5`}
                fill="none"
                stroke={mix(hair, skin, 0.2)}
                strokeWidth={boy ? 0.6 : 0.45}
                strokeLinecap="round"
              />
            </g>
          ))}
          <ellipse cx="0" cy="3.5" rx="0.5" ry="0.34" fill={shade(skin, 0.82)} />
          <path d="M-1.05 5.3Q0 6.9 1.05 5.3Q0 5.75 -1.05 5.3Z" fill={MOUTH} />

          {has("glasses") && (
            <g fill="none" stroke={INK} strokeWidth={0.5} strokeLinecap="round">
              <circle cx={-3.8} cy={1.5} r={2.45} fill="rgb(255 255 255 / 0.22)" />
              <circle cx={3.8} cy={1.5} r={2.45} fill="rgb(255 255 255 / 0.22)" />
              <path d="M-1.35 1.1q1.35-0.7 2.7 0M-6.25 1l-3.2-0.8M6.25 1l3.2-0.8" />
            </g>
          )}
              </g>

          {/* Hair in front. */}
          {look.hair === "bob" ? (
            <>
              <F d={BANGS} c={hair} />
              {!ownHood && [-1, 1].map((s) => <F key={s} d={`M${s * 8.6} -3C${s * 12} -1 ${s * 13.2} 5.6 ${s * 11.6} 9.4Q${s * 10.2} 10.6 ${s * 8.4} 9.6Q${s * 10.2} 6 ${s * 9.4} 1.6Z`} c={s === 1 ? hairShade : hair} />)}
            </>
          ) : look.hair === "curly" ? (
            <>
              <F d="M-9.8 2C-10.8 -8 -6 -11.4 0 -11.4S10.8 -8 9.8 2C9.2 -2 7.6 -3.6 5 -3.6C2 -3.6 1 -5.4 -1 -5.4C-4 -5.4 -7.6 -3.6 -9.8 2Z" c={hair} />
              {(hat || hood ? [] : [200, 228, 256, 284, 312, 340]).map((a) => (
                <F key={a} d={oval(n2(Math.cos((a * Math.PI) / 180) * 9.2), n2(-2.4 + Math.sin((a * Math.PI) / 180) * 8.8), 3.1, 3)} c={hair} />
              ))}
              {(hat || hood ? [] : [
                [-4.8, -4.4],
                [0, -5.6],
                [4.6, -4.6],
              ]).map(([x, y]) => (
                <F key={x} d={oval(x, y, 2.2, 2.1)} c={hair} />
              ))}
              {/* Under a hat only the curls at the sides show. */}
              {hat && !hood && [-1, 1].map((s) => <F key={s} d={oval(s * 10.2, -0.2, 2.7, 2.6)} c={hair} />)}
            </>
          ) : boy ? (
            <>
              <F d={`${boyTop}${BOY_LINE[look.hair]}`} c={look.hair === "buzz" ? mix(hair, skin, 0.07) : hair} />
              {look.hair === "sidepart" && !hat && (
                <>
                  <S d="M-3.8 -8Q-4 -10.2 -3.4 -12.1" c={partLine} w={0.5} />
                  <S d="M-1.6 -9.4Q3.4 -9.4 7.6 -6.6" c={hairShade} w={0.7} />
                </>
              )}
              
            </>
          ) : (
            <>
              <F d={look.hair === "ponytail" || look.hair === "bun" || (look.hair === "braids" && (hat || hood)) ? COMBED : look.hair === "braids" ? MIDDLE_PART : BANGS} c={hair} />
              {look.hair === "braids" && !hat && !hood && (
                <>
                  <S d="M0 -8.8V-12.7" c={partLine} w={0.45} />
                  {/* Strands taken in along the head. */}
                  {[-1, 1].map((k) => (
                    <S key={k} d={`M${k * 2.4} -8.2Q${k * 4.4} -9 ${k * 5.4} -11M${k * 5} -6.6Q${k * 7} -7 ${k * 8.2} -8.8M${k * 7.6} -4.4Q${k * 8.6} -4.4 ${k * 9.4} -5.2`} c={hairBack} w={0.45} />
                  ))}
                </>
              )}
              {/* The parting. */}
              {(look.hair === "ponytail" || look.hair === "bun") && !hat && !hood && <S d="M-2.2 -6.8Q-2 -9.8 -1 -12.5" c={partLine} w={0.45} />}
            </>
          )}
          {look.hair === "long" &&
            !ownHood &&
            [-1, 1].map((s) => (
              <F
                key={s}
                d={`M${s * 8.4} -3.2C${s * 11.6} -1.4 ${s * 12} 5 ${s * 11.6} 10C${s * 11.4} 13.4 ${s * 12} 15.6 ${s * 12.8} 17.2C${s * 10.6} 17.8 ${s * 8.8} 16.4 ${s * 8.8} 12.6C${s * 8.7} 9 ${s * 9.6} 3 ${s * 8.4} -3.2Z`}
                c={s === 1 ? hairShade : hair}
              />
            ))}
          {look.hair === "ponytail" && !hat && !hood && <Scrunchie x={-8.8} y={-7.2} />}
          {look.hair === "twintails" &&
            !ownHood &&
            [-1, 1].map((s) => (
              <g key={s}>
                <Dot x={s * 10.2} y={hat ? 1 : -3.4} r={1.9} c={CORAL} />
              </g>
            ))}


          {/* The outfit's own hood, over the hair: only the bangs show in the opening. */}
          {ownHood && (
            <>
              <path fillRule="evenodd" d={`${oval(0, -0.8, 12.9, 12.4)}${HOOD_HOLE}`} fill={top} />
              <path fillRule="evenodd" d={`${oval(0, 2.1, 10.5, 9.3)}${HOOD_HOLE}`} fill={id === "bear" ? "#f0cdb0" : topShade} />
              {id === "bear" ? (
                <>
                  {/* A little bear face on the forehead. */}
                  <Dot x={-3.6} y={-10} r={0.75} c={INK} />
                  <Dot x={3.6} y={-10} r={0.75} c={INK} />
                  <F d={oval(0, -9.1, 1.9, 1.35)} c="#f0cdb0" />
                  <F d={oval(0, -9.6, 0.85, 0.6)} c={INK} />
                </>
              ) : (
                // The raincoat's small peak.
                <F d="M-9.6 -5.2Q0 -12.6 9.6 -5.2Q0 -8.6 -9.6 -5.2Z" c={shade(top, 0.94)} />
              )}
            </>
          )}
            </>
          )}

          {/* Hats: each sits down on the head, its lower edge just above the brows. */}
          {has("strawhat") && (
            <>
              <F d={oval(0, -4.4, 16.4, 3.5)} c={STRAW} />
              {/* The underside of the front brim. */}
              <F d="M-16.4 -4.4Q-15.8 -0.9 0 -0.9Q15.8 -0.9 16.4 -4.4Q14.6 -2.2 0 -2Q-14.6 -2.2 -16.4 -4.4Z" c={shade(STRAW, 0.86)} />
              <F d="M-10.4 -5.2C-11 -16.8 11 -16.8 10.4 -5.2Q0 -3.2 -10.4 -5.2Z" c={STRAW_LIGHT} />
              <F d={domeShade(10.4, -5.2, 11, -16.8, 0.72, 3)} c={shade(STRAW_LIGHT, 0.93)} />
              {wrap(10.5, -8.1, -5.2, 1.1, CORAL)}
              <S d="M-12.6 -4.6Q-10 -3.6 -7.4 -3.1M7.4 -3.1Q10 -3.6 12.6 -4.6" c={shade(STRAW, 0.92)} w={0.5} />
            </>
          )}
          {has("beanie") && (
            <>
              <F d={dome(11, -4, 11.7, -18.2)} c={CORAL} />
              <F d={domeShade(11, -4, 11.7, -18.2, 0.72, 3)} c={shade(CORAL, 0.92)} />
              <S d="M-5.4 -5.6Q-6.2 -10 -4.4 -14M0 -5.4V-15M5.4 -5.6Q6.2 -10 4.4 -14" c={shade(CORAL, 0.86)} w={0.5} />
              {wrap(11.5, -6.3, -2.2, 0.9, CREAM)}
              {[-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1].map((x) => {
                const k = 0.9 * (1 - (x / 11.5) ** 2);
                return <S key={x} d={`M${x} ${n2(-5.6 + k)}V${n2(-2.9 + k)}`} c={shade(CREAM, 0.9)} w={0.55} />;
              })}
              <F d={oval(0, -15.8, 2.9, 2.8)} c={CREAM} />
              <F d="M2.4 -17.4A2.9 2.8 0 0 1 0.4 -13Q2.4 -14.6 2.4 -17.4Z" c={shade(CREAM, 0.9)} />
            </>
          )}
          {has("chefhat") && (
            <>
              {/* The kitchen's white head cloth: covers all the hair on top, comes down to the ears, tied at the nape. */}
              {back ? (
                <>
                  <F d="M-11.5 1.2C-13.2 -10.4 -7 -14 0 -14S13.2 -10.4 11.5 1.2Q6 1.4 0 4.4Q-6 1.4 -11.5 1.2Z" c={WHITE} />
                  <F d="M8 -10.6C11.4 -7.8 12.3 -3.6 11.5 1.2Q9.8 1.2 8.2 1.6C10 -2.6 9.8 -6.8 8 -10.6Z" c="#e6e6e6" />
                  <S d="M-9.4 -1.6Q-4.6 -1.4 -1.6 0.6M9.4 -1.6Q4.6 -1.4 1.6 0.6M-6.8 -5.4Q-3 -3.8 -1 -0.8M6.8 -5.4Q3 -3.8 1 -0.8" c={WHITE_SHADE} w={0.5} />
                  <F d="M-0.4 1L-3.8 7.2L-1.4 7.8L0.2 2.2L1.8 7.8L4.2 7.2L0.6 1Z" c="#e6e6e6" />
                  <F d={oval(0, 1.4, 1.9, 1.5)} c={WHITE} />
                </>
              ) : (
                <>
                  <F d="M-11.6 1.4C-13.2 -10.4 -7 -14 0 -14S13.2 -10.4 11.6 1.4Q10.6 1.6 9.9 0.6Q8.4 -5 0 -5.2Q-8.4 -5 -9.9 0.6Q-10.6 1.6 -11.6 1.4Z" c={WHITE} />
                  <F d="M8 -10.6C11.4 -7.8 12.4 -3.6 11.6 1.4Q10.6 1.6 9.9 0.6Q9.5 -1.2 8.6 -2.4C9.4 -5.2 9 -8 8 -10.6Z" c="#e6e6e6" />
                  {/* The turned-up edge, and soft folds drawn back to the knot. */}
                  <S d="M-10.7 -1.2Q-8.6 -6.8 0 -7Q8.6 -6.8 10.7 -1.2" c={WHITE_SHADE} w={0.5} />
                  <S d="M-9.8 -4.6Q-8 -8.6 -4 -10.2M9.8 -4.6Q8 -8.6 4 -10.2" c={WHITE_SHADE} w={0.5} />
                </>
              )}
            </>
          )}
          {has("cap") && (
            <>
              <F d={dome(10.9, -4.6, 11.5, -17.8)} c={SCRUNCHIE} />
              {!back && <F d="M-5.6 -5.2C-6.6 -11 -4 -14.4 0 -14.5C4 -14.4 6.6 -11 5.6 -5.2Z" c={WHITE} />}
              <F d={domeShade(10.9, -4.6, 11.5, -17.8, 0.74, 2.6)} c={shade(SCRUNCHIE)} />
              <Dot x={0} y={-14.6} r={0.9} c={shade(SCRUNCHIE)} />
              {!back && (
                <>
              {/* A small coral heart on the front, then the bill. */}
              <F d="M0 -7.4C-3.6 -9.8 -2 -12 0 -10.5C2 -12 3.6 -9.8 0 -7.4Z" c={CORAL} />
              <F d="M-10.6 -5.4Q0 -7.6 10.6 -5.4Q13 -2 9.6 -1.5Q0 -3 -9.6 -1.5Q-13 -2 -10.6 -5.4Z" c={SCRUNCHIE} />
              <F d="M-11.7 -2.6Q0 -4.6 11.7 -2.6Q11.4 -1.6 9.6 -1.5Q0 -3 -9.6 -1.5Q-11.4 -1.6 -11.7 -2.6Z" c={shade(SCRUNCHIE)} />
                </>
              )}
            </>
          )}
          {has("bucket") && (
            <>
              <F d="M-11 -5L-9 -14Q0 -17.2 9 -14L11 -5Z" c="#a9bd8c" />
              <F d="M5.8 -15.2Q7.6 -14.8 9 -14L11 -5H7.4Z" c={shade("#a9bd8c", 0.92)} />
              <S d="M-9 -13.4Q0 -11.6 9 -13.4" c={shade("#a9bd8c")} w={0.45} />
              <F d="M-11 -7.4Q0 -5 11 -7.4L14.6 -2Q0 0 -14.6 -2Z" c={shade("#a9bd8c", 0.95)} />
              <F d="M-14 -2.9Q0 -0.9 14 -2.9L14.6 -2Q0 0 -14.6 -2Z" c={shade("#a9bd8c", 0.82)} />
              <S d="M-12.2 -5.4Q0 -3.2 12.2 -5.4" c={shade("#a9bd8c")} w={0.4} />
              {/* A daisy on the side. */}
              {[0, 72, 144, 216, 288].map((a) => (
                <Dot key={a} x={n2(5.4 + Math.cos((a * Math.PI) / 180) * 1.35)} y={n2(-9.6 + Math.sin((a * Math.PI) / 180) * 1.35)} r={1} c={WHITE} />
              ))}
              <Dot x={5.4} y={-9.6} r={0.8} c={GOLD} />
            </>
          )}
          {has("beret") && (
            <>
              <S d="M-1.6 -15.4Q-1.8 -17.2 -0.8 -18.2" c={shade("#a9494f")} w={1.2} />
              <F d="M-10.8 -4.4C-15.4 -7.6 -13 -14.8 -3 -16C7 -16.8 15.4 -12.4 13.6 -7C12.9 -5 11.8 -4.6 10.8 -4.4Z" c="#a9494f" />
              <F d="M5.6 -15.4C12.4 -13.8 14.8 -10.6 13.6 -7C12.9 -5 11.8 -4.6 10.8 -4.4H7.8C11.8 -7.6 10.6 -12 5.6 -15.4Z" c={shade("#a9494f", 0.9)} />
              <S d="M-9.6 -10.4Q-7.4 -13 -4 -13.6" c={mix("#a9494f", "#ffffff", 0.28)} w={0.8} />
              {wrap(10.8, -5.6, -3, 0.9, shade("#a9494f", 0.82))}
            </>
          )}
          {has("sunhat") && (
            <>
              <F d={oval(0, -4.6, 17.8, 3.9)} c={CREAM} />
              <F d="M-17.8 -4.6Q-17 -0.8 0 -0.8Q17 -0.8 17.8 -4.6Q15.8 -2.1 0 -1.9Q-15.8 -2.1 -17.8 -4.6Z" c={shade(CREAM, 0.88)} />
              <F d="M-10.4 -5.2C-11 -16.8 11 -16.8 10.4 -5.2Q0 -3.2 -10.4 -5.2Z" c="#fdeed0" />
              <F d={domeShade(10.4, -5.2, 11, -16.8, 0.72, 3)} c={shade("#fdeed0", 0.94)} />
              {wrap(10.5, -8.1, -5.2, 1.1, "#8fb4d9")}
              {([[-7.6, -7, 1.5, "#ee9aa3"], [-4.2, -5.7, 1.25, WHITE], [-9.6, -4.9, 1.1, "#f4c95d"]] as [number, number, number, string][]).map(([x, y, r, c]) => (
                <g key={x}>
                  {[0, 72, 144, 216, 288].map((a) => (
                    <Dot key={a} x={n2(x + Math.cos((a * Math.PI) / 180) * r)} y={n2(y + Math.sin((a * Math.PI) / 180) * r)} r={n2(r * 0.8)} c={c} />
                  ))}
                  <Dot x={x} y={y} r={n2(r * 0.6)} c={GOLD} />
                </g>
              ))}
            </>
          )}
          {has("cathat") && (
            <>
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={`M${s * 3.4} -13.2L${s * 9.4} -18.4Q${s * 10.8} -18.6 ${s * 10.8} -17L${s * 10.6} -8.6Z`} c={s === 1 ? "#8794a3" : "#98a5b3"} />
                  <F d={`M${s * 6} -13L${s * 9.2} -16.2L${s * 9.4} -10.8Z`} c="#f1b9bb" />
                </g>
              ))}
              <F d={dome(11, -4, 11.7, -17.4)} c="#98a5b3" />
              <F d={domeShade(11, -4, 11.7, -17.4, 0.72, 3)} c="#8b98a7" />
              {/* A sleepy cat face, then the ribbed cuff. */}
              {!back && <S d="M-5 -9.2q1.2 1.1 2.4 0M2.6 -9.2q1.2 1.1 2.4 0" c={INK} w={0.65} />}
              {!back && <F d="M-0.8 -8.4H0.8L0 -7.5Z" c={MOUTH} />}
              {!back && <S d="M-8.8 -8.4l2 0.3M8.8 -8.4l-2 0.3" c={WHITE} w={0.5} />}
              {wrap(11.5, -6.2, -2.2, 0.9, CREAM)}
              {[-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1].map((x) => {
                const k = 0.9 * (1 - (x / 11.5) ** 2);
                return <S key={x} d={`M${x} ${n2(-5.5 + k)}V${n2(-2.9 + k)}`} c={shade(CREAM, 0.9)} w={0.55} />;
              })}
            </>
          )}
          {has("sheephat") && (
            <>
              {/* The hood comes down over the ears in wool, so no lining shows beside the hair. */}
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={`M${s * 9.2} -3Q${s * 8.6} 3 ${s * 9} 7.4Q${s * 10.8} 8.4 ${s * 12} 6Q${s * 13.2} 1.6 ${s * 11.8} -3Z`} c={s === 1 ? shade(FUR, 0.95) : FUR} />
                  {[0.4, 3.4, 6.2].map((y) => (
                    <Dot key={y} x={s * 11.7} y={y} r={1.9} c={s === 1 ? shade(FUR, 0.95) : FUR} />
                  ))}
                  {[-0.4, 2.2, 4.8, 7.2].map((y) => (
                    <Dot key={y} x={s * 9.5} y={y} r={1.5} c={shade(FUR, 0.97)} />
                  ))}
                </g>
              ))}
              {/* Ears out to the sides, wool all over, curled horns. */}
              {[-1, 1].map((s) => (
                <g key={s} transform={`scale(${s} 1)`}>
                  <F d="M10 -3.4Q15.4 -5.4 17.4 -2.2Q15.4 1.4 10.4 0Z" c="#e6cfb8" />
                  <F d="M11.4 -2.8Q14.6 -3.8 16 -2.1Q14.4 -0.1 11.4 -1Z" c="#f1b9bb" />
                </g>
              ))}
              <F d={dome(11.2, -2.4, 12, -17.4)} c={FUR} />
              {[190, 212, 234, 256, 278, 300, 322, 344].map((a, i) => (
                <Dot key={a} x={n2(Math.cos((a * Math.PI) / 180) * 10)} y={n2(-4.6 + Math.sin((a * Math.PI) / 180) * 9.6)} r={3} c={i > 5 ? shade(FUR, 0.95) : FUR} />
              ))}
              <S d="M-5.4 -9.4q1.6 -2 3.2 0M1.4 -11.2q1.6 -2 3.2 0M-0.8 -7.2q1.4 -1.7 2.8 0" c={shade(FUR, 0.86)} w={0.6} />
              {[-9.4, -6.3, -3.15, 0, 3.15, 6.3, 9.4].map((x) => (
                <Dot key={x} x={x} y={-2.8} r={1.9} c={shade(FUR, 0.97)} />
              ))}
              {[-1, 1].map((s) => (
                <g key={s} transform={`scale(${s} 1)`}>
                  <F d={oval(11, -7, 3.7, 3.8)} c="#c9a06c" />
                  <S d="M8.6 -8.6C10.6 -10.8 13.6 -9 13 -6.6C12.4 -4.6 9.8 -5 10 -6.8Q10.6 -7.9 11.5 -7.1" c={shade("#c9a06c", 0.78)} w={0.75} />
                </g>
              ))}
            </>
          )}
          {has("lionhat") && (
            <>
              {/* Rounded ears with a gold lining. */}
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={`M${s * 5.6} -12.4Q${s * 10.4} -19 ${s * 12.6} -14.2Q${s * 12.8} -10.6 ${s * 10.6} -8.4Z`} c={LION} />
                  <F d={`M${s * 7.4} -12.4Q${s * 10.4} -16.4 ${s * 11.4} -13.8Q${s * 11.4} -11.6 ${s * 10.2} -10.4Z`} c={GOLD} />
                </g>
              ))}
              <F d="M-11.4 -1.2C-12.2 -18 12.2 -18 11.4 -1.2Z" c={LION} />
              <F d="M6 -14.2C10.6 -12.2 11.9 -7.2 11.4 -1.2H8.8C9.4 -6.4 8.6 -11 6 -14.2Z" c={shade(LION, 0.9)} />
              {!back && (
                <>
              {/* The lion's face on the forehead: big eyes under gold brows, and its horn. */}
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={oval(s * 4, -7.4, 2.5, 2.4)} c={WHITE} />
                  <Dot x={s * 3.6} y={-7} r={1.2} c={INK} />
                  <S d={`M${s * 1.6} -10.6Q${s * 4} -12.6 ${s * 6.6} -10.4`} c={GOLD} w={1.2} />
                </g>
              ))}
              <F d="M-1.5 -12.6L0 -16.4L1.5 -12.6Q0 -11.8 -1.5 -12.6Z" c={GOLD} />
                </>
              )}
              {/* A fringe of fur along the brow. */}
              <F d="M-11.4 -3.2Q0 -1.8 11.4 -3.2V-1.2H-11.4Z" c={GOLD} />
              {[-9.2, -6.1, -3.05, 0, 3.05, 6.1, 9.2].map((x) => (
                <Dot key={x} x={x} y={-1.2} r={1.55} c={CREAM} />
              ))}
              {/* The sides of the hood come down over the ears. */}
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={`M${s * 9.2} -2Q${s * 8.6} 3 ${s * 9.2} 7.2Q${s * 10.8} 7.6 ${s * 11.8} 5.4Q${s * 13} 1.6 ${s * 11.6} -2.4Z`} c={s === 1 ? shade(LION, 0.9) : LION} />
                  {[1.1, 3.6, 6].map((y) => (
                    <Dot key={y} x={s * 9.3} y={y} r={1.3} c={CREAM} />
                  ))}
                </g>
              ))}
            </>
          )}
          {has("earmuffs") && (
            <>
              <S d="M-10.8 -0.6C-12 -16.6 12 -16.6 10.8 -0.6" c={CORAL} w={1.8} />
              {[-1, 1].map((s) => (
                <g key={s}>
                  {/* A fluffy pad: a round of little tufts. */}
                  {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
                    <Dot key={a} x={n2(s * 10.4 + Math.cos((a * Math.PI) / 180) * 2.9)} y={n2(1.8 + Math.sin((a * Math.PI) / 180) * 2.9)} r={1.2} c={FUR} />
                  ))}
                  <F d={oval(s * 10.4, 1.8, 3.2, 3.2)} c={FUR} />
                  <F d={`M${s * 12.6} -0.2A3.2 3.2 0 0 ${s === 1 ? 1 : 0} ${s * 9.4} 4.8Q${s * 12.2} 3.8 ${s * 12.6} -0.2Z`} c={shade(FUR, 0.94)} />
                </g>
              ))}
            </>
          )}
          {/* Hair pieces: under a hat the clip moves down to the hair by the temple. */}
          {!back && has("flower") && (
            <g transform="translate(-7 -7.4)">
              {[0, 72, 144, 216, 288].map((a) => (
                <Dot key={a} x={n2(Math.cos((a * Math.PI) / 180) * 1.9)} y={n2(Math.sin((a * Math.PI) / 180) * 1.9)} r={1.6} c="#ee9aa3" />
              ))}
              <Dot x={0} y={0} r={1.1} c={GOLD} />
            </g>
          )}
          {!back && has("hairclip") && (
            <g transform={hat ? "translate(3.6 6.2) rotate(-62 6 -6.4) scale(0.8)" : "rotate(-24 6 -6.4)"}>
              <F d={box(3.4, -7.3, 5.6, 1.8, 0.9)} c={GOLD} />
              <Dot x={4.4} y={-6.4} r={1.15} c="#ee9aa3" />
            </g>
          )}
        </g>

        {/* Over a hood, or the hood would hide it. */}
        {hood && scarf}
        {back && has("backpack") && (
          <>
            <F d={box(-7.6, -36, 15.2, 15.6, 3.4)} c="#dd8a6a" />
            <F d="M4.2 -36h0.6q2.8 0.2 2.8 3.4v8.8q0 3.2 -2.8 3.4h-0.6z" c={shade("#dd8a6a")} />
            <F d={box(-5.4, -28.4, 10.8, 6, 1.6)} c="#efb193" />
            <S d="M-2 -36q2 -2.4 4 0" c="#b9694c" w={1} />
          </>
        )}

        {/* Things held: the first in the right hand at about (10.5, -21.4), a second in the left. */}
        {held.map((item, i) => (
          <Held key={item} item={item} side={i === 0 ? 1 : -1} facing={facing} />
        ))}
      </g>
    </g>
  );
}

/** One thing held in a hand; side 1 is the right hand, -1 the left (drawn mirrored). */
function Held({ item, side, facing }: { item: AccessoryId; side: 1 | -1; facing: 1 | -1 }) {
  return (
    <g transform={side === 1 ? undefined : "scale(-1 1)"}>
        {item === ("redpacket") && (
          <g className="avatar-hold">
            <g transform={`translate(10.6 -17.6) scale(${facing * side} 1)`}>
              <F d={box(-3, -4.2, 6, 8.4, 0.9)} c={RED} />
              <F d="M-3 -3.3L0 -1.2L3 -3.3V-2.4L0 -0.3L-3 -2.4Z" c={shade(RED, 0.8)} />
              <Dot x={0} y={1.2} r={1.5} c={GOLD} />
            </g>
          </g>
        )}
        {item === ("drum") && (
          <g className="avatar-hold">
            <S d="M9.8 -20.6l1.6 4" c="#b98a60" w={0.9} />
            <F d="M7.6 -16.4h8.4v6.2q-4.2 1.4-8.4 0z" c={RED} />
            <F d="M13.8 -16.4h2.2v6.2q-1 0.4-2.2 0.6z" c={shade(RED)} />
            <F d={oval(11.8, -16.4, 4.2, 1.5)} c="#fbe3b4" />
            {[9.2, 11.8, 14.4].map((x) => (
              <Dot key={x} x={x} y={-13} r={0.55} c={GOLD} />
            ))}
            <S d="M13 -17.8l3.8-4.6" c="#b98a60" w={0.9} />
            <Dot x={17} y={-22.6} r={1} c={RED} />
          </g>
        )}
        {item === ("fu") && (
          <g className="avatar-hold">
            <g transform={`translate(10.6 -16.4) scale(${facing * side} 1)`}>
              <g transform="rotate(45)">
                <F d={box(-4, -4, 8, 8, 1)} c={RED} />
              </g>
              <text y="0.3" fontSize="5.8" fontWeight={700} fill={GOLD} textAnchor="middle" dominantBaseline="central">
                福
              </text>
            </g>
          </g>
        )}
        {item === ("lantern") && (
          <g className="avatar-hold">
            <S d="M10.1 -20.4v4" c={INK} w={0.6} />
            <F d={oval(10.1, -12.6, 3.9, 3.5)} c={RED} />
            <F d="M12 -15.6C14.6 -14 14.6 -11.2 12 -9.6C12.8 -11.6 12.8 -13.6 12 -15.6Z" c={shade(RED)} />
            <F d={box(8.3, -16.9, 3.6, 1.3, 0.6)} c={GOLD} />
            <F d={box(8.3, -9.7, 3.6, 1.3, 0.6)} c={GOLD} />
            <S d="M10.1 -8.4v2.4" c={GOLD} w={0.9} />
          </g>
        )}
        {item === ("bamboo") && (
          <g className="avatar-hold">
            <F d={box(8, -20.6, 5, 10.6, 1.4)} c="#8fbf78" />
            <F d={box(11, -20.6, 2, 10.6, 1)} c={shade("#8fbf78")} />
            <F d="M8 -15.8h5v0.8h-5z" c="#5e8f4f" />
            <F d={oval(10.5, -20.6, 2.5, 0.8)} c="#c3dda4" />
          </g>
        )}
        {item === ("balloon") && (
          <g className="avatar-hold">
            <S d="M10.2 -21.8c2.6-9 -1-18 7.2-31" c={INK} w={0.5} o={0.6} />
            <F d={oval(19, -60, 6.3, 7.5)} c="#ee9aa3" />
            <F d="M13.4 -62.4a6.2 7.4 0 0 1 4-4.8l0.8 1.3a5 6 0 0 0 -3.3 4z" c={GOLD} />
            <F d="M14.2 -56.4a6.2 7.4 0 0 0 8 3.4l-0.4 -1.4a5 6 0 0 1 -6.4 -2.8z" c="#8fc6dd" />
            <F d="M21.4 -66.2C25 -63 25.6 -57.2 22.4 -54.2C24.2 -57.6 24 -62.6 21.4 -66.2Z" c={shade("#ee9aa3")} />
            <path d="M17.8 -52.7l2.4 0-1.2 1.6z" fill="#ee9aa3" />
          </g>
        )}
    </g>
  );
}
