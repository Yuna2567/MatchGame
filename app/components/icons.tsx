import { createContext, useContext, type FC, type ReactNode } from "react";

export type TileType =
  | "bamboo_tube"
  | "praying_hands"
  | "lotus_flower"
  | "coin"
  | "lotus_leaf"
  | "buddha"
  | "bamboo"
  | "goat"
  | "zongzi"
  | "ripple"
  | "heart"
  | "scroll"
  | "gift"
  | "book"
  | "sunrise";

export interface TileDef {
  id: TileType;
  name: string;
  /** One unique character, shown on the tile in "mono" mode. */
  mark: string;
}

type IconProps = { className?: string };

// "soft": palette picked to stay distinguishable under simulated protan /
// deutan / tritan vision. "mono": a single dark color plus a text label on
// each tile, so nothing depends on color at all.
export type ColorMode = "normal" | "soft" | "mono";

export const COLOR_MODES: { id: ColorMode; name: string; description: string }[] = [
  { id: "normal", name: "一般", description: "原本的繽紛配色" },
  { id: "soft", name: "色弱友善", description: "換成較容易分辨的配色" },
  { id: "mono", name: "色盲友善", description: "單一深色加上文字標示，不靠顏色辨認" },
];

export const ColorModeContext = createContext<ColorMode>("normal");

/** The older line-icon files in /public/icons (no longer used by the tiles). */
export function iconSrc(type: TileType, mode: ColorMode) {
  return mode === "normal" ? `/icons/${type}.svg` : `/icons/${mode}/${type}.svg`;
}

export const TILE_DEFS: TileDef[] = [
  { id: "bamboo_tube", name: "笑口常開", mark: "笑" },
  { id: "praying_hands", name: "愛心傳遞", mark: "愛" },
  { id: "lotus_flower", name: "圓滿如意", mark: "圓" },
  { id: "coin", name: "招財進寶", mark: "財" },
  { id: "lotus_leaf", name: "欣欣向榮", mark: "欣" },
  { id: "buddha", name: "闔家平安", mark: "家" },
  { id: "bamboo", name: "薪傳相承", mark: "傳" },
  { id: "goat", name: "平步青雲", mark: "雲" },
  { id: "zongzi", name: "滿載而歸", mark: "滿" },
  { id: "ripple", name: "平安健康", mark: "安" },
  { id: "heart", name: "喜訊傳揚", mark: "喜" },
  { id: "scroll", name: "留住美好", mark: "留" },
  { id: "gift", name: "璀璨奪目", mark: "璀" },
  { id: "book", name: "好運連年", mark: "運" },
  { id: "sunrise", name: "花團錦簇", mark: "花" },
];

/*
 * Flat illustrations, drawn on a 64×64 grid. Every hue comes in three tones
 * (base, shade, light); light falls from the top left, so shade sits on the
 * right / underside. No dark outlines. Each tile has its own silhouette AND
 * its own main hue, so pairs stay easy to spot at small sizes.
 */
type Tones = readonly [base: string, shade: string, light: string];

interface Neutrals {
  skin: string;
  skinS: string;
  hair: string;
  grey: string;
  cloth: string;
  paper: string;
  paperS: string;
  metal: string;
  metalS: string;
  blush: string;
}

interface Pal {
  m: Tones;
  a: Tones;
  n: Neutrals;
}

const NEUTRALS: Record<ColorMode, Neutrals> = {
  normal: {
    skin: "#f9dec4",
    skinS: "#efc6a6",
    hair: "#303c44",
    grey: "#d9dde2",
    cloth: "#3c6081",
    paper: "#fffff3",
    paperS: "#f1ead6",
    metal: "#d5dce3",
    metalS: "#a9b6c3",
    blush: "#f1a7a5",
  },
  soft: {
    skin: "#f9dec4",
    skinS: "#e9c19f",
    hair: "#262626",
    grey: "#d9d9d9",
    cloth: "#1f3f73",
    paper: "#ffffff",
    paperS: "#e8eef3",
    metal: "#d3d9df",
    metalS: "#9aa5b1",
    blush: "#f0a6a0",
  },
  mono: {
    skin: "#ececec",
    skinS: "#cfcfcf",
    hair: "#2a2d33",
    grey: "#d6d8db",
    cloth: "#4b5260",
    paper: "#ffffff",
    paperS: "#e4e6ea",
    metal: "#c4c9d0",
    metalS: "#8c929b",
    blush: "#d4d4d4",
  },
};

