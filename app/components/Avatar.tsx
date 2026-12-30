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
export type HairId = "short" | "long" | "ponytail" | "bun" | "twintails" | "curly" | "bob";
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
  | "drum";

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
  // with a white collar and white trousers; 八正道 is a blue dress with eight
  // buttons; 旗袍 is the formal dress; men wear a suit on formal occasions.
  { id: "grey", name: "灰天白雲", top: "#8d969e", sleeve: "#8d969e", pants: "#f9f9f9" },
  { id: "eightfold", name: "八正道", top: "#2f4b6e", sleeve: "#2f4b6e", pants: "#2f4b6e" },
  { id: "qipao", name: "旗袍", top: "#2f4b6e", sleeve: "#2f4b6e", pants: "#2f4b6e" },
  // The periwinkle polo the young volunteers wear in tzuchi.org.tw「認識慈濟-青年篇」.
  { id: "youth", name: "青年志工", top: "#8286de", sleeve: "#8286de", pants: "#f9f9f9" },
  { id: "suit", name: "西裝", top: "#2b3f58", sleeve: "#2b3f58", pants: "#2b3f58" },
  { id: "vest", name: "環保背心", top: "#ffffff", sleeve: "#ffffff", pants: "#c6a993", vest: "#78ad62" },
  { id: "tee", name: "休閒 T 恤", top: "#f5d48a", sleeve: "#f5d48a", pants: "#3f6ba3" },
  { id: "sport", name: "運動服", top: "#86b9dc", sleeve: "#86b9dc", pants: "#86b9dc", trim: "#ffffff" },
  { id: "tang", name: "福氣唐裝", top: "#bd5658", sleeve: "#bd5658", pants: "#303c44", trim: "#f5d48a" },
  { id: "apron", name: "香積圍裙", top: "#fffff3", sleeve: "#fffff3", pants: "#8a98a6", vest: "#e8c77a" },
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
  { id: "long", name: "長髮" },
  { id: "ponytail", name: "馬尾" },
  { id: "bun", name: "包包頭" },
  { id: "twintails", name: "雙馬尾" },
  { id: "curly", name: "捲髮" },
  { id: "bob", name: "妹妹頭" },
];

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
  { id: "chefhat", name: "廚師帽", price: 60 },
  { id: "drum", name: "小鼓", price: 80 },
  { id: "lionhat", name: "獅子帽", price: 100 },
];

/** Where each accessory goes. One thing per slot, except the hands, which hold two. */
export type SlotId = "head" | "hair" | "face" | "ears" | "neck" | "chest" | "back" | "hand";
export const SLOTS: { id: SlotId; name: string; max: number; items: AccessoryId[] }[] = [
  { id: "head", name: "帽子", max: 1, items: ["strawhat", "beanie", "chefhat", "lionhat"] },
  { id: "hair", name: "髮飾", max: 1, items: ["flower", "hairclip"] },
  { id: "face", name: "眼鏡", max: 1, items: ["glasses"] },
  { id: "ears", name: "耳朵", max: 1, items: ["earmuffs"] },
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
  beanie: ["flower", "earmuffs"],
  lionhat: ["flower", "hairclip", "earmuffs"],
};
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
// The fringe parted in the middle, the hairline arching down to each temple, as on the 懶人包 kids.
const FRINGE =
  "M-10.9 2.8C-11.6 -7 -6.4 -11.4 0 -11.4C6.4 -11.4 11.6 -7 10.9 2.8Q10.1 -0.2 8.9 -1C6.6 -1.4 2.4 -2.6 0.45 -5.9Q0 -5.4 -0.45 -5.9C-2.4 -2.6 -6.6 -1.4 -8.9 -1Q-10.1 -0.2 -10.9 2.8Z";