// Main hue (m) and accent hue (a) for each tile, per colour mode.
const TONES: Record<Exclude<ColorMode, "mono">, Record<TileType, { m: Tones; a: Tones }>> = {
  normal: {
    bamboo_tube: { m: ["#f6cd5a", "#e6b13f", "#fbe7a6"], a: ["#e2777a", "#c95f66", "#f3aaa9"] },
    praying_hands: { m: ["#ee8fa7", "#d8718c", "#f9c6d2"], a: ["#4877af", "#3c6081", "#8fb2d9"] },
    lotus_flower: { m: ["#86c3e6", "#62a8d2", "#c3e3f3"], a: ["#a9d58f", "#8cbf73", "#d2eac0"] },
    coin: { m: ["#d6ad80", "#bd9065", "#ecd3b6"], a: ["#f5cf62", "#dcae40", "#fbe8a8"] },
    lotus_leaf: { m: ["#86bd6c", "#669f50", "#e3f0d6"], a: ["#86bd6c", "#669f50", "#c4e0b0"] },
    buddha: { m: ["#dd7b7c", "#c3605f", "#f7d3cf"], a: ["#4877af", "#3c6081", "#8fb2d9"] },
    bamboo: { m: ["#9b8fd6", "#7d70bf", "#cdc6ef"], a: ["#4877af", "#3c6081", "#8fb2d9"] },
    goat: { m: ["#f19a5e", "#dc7c42", "#fcd690"], a: ["#d9585f", "#bf4650", "#f2a0a0"] },
    zongzi: { m: ["#4f7fb6", "#3c6081", "#9dbde0"], a: ["#9dbde0", "#7fa3cc", "#d4e3f2"] },
    ripple: { m: ["#7fcfb5", "#5db69a", "#c6ecdd"], a: ["#e2777a", "#c95f66", "#f3aaa9"] },
    heart: { m: ["#c07fc4", "#a362aa", "#e8c8ea"], a: ["#ee8fa7", "#d8718c", "#f9c6d2"] },
    scroll: { m: ["#8ea3ba", "#71879f", "#d0dae6"], a: ["#a9d58f", "#8cbf73", "#d2eac0"] },
    gift: { m: ["#4fc0cf", "#32a2b2", "#aae4eb"], a: ["#e2777a", "#c95f66", "#f6cd5a"] },
    book: { m: ["#45a7a4", "#2f8b89", "#a8dcd8"], a: ["#e2777a", "#c95f66", "#fbe7a6"] },
    sunrise: { m: ["#b9cf63", "#9bb447", "#e3eeb3"], a: ["#ee8f8f", "#d9707a", "#f8cd5e"] },
  },
  soft: {
    bamboo_tube: { m: ["#f2d33a", "#d4b21c", "#f9ea9a"], a: ["#d55e00", "#b04c00", "#f4b98a"] },
    praying_hands: { m: ["#cc79a7", "#ad5b8a", "#ebc1d8"], a: ["#1f3f73", "#142c55", "#8aa3c9"] },
    lotus_flower: { m: ["#56b4e9", "#3396cf", "#addbf5"], a: ["#f2d33a", "#d4b21c", "#f9ea9a"] },
    coin: { m: ["#a8743a", "#8a5b26", "#d9b285"], a: ["#f2c94c", "#d4a92b", "#f9e39b"] },
    lotus_leaf: { m: ["#109e73", "#007a58", "#c4e8db"], a: ["#109e73", "#007a58", "#7cc9ad"] },
    buddha: { m: ["#d55e00", "#b04c00", "#f6c6a6"], a: ["#1f3f73", "#142c55", "#8aa3c9"] },
    bamboo: { m: ["#0072b2", "#005a8c", "#8cc4e6"], a: ["#262626", "#111111", "#8a8a8a"] },
    goat: { m: ["#e69f00", "#c48500", "#f8dc96"], a: ["#7b4fa0", "#613a85", "#c9b3de"] },
    zongzi: { m: ["#1f3f73", "#142c55", "#8aa3c9"], a: ["#8aa3c9", "#6c88b3", "#cbd7ea"] },
    ripple: { m: ["#9aa5b1", "#7a8591", "#d6dce2"], a: ["#d55e00", "#b04c00", "#f4b98a"] },
    heart: { m: ["#7b4fa0", "#613a85", "#cdb9e0"], a: ["#cc79a7", "#ad5b8a", "#ebc1d8"] },
    scroll: { m: ["#5f7a94", "#486178", "#bccbd9"], a: ["#109e73", "#007a58", "#7cc9ad"] },
    gift: { m: ["#38c3d6", "#1ea4b8", "#a8e6ef"], a: ["#d55e00", "#b04c00", "#f2d33a"] },
    book: { m: ["#3d3d3d", "#232323", "#ababab"], a: ["#e69f00", "#c48500", "#f9ea9a"] },
    sunrise: { m: ["#cbc35a", "#aaa23e", "#ece7a8"], a: ["#d55e00", "#b04c00", "#f2d33a"] },
  },
};