function Arm({ side, sleeve, skin, long }: { side: 1 | -1; sleeve: string; skin: string; long: boolean }) {
  // Drawn for the right side (x > 0) and mirrored for the left.
  return (
    <g className={side === 1 ? "avatar-arm-r" : "avatar-arm-l"}>
      <g transform={`scale(${side} 1)`}>
        {!long && <F d="M8.7 -29.6L12.1 -29.8Q12.3 -25.6 12 -22.6L9.1 -22.4Q8.9 -25.6 8.7 -29.6Z" c={skin} />}
        {long ? (
          <>
            <F d="M5.4 -36.6Q10.2 -36.6 11.4 -33.6L12.6 -23.4Q10.6 -22.6 8.6 -23.2L7.8 -31.4Z" c={sleeve} />
            <F d="M8.4 -24.9Q10.5 -24.6 12.4 -25L12.6 -23.4Q10.6 -22.6 8.6 -23.2Z" c={shade(sleeve)} />
          </>
        ) : (
          <>
            <F d="M5.4 -36.6Q10.2 -36.6 11.4 -33.6L13.1 -28.6Q10.8 -27.3 8.4 -28L7.8 -31.4Z" c={sleeve} />
            <F d="M8.2 -29.4Q10.6 -28.8 12.7 -29.8L13.1 -28.6Q10.8 -27.3 8.4 -28Z" c={shade(sleeve)} />
          </>
        )}
        <F d={oval(10.55, -21.4, 2, 2.2)} c={skin} />
      </g>
    </g>
  );
}