const MONO: { m: Tones; a: Tones } = {
  m: ["#959ca7", "#6b7280", "#d3d7dc"],
  a: ["#3a3f47", "#24282e", "#9aa0a8"],
};

const pal = (type: TileType, mode: ColorMode): Pal => ({
  ...(mode === "mono" ? MONO : TONES[mode][type]),
  n: NEUTRALS[mode],
});

/* ---------- small shared shapes ---------- */

/** Thin crescent along the lower-right edge of a circle: its shaded side. */
function crescent(cx: number, cy: number, r: number, k = 1.35) {
  const a1 = (-55 * Math.PI) / 180;
  const a2 = (145 * Math.PI) / 180;
  const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(a1)} A${r} ${r} 0 0 1 ${p(a2)} A${r * k} ${r * k} 0 0 0 ${p(a1)}Z`;
}

const HEART =
  "M0 .95C-.55 .55-1 .2-1-.25C-1-.62-.72-.86-.45-.86C-.22-.86-.06-.72 0-.55C.06-.72.22-.86.45-.86C.72-.86 1-.62 1-.25C1 .2.55 .55 0 .95Z";
const HEART_SHADE = "M0 .95C.55 .55 1 .2 1-.25C1-.47.93-.63.8-.74C.84-.2.5 .38 0 .68Z";

function Heart({ x, y, s, t }: { x: number; y: number; s: number; t: Tones }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={HEART} fill={t[0]} />
      <path d={HEART_SHADE} fill={t[1]} />
      <ellipse cx={-0.5} cy={-0.42} rx={0.22} ry={0.13} transform="rotate(-38 -.5 -.42)" fill={t[2]} />
    </g>
  );
}

/** Four-point sparkle, like the accents on the site's cards. */
function Sparkle({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const q = r * 0.28;
  return (
    <path
      d={`M${x} ${y - r}Q${x + q} ${y - q} ${x + r} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - r} ${y}Q${x - q} ${y - q} ${x} ${y - r}Z`}
      fill={fill}
    />
  );
}

/** A head with dot eyes and a hair cap; `bun` adds a small bun on one side. */
function Head({ x, y, r, p, bun = 0, hair }: { x: number; y: number; r: number; p: Pal; bun?: -1 | 0 | 1; hair?: string }) {
  const h = hair ?? p.n.hair;
  return (
    <g>
      {bun !== 0 && <circle cx={x + bun * r * 0.95} cy={y - r * 0.55} r={r * 0.42} fill={h} />}
      <circle cx={x} cy={y} r={r} fill={p.n.skin} />
      <path
        d={`M${x - r} ${y + r * 0.05}A${r} ${r} 0 0 1 ${x + r} ${y + r * 0.05}C${x + r * 0.5} ${y - r * 0.45} ${x - r * 0.3} ${y - r * 0.55} ${x - r} ${y + r * 0.05}Z`}
        fill={h}
      />
      <circle cx={x - r * 0.36} cy={y + r * 0.28} r={r * 0.11} fill={p.n.hair} />
      <circle cx={x + r * 0.36} cy={y + r * 0.28} r={r * 0.11} fill={p.n.hair} />
      <ellipse cx={x - r * 0.58} cy={y + r * 0.55} rx={r * 0.18} ry={r * 0.11} fill={p.n.blush} />
      <ellipse cx={x + r * 0.58} cy={y + r * 0.55} rx={r * 0.18} ry={r * 0.11} fill={p.n.blush} />
    </g>
  );
}

/* ---------- the fifteen tile pictures ---------- */

const DRAW: Record<TileType, (p: Pal) => ReactNode> = {
  // 笑口常開: a laughing round face with a little heart.
  bamboo_tube: ({ m, a, n }) => (
    <>
      <circle cx={30} cy={35} r={22} fill={m[0]} />
      <path d={crescent(30, 35, 22)} fill={m[1]} />
      <ellipse cx={19} cy={23} rx={6} ry={3.2} transform="rotate(-38 19 23)" fill={m[2]} />
      <path d="M20 31.5q3-3.5 6 0M34 31.5q3-3.5 6 0" stroke={n.hair} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <ellipse cx={17.5} cy={39} rx={3.6} ry={2.2} fill={a[2]} />
      <ellipse cx={42.5} cy={39} rx={3.6} ry={2.2} fill={a[2]} />
      <path d="M22.5 39.5q7.5 2 15 0q-1 9.5-7.5 9.5t-7.5-9.5z" fill={a[1]} />
      <path d="M25.5 46q4.5-3 9 0q-2 3-4.5 3t-4.5-3z" fill={a[0]} />
      <Heart x={51} y={14} s={7.5} t={a} />
    </>
  ),

  // 愛心傳遞: an open hand holding up a heart.
  praying_hands: ({ m, a, n }) => (
    <>
      <Heart x={34} y={21} s={14} t={m} />
      <Sparkle x={53} y={10} r={3.5} fill={m[1]} />
      <rect x={3} y={39} width={12} height={18} rx={3.5} fill={a[0]} />
      <rect x={11} y={39} width={4} height={18} fill={a[1]} />
      <path d="M14 41h18c5 0 7-2 10-5l6-6c2.8-2.8 7 .2 4.8 3.6l-7.6 11.4c-3.2 4.8-7.6 8-14.2 8H14z" fill={n.skin} />
      <path d="M14 50h19c6 0 9.5-2.6 12.6-7l7-10.5c.6 1 .6 2.2-.2 3.5l-7.6 11.4C41.6 52.2 37.2 55 30.6 55H14z" fill={n.skinS} />
      <path d="M22.5 41.5c.8-4.6 4.6-7.4 9.4-7c2.8.2 3.6 3 1.4 4.6c-2 1.4-4.6 2-7 2.4z" fill={n.skin} />
      <path d="M33.3 39.1c-2 1.4-4.6 2-7 2.4l-3.8 0c2.2-.4 6.6-1 9.4-2.8c1-.6 1.6-1.6 1.6-2.6c.8.8.8 2.2-.2 3z" fill={n.skinS} />
      <path d="M17 44.5h10" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
    </>
  ),

  // 圓滿如意: a desk globe.
  lotus_flower: ({ m, a, n }) => (
    <>
      <path d="M10.5 26a21 21 0 0 0 33 25" stroke={n.metalS} strokeWidth={3.2} strokeLinecap="round" fill="none" />
      <rect x={28.5} y={50} width={5} height={7} fill={n.metalS} />
      <ellipse cx={31} cy={58.5} rx={11} ry={3} fill={n.metalS} />
      <ellipse cx={29} cy={57.6} rx={7} ry={1.2} fill={n.metal} />
      <circle cx={30} cy={30} r={19} fill={m[0]} />
      <path d="M15.5 21.5c4-4.5 11-4 12.5.5c1 3-1.8 4.2-1 7.2c1 3.4-3 6.6-6.6 4.6c-3.6-2-6.6-7.6-4.9-12.3z" fill={a[0]} />
      <path d="M32 33.5c3.4-2.4 9-1.6 10.4 1.8c1.3 3.4-1 8-5.6 9.2c-3.6 1-6-1.6-5.3-5.2z" fill={a[0]} />
      <path d="M33 13.5c3.6-1.2 7.6 0 9.2 2.8c-2.6 1.4-6.6 1-9.2-2.8z" fill={a[0]} />
      <path d={crescent(30, 30, 19)} fill={m[1]} opacity={0.85} />
      <ellipse cx={20.5} cy={19} rx={5} ry={2.6} transform="rotate(-40 20.5 19)" fill={m[2]} />
    </>
  ),

  // 招財進寶: a money pouch with an old round coin.
  coin: ({ m, a }) => (
    <>
      <path d="M22.5 24C11 31 7.5 45 11.5 52c3 5.5 10 7 20.5 7s17.5-1.5 20.5-7c4-7 .5-21-11-28z" fill={m[0]} />
      <path d="M41.5 24c11.5 7 15 21 11 28c-3 5.5-10 7-18.5 7c7-3 11.5-8.5 11.5-17c0-7.5-2-13.5-7-18z" fill={m[1]} />
      <path d="M24 24l-5.5-12c4 2.4 8.5-1.6 13.5.4c5-2 9.5 2 13.5-.4L40 24z" fill={m[0]} />
      <path d="M33 12.4c4.5-1.4 8.6 1.6 12.5-.4L40 24h-5z" fill={m[1]} />
      <rect x={20.5} y={21.5} width={23} height={5} rx={2.5} fill={a[1]} />
      <ellipse cx={18.5} cy={38} rx={2.8} ry={6.5} transform="rotate(18 18.5 38)" fill={m[2]} />
      <circle cx={41} cy={47} r={10} fill={a[0]} />
      <path d={crescent(41, 47, 10, 1.45)} fill={a[1]} />
      <circle cx={41} cy={47} r={6.8} fill="none" stroke={a[1]} strokeWidth={1.3} />
      <rect x={38.2} y={44.2} width={5.6} height={5.6} rx={1.2} fill={m[1]} />
      <path d="M34.5 43.5a7.5 7.5 0 0 1 4-4.2" stroke={a[2]} strokeWidth={2} strokeLinecap="round" fill="none" />
    </>
  ),

  // 欣欣向榮: a leafy sprig growing upward.
  lotus_leaf: ({ m }) => {
    const leaves: [number, number, number, number][] = [
      [30.6, 47, -62, 1],
      [30.8, 45, 58, 1],
      [32.4, 36, -55, 0.95],
      [32.8, 34, 60, 0.95],
      [34.6, 25, -48, 0.85],
      [35.2, 23, 52, 0.85],
      [36.8, 14, 12, 0.85],
    ];
    return (
      <>
        <rect x={5} y={5} width={54} height={54} rx={15} fill={m[2]} />
        <ellipse cx={32} cy={56} rx={14} ry={2.6} fill={m[1]} opacity={0.25} />
        <path d="M30 56C30 44 32 30 37 13" stroke={m[1]} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        {leaves.map(([x, y, r, s]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
            <path d="M0 0C-5.6-4-5.6-12.5 0-17C5.6-12.5 5.6-4 0 0Z" fill={m[0]} />
            <path d="M0 0C5.6-4 5.6-12.5 0-17Z" fill={m[1]} />
            <path d="M-2.2-5.5C-3-8.5-2.6-11-1.2-13" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.1} strokeLinecap="round" fill="none" />
          </g>
        ))}
      </>
    );
  },

  // 闔家平安: a house with the family in the doorway.
  buddha: ({ m, a, n }) => (
    <>
      <rect x={41} y={13} width={6} height={11} rx={1.2} fill={m[1]} />
      <rect x={13} y={28} width={38} height={30} rx={3} fill={n.paper} />
      <path d="M42 28h6a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3h-6z" fill={n.paperS} />
      <path d="M7 31L30 11c1.2-1 2.8-1 4 0L57 31c1.5 1.3.5 3.5-1.4 3.5H8.4c-1.9 0-2.9-2.2-1.4-3.5z" fill={m[0]} />
      <path d="M32 10.25c.7 0 1.4.25 2 .75L57 31c1.5 1.3.5 3.5-1.4 3.5H32z" fill={m[1]} />
      <path d="M12.5 29.5L29.5 14.5" stroke={m[2]} strokeWidth={2} strokeLinecap="round" />
      <path d="M18.5 58V45.5a13.5 9.5 0 0 1 27 0V58z" fill={m[2]} />
      <path d="M19.5 58v-4.5a6.5 6.5 0 0 1 13 0V58z" fill={a[0]} />
      <path d="M31.5 58v-4.5a6.5 6.5 0 0 1 13 0V58z" fill={a[1]} />
      <Head x={26} y={43} r={4.4} p={{ m, a, n }} />
      <Head x={38} y={43} r={4.4} p={{ m, a, n }} bun={1} />
      <path d="M27.5 58v-2.5a4.5 4.5 0 0 1 9 0V58z" fill={a[2]} />
      <Head x={32} y={50} r={3.3} p={{ m, a, n }} />
    </>
  ),

  // 薪傳相承: an elder and a child, hand in hand.
  bamboo: ({ m, a, n }) => {
    const p = { m, a, n };
    return (
      <>
        <ellipse cx={33} cy={59} rx={24} ry={2.4} fill={m[1]} opacity={0.22} />
        <path d="M15 42h14v13.5a2.5 2.5 0 0 1-2.5 2.5h-9a2.5 2.5 0 0 1-2.5-2.5z" fill={a[0]} />
        <path d="M23 42h6v13.5a2.5 2.5 0 0 1-2.5 2.5H23z" fill={a[1]} />
        <path d="M12 43v-8c0-6.5 4-10 10-10s10 3.5 10 10v8z" fill={m[0]} />
        <path d="M24.5 25.3c4.8 1 7.5 4.4 7.5 9.7v8h-5v-8c0-4.2-.9-7.6-2.5-9.7z" fill={m[1]} />
        <path d="M30 36c3 3.5 5 5.5 8 6.5" stroke={n.skinS} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Head x={22} y={16} r={7} p={p} bun={-1} hair={n.metalS} />
        <path d="M38 49h11v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" fill={a[0]} />
        <path d="M44 49h5v7a2 2 0 0 1-2 2h-3z" fill={a[1]} />
        <path d="M35.5 50v-4.5c0-5 3-7.5 8-7.5s8 2.5 8 7.5V50z" fill={m[2]} />
        <path d="M45.5 38.2c3.6.8 6 3.2 6 7.3V50h-3.6v-4.5c0-3-.9-5.6-2.4-7.3z" fill={m[0]} opacity={0.55} />
        <Head x={43.5} y={31} r={5.6} p={p} bun={1} />
      </>
    );
  },

  // 平步青雲: a warm flame with a heart at its heart.
  goat: ({ m, a, n }) => (
    <>
      <path d="M32 60C18 60 10 50.5 10 39.5C10 27.5 20 20 22.5 8C28.5 13.5 30.5 19.5 29.5 25.5C33.5 21.5 35.5 16 34.5 9.5C46.5 17.5 54 28 54 40.5C54 51.5 46 60 32 60Z" fill={m[0]} />
      <path d="M34.5 9.5C46.5 17.5 54 28 54 40.5C54 51.5 46 60 32 60C42 57 47.5 50.5 47.5 41.5C47.5 31.5 42 22.5 34.5 9.5Z" fill={m[1]} />
      <path d="M32 56C24 56 19 50 19 43C19 36 25 33 27 27C30 31 31 34 30.5 38C34 35 36 31.5 36 28C42 33 45 38 45 44C45 51 40 56 32 56Z" fill={m[2]} />
      <path d="M16.5 36c.5-5 3.5-9 6-12.5" stroke={n.paper} strokeOpacity={0.6} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Heart x={32} y={45} s={6.5} t={a} />
    </>
  ),

  // 滿載而歸: two friends reading a big open book together.
  zongzi: ({ m, a, n }) => {
    const p = { m, a, n };
    return (
      <>
        <path d="M16 34v-3a6 6 0 0 1 12 0v3zM36 34v-3a6 6 0 0 1 12 0v3z" fill={a[0]} />
        <Head x={22} y={21} r={7.5} p={p} />
        <Head x={42} y={21} r={7.5} p={p} bun={1} />
        <path d="M3 34c9.5-3 19-3 29 1c10-4 19.5-4 29-1v23c-9.5-3-19-3-29 1c-10-4-19.5-4-29-1z" fill={m[0]} />
        <path d="M32 35c10-4 19.5-4 29-1v23c-9.5-3-19-3-29 1z" fill={m[1]} />
        <path d="M6.5 32c8.5-3 17-2.2 25.5 2v20.5c-8.5-4-17-4.8-25.5-2z" fill={n.paper} />
        <path d="M32 34c8.5-4.2 17-5 25.5-2v20.5c-8.5-2.8-17-2-25.5 2z" fill={n.paperS} />
        <path d="M11 38.5c5-1.4 10-1 15 .8M11 43.5c5-1.4 10-1 15 .8M11 48.5c3.5-1 7-.9 10 0M38 39.3c5-1.8 10-2.2 15-.8M38 44.3c5-1.8 10-2.2 15-.8M38 49.3c3.5-1.3 7-1.6 10-1" stroke={m[2]} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        <circle cx={5.5} cy={44} r={3.2} fill={n.skin} />
        <circle cx={58.5} cy={44} r={3.2} fill={n.skinS} />
      </>
    );
  },

  // 平安健康: a first-aid box with a heart on the lid.
  ripple: ({ m, a, n }) => (
    <>
      <path d="M23.5 19v-4.5a3.5 3.5 0 0 1 3.5-3.5h10a3.5 3.5 0 0 1 3.5 3.5V19" stroke={m[1]} strokeWidth={4} fill="none" />
      <rect x={7} y={18} width={50} height={39} rx={8} fill={m[0]} />
      <path d="M7 47h50v2a8 8 0 0 1-8 8H15a8 8 0 0 1-8-8z" fill={m[1]} />
      <rect x={7} y={26} width={50} height={2.6} fill={m[1]} />
      <rect x={12} y={21} width={15} height={2.4} rx={1.2} fill={m[2]} />
      <rect x={14} y={27} width={6} height={3.5} rx={1} fill={n.metalS} />
      <rect x={44} y={27} width={6} height={3.5} rx={1} fill={n.metalS} />
      <circle cx={32} cy={39} r={9.5} fill={n.paper} />
      <path d="M41.2 41.5a9.5 9.5 0 0 1-15.8 4.3a11 11 0 0 0 15.8-4.3z" fill={n.paperS} />
      <Heart x={32} y={38.8} s={5.4} t={a} />
    </>
  ),

  // 喜訊傳揚: someone on screen sharing good news.
  heart: ({ m, a, n }) => {
    const p = { m, a, n };
    return (
      <>
        <rect x={28} y={47} width={8} height={7} fill={m[1]} />
        <rect x={19} y={53} width={26} height={4.5} rx={2.25} fill={m[0]} />
        <rect x={7} y={14} width={44} height={36} rx={7} fill={m[0]} />
        <path d="M7 42h44v1a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7z" fill={m[1]} />
        <rect x={11} y={18} width={36} height={25} rx={3.5} fill={n.paper} />
        <path d="M18.5 43v-3.5a10.5 9 0 0 1 21 0V43z" fill={m[2]} />
        <Head x={29} y={29} r={6} p={p} />
        <rect x={10} y={15.5} width={10} height={1.8} rx={0.9} fill={m[2]} />
        <path d="M50 23a8 8 0 0 0 4-6M53.5 26a12 12 0 0 0 6-9" stroke={m[2]} strokeWidth={2} strokeLinecap="round" fill="none" />
        <Heart x={51} y={11.5} s={7} t={a} />
      </>
    );
  },

  // 留住美好: a little street of buildings and a passer-by.
  scroll: ({ m, a, n }) => {
    const p = { m, a, n };
    return (
      <>
        <rect x={13} y={6} width={16} height={5} rx={1.5} fill={m[1]} />
        <rect x={9} y={10} width={24} height={48} rx={3} fill={m[0]} />
        <path d="M27 10h3a3 3 0 0 1 3 3v42a3 3 0 0 1-3 3h-3z" fill={m[1]} />
        {[15, 23, 31, 39].flatMap((y) =>
          [13, 20].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width={4.5} height={5} rx={1} fill={m[2]} />)
        )}
        <rect x={33} y={26} width={17} height={32} rx={3} fill={m[2]} />
        <path d="M45 26h2a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3h-2z" fill={m[0]} opacity={0.45} />
        <rect x={36} y={31} width={4.5} height={5} rx={1} fill={n.paper} />
        <rect x={42} y={31} width={4.5} height={5} rx={1} fill={n.paper} />
        <rect x={36} y={39} width={4.5} height={5} rx={1} fill={n.paper} />
        <rect x={42} y={39} width={4.5} height={5} rx={1} fill={n.paper} />
        <rect x={38} y={48} width={7} height={10} rx={2} fill={m[1]} />
        <circle cx={14} cy={52} r={5} fill={a[0]} />
        <circle cx={16} cy={50} r={3} fill={a[2]} />
        <path d="M51 58v-5.5a5.5 5.5 0 0 1 11 0V58z" fill={n.cloth} />
        <Head x={56.5} y={42.5} r={4.2} p={p} bun={1} />
        <rect x={4} y={57} width={57} height={3} rx={1.5} fill={m[1]} opacity={0.5} />
      </>
    );
  },

  // 璀璨奪目: a syringe, with a little sparkle.
  gift: ({ m, a, n }) => (
    <>
      <g transform="rotate(-45 32 32)">
        <rect x={46} y={31} width={15} height={2} rx={1} fill={n.metalS} />
        <rect x={42} y={28.5} width={6} height={7} rx={1.5} fill={n.metal} />
        <rect x={5} y={30} width={13} height={4} fill={n.metal} />
        <rect x={2} y={23.5} width={5} height={17} rx={2.5} fill={m[1]} />
        <rect x={14} y={20} width={3.5} height={24} rx={1.75} fill={n.metalS} />
        <rect x={16} y={24} width={28} height={16} rx={4} fill={n.paper} />
        <path d="M16 35h28v1a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill={n.paperS} />
        <rect x={27} y={27} width={15.5} height={10} rx={2.2} fill={m[0]} />
        <path d="M27 33.5h15.5v1.3a2.2 2.2 0 0 1-2.2 2.2h-11.1a2.2 2.2 0 0 1-2.2-2.2z" fill={m[1]} />
        <path d="M23 24v4M28 24v3M33 24v4M38 24v3" stroke={m[1]} strokeWidth={1.4} strokeLinecap="round" />
        <rect x={19} y={27} width={6} height={2} rx={1} fill={m[2]} />
      </g>
      <Sparkle x={50} y={14} r={6} fill={a[0]} />
      <Sparkle x={58} y={25} r={3} fill={a[2]} />
    </>
  ),

  // 好運連年: a tram coming down the line, a heart in its window.
  book: ({ m, a, n }) => (
    <>
      <path d="M25 12.5l7-6.5l7 6.5" stroke={n.metalS} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M17 51l-5 7.5M47 51l5 7.5" stroke={n.metalS} strokeWidth={3} strokeLinecap="round" />
      <rect x={6} y={57.5} width={52} height={2.6} rx={1.3} fill={n.metal} />
      <rect x={11} y={12} width={42} height={41} rx={10} fill={m[0]} />
      <path d="M11 40h42v3a10 10 0 0 1-10 10H21a10 10 0 0 1-10-10z" fill={m[1]} />
      <path d="M46 12.6A10 10 0 0 1 53 22v18h-4V20c0-3.5-1.2-6-3-7.4z" fill={m[1]} opacity={0.6} />
      <rect x={16} y={17.5} width={32} height={16} rx={4.5} fill={n.paper} />
      <path d="M18 31l9-11.5h4L22 31z" fill={m[2]} opacity={0.55} />
      <circle cx={19.5} cy={45.5} r={3.2} fill={a[2]} />
      <circle cx={44.5} cy={45.5} r={3.2} fill={a[2]} />
      <rect x={27} y={44} width={10} height={3} rx={1.5} fill={m[2]} />
      <Heart x={34} y={25.5} s={5.4} t={a} />
    </>
  ),

  // 花團錦簇: banknotes with a flower medallion.
  sunrise: ({ m, a }) => (
    <>
      <rect x={10} y={12} width={48} height={28} rx={4.5} transform="rotate(-7 34 26)" fill={m[1]} />
      <rect x={6} y={20} width={50} height={29} rx={4.5} fill={m[0]} />
      <path d="M6 43h50v1.5a4.5 4.5 0 0 1-4.5 4.5h-41A4.5 4.5 0 0 1 6 44.5z" fill={m[1]} />
      <rect x={10} y={24} width={42} height={20.5} rx={2.6} fill="none" stroke={m[2]} strokeWidth={1.6} />
      <circle cx={31} cy={34} r={7.5} fill={m[2]} />
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={31 + 3.4 * Math.sin((deg * Math.PI) / 180)}
          cy={34 - 3.4 * Math.cos((deg * Math.PI) / 180)}
          r={2.4}
          fill={a[0]}
        />
      ))}
      <circle cx={31} cy={34} r={1.8} fill={a[2]} />
      <circle cx={16} cy={29.5} r={2.2} fill={m[2]} />
      <circle cx={46} cy={39} r={2.2} fill={m[2]} />
      <rect x={8} y={52} width={46} height={3} rx={1.5} fill={m[1]} />
      <rect x={11} y={57} width={40} height={3} rx={1.5} fill={m[2]} />
    </>
  ),
};

function makeIcon(type: TileType): FC<IconProps> {
  const Icon: FC<IconProps> = ({ className }) => {
    const mode = useContext(ColorModeContext);
    return (
      <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
        <g transform="scale(8)">{DRAW[type](pal(type, mode))}</g>
      </svg>
    );
  };
  Icon.displayName = `TileIcon(${type})`;
  return Icon;
}

export const ICONS: Record<TileType, FC<IconProps>> = {
  bamboo_tube: makeIcon("bamboo_tube"),
  praying_hands: makeIcon("praying_hands"),
  lotus_flower: makeIcon("lotus_flower"),
  coin: makeIcon("coin"),
  lotus_leaf: makeIcon("lotus_leaf"),
  buddha: makeIcon("buddha"),
  bamboo: makeIcon("bamboo"),
  goat: makeIcon("goat"),
  zongzi: makeIcon("zongzi"),
  ripple: makeIcon("ripple"),
  heart: makeIcon("heart"),
  scroll: makeIcon("scroll"),
  gift: makeIcon("gift"),
  book: makeIcon("book"),
  sunrise: makeIcon("sunrise"),
};

const MARKS = Object.fromEntries(TILE_DEFS.map((def) => [def.id, def.mark])) as Record<TileType, string>;

/** A game tile's face: the icon, plus its text mark in "mono" mode. */
export function TileFace({ type, dimmed = false }: { type: TileType; dimmed?: boolean }) {
  const mode = useContext(ColorModeContext);
  const Icon = ICONS[type];
  return (
    <span className={`relative block h-full w-full ${dimmed ? "grayscale opacity-60" : ""}`}>
      <Icon className={`block h-full w-full ${mode === "mono" ? "pr-[22%] pb-[22%]" : ""}`} />
      {mode === "mono" && (
        <span className="absolute right-0 bottom-0 flex h-[1.3em] w-[1.3em] items-center justify-center rounded bg-slate-800 text-[11px] leading-none font-bold text-white">
          {MARKS[type]}
        </span>
      )}
    </span>
  );
}