function Leg({ side, color, skinny, stripe }: { side: 1 | -1; color: string; skinny: boolean; stripe?: string }) {
  const shoeColor = skinny ? DRESS_SHOE : WHITE;
  const sole = skinny ? shade(DRESS_SHOE, 0.75) : "#c9c9c9";
  return (
    <g className={side === 1 ? "avatar-leg-r" : "avatar-leg-l"}>
      <g transform={`scale(${side} 1)`}>
        {skinny ? (
          <>
            <F d="M1.3 -20.5H4.5L4.2 -2.8H1.7Z" c={color} />
            <F d="M1.3 -20.5H2.3L2.5 -2.8H1.7Z" c={shade(color, 0.9)} />
            <F d="M1.6 -5.6H4.3L4.2 -2.6H1.7Z" c={WHITE} />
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

export function Avatar({ look, walking = false, facing = 1 }: { look: Look; walking?: boolean; facing?: 1 | -1 }) {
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
  const hat = has("strawhat") || has("beanie") || has("chefhat") || has("lionhat");
  const hemBand = (c: string) => <F d="M-9.45 -22.6Q0 -21.4 9.45 -22.6L9.4 -21.2Q0 -20 -9.4 -21.2Z" c={c} />;
  const knit = (c: string) => <F d="M-4.3 -36.6Q0 -34.8 4.3 -36.6L5.1 -34.6Q0 -32.6 -5.1 -34.6Z" c={c} />;
  const crew = (c: string) => <F d="M-3.6 -35.7Q0 -33.2 3.6 -35.7L4.3 -35.4Q0 -32 -4.3 -35.4Z" c={c} />;
  return (
    <g className={walking ? "avatar-walk" : "avatar-idle"}>
      <ellipse cx="0" cy="0.2" rx="10.5" ry="2.2" fill="rgb(48 60 68 / 0.14)" />
      <g transform={`scale(${facing} 1)`}>
        {/* Things behind the body. */}
        {has("backpack") && (
          <>
            <F d={box(-15, -34.6, 9.6, 14.6, 3)} c="#dd8a6a" />
            <F d={box(-15, -34.6, 3, 14.6, 1.6)} c={shade("#dd8a6a")} />
            <F d={box(-14.2, -27.4, 7.6, 5.4, 1.6)} c="#efb193" />
          </>
        )}
        {id === "hoodie" && <F d="M-10.2 -33.4Q-12.8 -39.2 -6.6 -40.6Q0 -41.6 6.6 -40.6Q12.8 -39.2 10.2 -33.4Z" c={topShade} />}

        <g transform={HEAD}>
          {id === "raincoat" && <F d="M-11.9 6C-13.2 -7.6 -7 -12.4 0 -12.4S13.2 -7.6 11.9 6L10.4 10.4Q0 12 -10.4 10.4Z" c={topShade} />}
          {id === "bear" && (
            <>
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={oval(s * 8.8, -9.6, 3.6, 3.5)} c={top} />
                  <F d={oval(s * 8.8, -9.6, 1.9, 1.8)} c="#e6c2a2" />
                </g>
              ))}
              <F d={oval(0, 0.6, 12.6, 12.2)} c={top} />
            </>
          )}

          {/* Hair behind the head: the darker nape tone. */}
          {look.hair === "short" && <F d="M-10.8 1.4C-11.5 -6.6 -6.4 -11 0 -11S11.5 -6.6 10.8 1.4L10.2 3.6Q0 5 -10.2 3.6Z" c={hairBack} />}
          {(look.hair === "ponytail" || look.hair === "bun" || look.hair === "twintails") && (
            <F d="M-10.8 1.4C-11.5 -6.6 -6.4 -11 0 -11S11.5 -6.6 10.8 1.4L10 5.6Q0 7 -10 5.6Z" c={hairBack} />
          )}
          {look.hair === "long" && (
            <F d="M-10.9 -2C-12 8 -12.2 16 -11.3 21.4Q0 23.2 11.3 21.4C12.2 16 12 8 10.9 -2Z" c={hairBack} />
          )}
          {look.hair === "bob" && (
            <>
              <F d="M-11.4 -1C-11.8 -11.6 11.8 -11.6 11.4 -1L11.6 7.6Q11.5 8.9 10.2 8.9H-10.2Q-11.5 8.9 -11.6 7.6Z" c={hair} />
              <F d="M-8 2H8V8.9H-8Z" c={hairBack} />
            </>
          )}
          {look.hair === "ponytail" && (
            <>
              <F d="M7.6 -6.8C14.4 -6.8 15.8 1.6 13.6 9.4Q12.7 12.4 10.4 14Q11.6 6.4 8.8 -0.6Z" c={hair} />
              <F d="M12.4 -2.6C13.6 2 13.2 7 10.4 14Q12.7 12.4 13.6 9.4C14.8 5 14.4 0.6 12.4 -2.6Z" c={hairBack} />
            </>
          )}
          {look.hair === "bun" && (
            <>
              <F d={oval(11.8, 3, 3.6, 3.4)} c={hair} />
              <F d="M15.2 2C15.5 5.2 13.4 7 11.2 6.4C13.4 5.9 14.8 4.4 15.2 2Z" c={hairBack} />
            </>
          )}
          {look.hair === "twintails" &&
            [-1, 1].map((s) => (
              <g key={s} transform={`scale(${s} 1)`}>
                <F d="M8.8 -1.6C14.4 -1.4 14.8 6 13.2 11.6Q12.4 13.8 10.6 15Q11.4 8.4 9.4 2.6Z" c={s === 1 ? hairShade : hair} />
              </g>
            ))}
          {look.hair === "curly" &&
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
        </g>

        {/* Legs and shoes. */}
        <Leg side={-1} color={dress ? skin : outfit.pants} skinny={dress} stripe={id === "sport" ? WHITE : undefined} />
        <Leg side={1} color={dress ? skin : outfit.pants} skinny={dress} stripe={id === "sport" ? WHITE : undefined} />
        {!dress && <F d="M-9.3 -22.4H9.3L8.9 -15.4Q4 -14.6 0 -15.6Q-4 -14.6 -8.9 -15.4Z" c={outfit.pants} />}

        {/* Arms hang loosely at the sides, just behind the body so a swing never crosses in front of it. */}
        <Arm side={-1} sleeve={outfit.sleeve} skin={skin} long={long} />
        <Arm side={1} sleeve={outfit.sleeve} skin={skin} long={long} />
        {/* Neck, then the shirt. */}
        <F d="M-2.5 -39.4V-34.6H2.5V-39.4Z" c={skinShade} />
        <F d={TORSO} c={top} />
        {id !== "plaid" && <F d={TORSO_SHADE} c={topShade} />}

        {/* Skirts and long hems hang from the waist, over the shirt. */}
        {id === "eightfold" && (
          <>
            <F d="M-9.6 -26.4Q0 -25.6 9.6 -26.4L12.4 -8.6Q0 -7.2 -12.4 -8.6Z" c={top} />
            <F d="M7.4 -26.2Q8.6 -26.3 9.6 -26.4L12.4 -8.6Q10.6 -8.3 8.8 -8.1Z" c={topShade} />
          </>
        )}
        {id === "qipao" && (
          <>
            <F d="M-9.6 -26.4Q0 -25.6 9.6 -26.4L9 -4.4Q0 -3.4 -9 -4.4Z" c={top} />
            <F d="M7.6 -26.2L9.6 -26.4L9 -4.4L7.1 -4.2Z" c={topShade} />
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

        {/* Outfit details. */}
        {POLOS.includes(id) && (
          <>
            <F d="M-0.2 -34.4V-30.6H0.2V-34.4Z" c={topShade} />
            {/* White collar, two flaps folded down from the neck. */}
            <F d="M0 -34.3L-3.4 -37Q-5.1 -36.9 -5.5 -36Q-4.2 -33.8 -2.2 -33.2Z" c={WHITE} />
            <F d="M0 -34.3L3.4 -37Q5.1 -36.9 5.5 -36Q4.2 -33.8 2.2 -33.2Z" c="#ececec" />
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
            <F d="M-3.6 -36.6Q-2 -34.2 0 -33.6Q2 -34.2 3.6 -36.6Q5.2 -36.6 5.6 -35Q3 -31.8 0 -32.2Q-3 -31.8 -5.6 -35Q-5.2 -36.6 -3.6 -36.6Z" c={WHITE} />
            <F d="M-9.6 -26.8Q0 -25.8 9.6 -26.8L9.6 -25.8Q0 -24.8 -9.6 -25.8Z" c={topShade} />
            {[-30.6, -28.2, -25.8, -23.4, -21, -18.6, -16.2, -13.8].map((y) => (
              <Dot key={y} x={0} y={y} r={0.55} c={WHITE} />
            ))}
          </>
        )}
        {id === "qipao" && (
          <>
            <F d={box(-3.5, -37.4, 7, 2.4, 1)} c="#46699a" />
            <S d="M0 -35Q2.8 -33.6 6.6 -32.6" c={WHITE} w={0.6} />
            <Dot x={3} y={-33.9} r={0.55} c={WHITE} />
            <Dot x={6} y={-32.8} r={0.55} c={WHITE} />
            <F d="M8.6 -12L9 -4.4L7.8 -4.3Z" c={skin} />
          </>
        )}
        {id === "suit" && (
          <>
            <F d="M-3.5 -36.6H3.5L0 -27.6Z" c={WHITE} />
            <F d="M-0.9 -34.8H0.9L1.3 -29.4L0 -28L-1.3 -29.4Z" c="#8a4a52" />
            <F d="M-3.5 -36.6L0 -27.4L-1.6 -27.2L-5.2 -32.6L-3.8 -33.2L-5.4 -35.2ZM3.5 -36.6L0 -27.4L1.6 -27.2L5.2 -32.6L3.8 -33.2L5.4 -35.2Z" c={topShade} />
            <Dot x={0.9} y={-25} r={0.55} c="#9aa6b6" />
            <Dot x={0.9} y={-22.6} r={0.55} c="#9aa6b6" />
            <F d="M-7.4 -31.2H-4.6V-30.4H-7.4Z" c={WHITE} />
          </>
        )}
        {id === "vest" && (
          <>
            {crew(WHITE_SHADE)}
            <F d="M-3.6 -36.6Q-8.4 -36.5 -9.4 -33.4L-9 -21.2Q-5 -20.6 -2.1 -20.6L-2.1 -31Z" c={outfit.vest ?? top} />
            <F d="M3.6 -36.6Q8.4 -36.5 9.4 -33.4L9 -21.2Q5 -20.6 2.1 -20.6L2.1 -31Z" c={shade(outfit.vest ?? top, 0.9)} />
            <F d="M-9.1 -24.4H-2.1V-23.4H-9.1ZM2.1 -24.4H9.1V-23.4H2.1Z" c={WHITE} />
            <F d={box(-6.6, -30.4, 3.2, 2.2, 0.5)} c={WHITE} />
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
        {id === "apron" && (
          <>
            {crew(WHITE_SHADE)}
            <S d="M-4.2 -32L-2.8 -36M4.2 -32L2.8 -36" c={outfit.vest ?? GOLD} w={1} />
            <F d="M-4.8 -32.2Q0 -32.6 4.8 -32.2L5.6 -27Q8.4 -25.8 8.2 -21.6L7.8 -15.6Q0 -14.4 -7.8 -15.6L-8.2 -21.6Q-8.4 -25.8 -5.6 -27Z" c={outfit.vest ?? top} />
            <F d={box(-2.7, -23.6, 5.4, 3.6, 0.8)} c={shade(outfit.vest ?? top, 0.9)} />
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
            <F d="M-3.6 -36.6L0 -33L3.6 -36.6L4.4 -33.4L1.4 -32.2L0 -33L-1.4 -32.2L-4.4 -33.4Z" c="#f6e0d6" />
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

        {id === "sport" && [-1, 1].map((s) => <S key={s} d={`M${s * 10.6} -33.4L${s * 11.8} -24.4`} c={WHITE} w={0.75} />)}
        {id === "lion" && [-1, 1].map((s) => <Dot key={s} x={s * 10.6} y={-23.6} r={1.35} c={outfit.trim ?? WHITE} />)}
        {id === "tang" && [-1, 1].map((s) => <S key={s} d={`M${s * 8.6} -24.6L${s * 12.5} -24.9`} c={outfit.trim ?? GOLD} w={1} />)}

        {/* Worn over the clothes. */}
        {has("backpack") && [-1, 1].map((s) => <S key={s} d={`M${s * 4.8} -35.6Q${s * 5.6} -30 ${s * 5.4} -25`} c="#b9694c" w={1.3} />)}
        {has("medal") && (
          <>
            <S d="M-3.4 -35.6L0 -29.2L3.4 -35.6" c={SCRUNCHIE} w={1.4} />
            <F d={oval(0, -27.4, 2.6, 2.6)} c={GOLD} />
            <path d="M0 -28.9l0.5 1 1.1 0.1-0.8 0.7 0.3 1.1-1.1-0.6-1.1 0.6 0.3-1.1-0.8-0.7 1.1-0.1z" fill="#f6dd9a" />
          </>
        )}
        {has("ecobag") && (
          <>
            <S d="M-5.6 -35.6C-1 -31 4 -26 8.4 -21.8" c="#5f9a5c" w={1.1} />
            <F d="M6.4 -22.6h7.4q0.8 0 0.7 0.8l-0.9 8.2q-0.2 1.2-1.4 1.2h-4.6q-1.2 0-1.4-1.2l-0.9-8.2q-0.1-0.8 0.7-0.8z" c="#8fbf78" />
            <F d="M12.2 -22.6h1.6q0.8 0 0.7 0.8l-0.9 8.2q-0.2 1.2-1.4 1.2h-1z" c={shade("#8fbf78")} />
            <S d="M8.4 -18l1.4 1.4 2.4-2.8" c={WHITE} w={0.8} />
          </>
        )}
        {has("scarf") && (
          <>
            <F d="M-6.4 -38.4Q0 -35.4 6.4 -38.4L6.8 -35Q0 -32 -6.8 -35Z" c={RED} />
            <F d="M1.8 -35H5.4L5.9 -27.4Q4.2 -27 2.4 -27.6Z" c={shade(RED)} />
            <F d="M2.2 -29.4H5.8V-28.6H2.2Z" c="#fbe3b4" />
          </>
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
          {/* Eyes, blush, nose and a tiny smile. */}
          {[-1, 1].map((s) => (
            <g key={s}>
              <ellipse cx={s * 6.5} cy="4.4" rx="1.85" ry="1.2" fill={BLUSH} opacity={0.85} />
              <ellipse cx={s * 4.15} cy="1.8" rx="1.02" ry="1.3" fill={INK} />
              <circle cx={s * 4.15 + 0.36} cy="1.3" r="0.36" fill="#ffffff" />
              <path d={`M${s * 3.5} -0.5Q${s * 4.15} -0.85 ${s * 4.8} -0.5`} fill="none" stroke={mix(hair, skin, 0.2)} strokeWidth="0.38" strokeLinecap="round" />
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

          {/* Hair in front. */}
          {look.hair === "bob" ? (
            <>
              <F d="M-10.7 2C-11.4 -8.8 -6 -11.4 0 -11.4S11.4 -8.8 10.7 2L9.8 -2.8Q5 -3.4 0 -3.6Q-5 -3.4 -9.8 -2.8Z" c={hair} />
              <F d="M-10.7 2L-9.8 -2.8Q-8.6 -3 -7.6 -3.1Q-9.4 -1 -10.7 2Z" c={hairShade} />
            </>
          ) : look.hair === "curly" ? (
            <>
              <F d="M-9.8 2C-10.8 -8 -6 -11.4 0 -11.4S10.8 -8 9.8 2C9.2 -2 7.6 -3.6 5 -3.6C2 -3.6 1 -5.4 -1 -5.4C-4 -5.4 -7.6 -3.6 -9.8 2Z" c={hair} />
              {[200, 228, 256, 284, 312, 340].map((a) => (
                <F key={a} d={oval(n2(Math.cos((a * Math.PI) / 180) * 9.2), n2(-2.4 + Math.sin((a * Math.PI) / 180) * 8.8), 3.1, 3)} c={hair} />
              ))}
              {[
                [-4.8, -4.4],
                [0, -5.6],
                [4.6, -4.6],
              ].map(([x, y]) => (
                <F key={x} d={oval(x, y, 2.2, 2.1)} c={hair} />
              ))}
            </>
          ) : (
            <>
              <F d={FRINGE} c={hair} />
              {/* The centre part. */}
              {!hat && <S d="M0 -6.3Q0.5 -9 1.4 -11" c={partLine} w={0.45} />}
            </>
          )}
          {look.hair === "long" &&
            [-1, 1].map((s) => (
              <F
                key={s}
                d={`M${s * 8} -3.2C${s * 11.2} -1.6 ${s * 11.6} 6 ${s * 11.4} 12C${s * 11.3} 15.6 ${s * 10.8} 18 ${s * 9.6} 19.6C${s * 8.8} 16 ${s * 8.5} 12 ${s * 9} 6.4C${s * 9.3} 3 ${s * 9.2} 0 ${s * 8} -3.2Z`}
                c={s === 1 ? hairShade : hair}
              />
            ))}
          {look.hair === "bun" && (
            <Scrunchie x={10.2} y={-0.2} />
          )}
          {look.hair === "ponytail" && (
            <Scrunchie x={9.6} y={-5.2} />
          )}
          {look.hair === "twintails" && [-1, 1].map((s) => <Dot key={s} x={s * 10} y={0.2} r={1.5} c={CORAL} />)}

          {/* Hats and hair pieces. */}
          {has("strawhat") && (
            <>
              <F d={oval(0, -6.6, 15.6, 3.5)} c="#e8cd94" />
              <F d="M-15.4 -6C-12 -3.4 12 -3.4 15.4 -6Q15.2 -3.6 0 -3.1Q-15.2 -3.6 -15.4 -6Z" c={shade("#e8cd94", 0.9)} />
              <F d="M-7.8 -6.8C-8 -15.4 8 -15.6 7.9 -6.8Q0 -5.8 -7.8 -6.8Z" c="#f1dba8" />
              <F d="M-7.85 -9.4Q0 -8 7.85 -9.4L7.9 -7.2Q0 -5.8 -7.85 -7.2Z" c={CORAL} />
            </>
          )}
          {has("beanie") && (
            <>
              <F d="M-10.3 -3.6C-10.5 -16 10.4 -15.8 10.3 -3.6Z" c={CORAL} />
              <S d="M-5 -6l-0.6-6M0 -6v-7M5 -6l0.6-6" c={shade(CORAL)} w={0.6} />
              <F d={box(-10.8, -6.4, 21.6, 3.8, 1.8)} c={WHITE} />
              <F d={box(-10.8, -4, 21.6, 1.4, 0.7)} c={WHITE_SHADE} />
              <F d={oval(0, -14.4, 2.5, 2.4)} c={WHITE} />
            </>
          )}
          {has("flower") && (
            <g transform="translate(-7 -7.4)">
              {[0, 72, 144, 216, 288].map((a) => (
                <Dot key={a} x={n2(Math.cos((a * Math.PI) / 180) * 1.9)} y={n2(Math.sin((a * Math.PI) / 180) * 1.9)} r={1.6} c="#ee9aa3" />
              ))}
              <Dot x={0} y={0} r={1.1} c={GOLD} />
            </g>
          )}
          {has("hairclip") && (
            <g transform="rotate(-24 6 -6.4)">
              <F d={box(3.4, -7.3, 5.6, 1.8, 0.9)} c={GOLD} />
              <Dot x={4.4} y={-6.4} r={1.15} c="#ee9aa3" />
            </g>
          )}
          {has("earmuffs") && (
            <>
              <S d="M-9.6 0C-10.4 -15.4 10.4 -15.4 9.6 0" c={CORAL} w={1.5} />
              {[-1, 1].map((s) => (
                <g key={s}>
                  <F d={oval(s * 9.9, 1.4, 3.5, 3.5)} c={WHITE} />
                  <F d={oval(s * 9.9, 1.4, 1.7, 1.7)} c="#f3c4c2" />
                </g>
              ))}
            </>
          )}
          {has("chefhat") && (
            <g transform="translate(0 2.4)">
              <F d="M-7 -9.8L-7.4 -11.8C-11.6 -13 -9.6 -19.4 -4.4 -17.4C-3.2 -21.6 3.4 -21.6 4.6 -17.4C9.8 -19.2 11.4 -12.8 7.4 -11.8L7 -9.8Z" c={WHITE} />
              <F d="M4.6 -17.4C9.8 -19.2 11.4 -12.8 7.4 -11.8L7 -9.8H4.2C5.4 -12 5.6 -15 4.6 -17.4Z" c="#ebebeb" />
              <F d={box(-9.2, -10.4, 18.4, 4.2, 1.4)} c="#e4e4e4" />
            </g>
          )}
          {has("lionhat") && (
            <>
              {[-1, 1].map((s) => (
                <F key={s} d={`M${s * 5.4} -9.6l${s * 4.6}-4.6 0.4 5.6z`} c={RED} />
              ))}
              <F d="M-10.7 -1.6C-10.8 -15.4 10.8 -15.4 10.7 -1.6Z" c={RED} />
              <F d="M-10.7 -3.2H10.7V-1.6H-10.7Z" c={GOLD} />
              {[-9.2, -6.1, -3.05, 0, 3.05, 6.1, 9.2].map((x) => (
                <Dot key={x} x={x} y={-1.2} r={1.55} c="#fbe3b4" />
              ))}
              {[-3.6, 3.6].map((x) => (
                <g key={x}>
                  <Dot x={x} y={-7.6} r={2.2} c={WHITE} />
                  <Dot x={x} y={-7.3} r={1.1} c={INK} />
                </g>
              ))}
              <Dot x={0} y={-11.4} r={1.3} c={GOLD} />
            </>
          )}
        </g>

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
