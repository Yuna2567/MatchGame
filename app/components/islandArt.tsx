import { memo, useEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import { CARD_STAMPS } from "../lib/island";
import { Avatar, type Look } from "./Avatar";

// Artwork for 慈濟島 in a 500×1000 map, drawn like a Tzu Chi 懶人包
// illustration: flat shapes with no outlines, no gradients and no filters,
// a soft bright palette, and one darker flat tone for the shady side. Fill
// colours come from CSS variables so the colour modes restyle the island.
// The still background is drawn once (memoised); anything that moves lives
// in the foreground.
export const MAP_W = 500;
export const MAP_H = 1000;
/**
 * Characters (drawn about 64 units tall) are shown at this size on the map,
 * so a person comes up to about half a house.
 */
export const MAP_CHAR_SCALE = 0.64;
/** How tall a character stands on the map, in map units. */
export const MAP_CHAR_H = 64 * MAP_CHAR_SCALE;

/** Soft dark ink, for small marks (eyes, gulls, speech dots). */
export const INK = "#303c44";
const C = (name: string) => `var(--isle-${name})`;
const v = (name: string) => ({ fill: C(name) });
/** A flat fill from the palette. */
const F = (name: string) => ({ style: v(name) });
/** A flat stroke from the palette (for thin details such as tile rows, never outlines). */
const S = (name: string, w: number, o = 1) => ({
  fill: "none",
  style: { stroke: C(name) },
  strokeWidth: w,
  strokeOpacity: o,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});
/** The one darker flat tone laid over a colour on its shady side. */
const SHADE = { style: { fill: C("shade"), fillOpacity: 0.12 } };
/** A soft flat ground shadow. */
const GROUND = { style: { fill: C("shade"), fillOpacity: 0.1 } };
const WHITE = "#ffffff";

const f1 = (n: number) => Math.round(n * 10) / 10;

/** A small seeded random source, so the shapes come out the same every time. */
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A soft rounded blob: foliage, bushes, grass patches. */
function blob(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, bump = 0.22) {
  const r = rng(seed);
  const step = (Math.PI * 2) / n;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + i * step + (r() - 0.5) * step * 0.3;
    const k = 1 + (r() - 0.5) * 0.14;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const q = pts[(i + 1) % n];
    const am = -Math.PI / 2 + (i + 0.5) * step;
    const k = 1 + bump + (r() - 0.5) * 0.1;
    d += `Q${f1(cx + Math.cos(am) * rx * k)} ${f1(cy + Math.sin(am) * ry * k)} ${f1(q[0])} ${f1(q[1])}`;
  }
  return d + "Z";
}

/** A gentle wavy line from x0 to x1 at y: the tile rows on a roof. */
function wavy(x0: number, x1: number, y: number, step = 4, amp = 1.1) {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  const s = (x1 - x0) / n;
  let d = `M${f1(x0)} ${y}`;
  for (let i = 0; i < n; i++) d += `q${f1(s / 2)} ${-amp} ${f1(s)} 0`;
  return d;
}

/** A row of small scallops hanging from y, from x0 to x1 (thatch and awning edges). */
function scallops(x0: number, x1: number, y: number, r = 2.4) {
  let d = `M${x0} ${y}`;
  let x = x0;
  for (; x + 2 * r <= x1 + 0.01; x += 2 * r) d += `q${r} ${f1(r * 1.3)} ${2 * r} 0`;
  return d + `H${x1}z`;
}

/** The shore: a plain, slightly full oval about ISLAND_MID. */
export const ISLAND_PATH = "M250 33C396 33 472 190 472 495C472 800 396 957 250 957C104 957 28 800 28 495C28 190 104 33 250 33Z";

export type Point = { x: number; y: number };

// ---------------------------------------------------------------- the view
// Every place on the island is kept in the tall map above (the phone's view),
// so phones and computers share positions and rules. On a computer the island
// is shown lying on its side instead: the dock on the left, 靜思精舍 on the
// right. Only the drawing turns: the ground is drawn in a turned group, and
// everything that stands (buildings, trees, people) is drawn upright at its
// turned spot. `land` says which view is being drawn.

/** Where a map point is drawn: on a computer (`land`) the island lies on its side. */
export const toView = (p: Point, land: boolean): Point => (land ? { x: MAP_H - p.y, y: p.x } : p);
/** The map point under a point of the view. */
export const fromView = (p: Point, land: boolean): Point => (land ? { x: p.y, y: MAP_H - p.x } : p);
/** A map point moved by (dx, dy) as seen on screen. */
export const nudge = (p: Point, dx: number, dy: number, land: boolean): Point =>
  land ? { x: p.x + dy, y: p.y - dx } : { x: p.x + dx, y: p.y + dy };
/** Width and height of the view, in map units. */
export const viewSize = (land: boolean) => (land ? { w: MAP_H, h: MAP_W } : { w: MAP_W, h: MAP_H });
export const viewBoxOf = (land: boolean) => {
  const { w, h } = viewSize(land);
  return `0 0 ${w} ${h}`;
};
/** Lays the ground of the tall map on its side, for the computer view. */
export const LAND_TURN = `matrix(0 1 -1 0 ${MAP_H} 0)`;
/** Moves to where a map point is drawn; what is drawn there stands upright in either view. */
export const at = (p: Point, land: boolean) => {
  const q = toView(p, land);
  return `translate(${q.x} ${q.y})`;
};

/** The river, west to east; the bridge crosses it at BRIDGE. */
export const RIVER: Point[] = [
  { x: 0, y: 632 },
  { x: 60, y: 624 },
  { x: 120, y: 612 },
  { x: 190, y: 598 },
  { x: 250, y: 590 },
  { x: 310, y: 580 },
  { x: 380, y: 566 },
  { x: 440, y: 556 },
  { x: 500, y: 548 },
];
export const BRIDGE: Point = { x: 250, y: 590 };

/** A gently winding line through [x, y] points, as closely spaced points, so walking follows the bends too. */
function bend(pts: [number, number][]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const c = (n: 0 | 1) =>
        0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t);
      out.push({ x: Math.round(c(0) * 10) / 10, y: Math.round(c(1) * 10) / 10 });
    }
  }
  const [x, y] = pts[pts.length - 1];
  return [...out, { x, y }];
}
/** Where a north-south path is at height y. */
function pathX(line: Point[], y: number): number {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    if (y <= a.y && y >= b.y) return a.x + ((a.y - y) / (a.y - b.y || 1)) * (b.x - a.x);
  }
  return line[0].x;
}

/** The main path, winding from the dock over the bridge to 靜思精舍's gate, then short paths to each door. */
export const TRUNK: Point[] = bend([
  [250, 952], [250, 895], [270, 852], [250, 806], [224, 764], [222, 712], [248, 660], [250, 612], [250, 590], [250, 566], [280, 524], [272, 484], [228, 444], [228, 402], [250, 362], [250, 334],
]);
export const SUMMIT_PATH: Point[] = bend([[250, 334], [252, 316], [266, 286], [236, 238], [250, 190], [250, 152]]);
/** On a phone: a winding path to each door, some coming round from the far side. */
const BRANCHES: Point[][] = [
  bend([[252, 808], [214, 838], [160, 854], [124, 824]]), // 大愛屋
  bend([[270, 860], [306, 880], [344, 868]]), // 物資倉庫
  bend([[222, 712], [190, 738], [150, 734], [138, 708]]), // 環保站
  bend([[222, 712], [270, 706], [303, 724], [312, 758], [342, 776], [372, 754]]), // 香積廚房
  bend([[280, 512], [214, 540], [156, 554], [104, 546], [124, 520]]), // 長照據點
  bend([[280, 512], [322, 532], [382, 528], [404, 510], [368, 498]]), // 竹林小屋
  bend([[250, 362], [206, 392], [150, 388], [138, 350]]), // 靜思堂
  bend([[250, 362], [302, 370], [350, 362], [372, 334]]), // 靜思書軒
];
/** The computer view's own paths, in view units: the island lies on its side there, so doors are reached from other ways. */
const LAND_BRANCHES: Point[][] = [
  [[238, 226], [234, 202], [222, 188], [204, 184]], // 大愛屋, from the right
  [[262, 398], [246, 414], [218, 412], [196, 396]], // 物資倉庫, from the right
  [[288, 222], [264, 190], [278, 158], [312, 142]], // 環保站, from the left
  [[288, 222], [284, 300], [264, 350], [264, 404], [292, 436], [334, 432]], // 香積廚房, from the left
  [[546, 236], [548, 204], [524, 182], [486, 174]], // 長照據點, from the right
  [[488, 278], [470, 330], [474, 396], [504, 438], [548, 432]], // 竹林小屋, from the left
  [[638, 250], [604, 214], [614, 174], [656, 152]], // 靜思堂, from the left
  [[748, 252], [784, 300], [784, 356], [756, 404], [704, 404]], // 靜思書軒, round from the right
].map((line) => bend(line as [number, number][]).map((p) => fromView(p, true)));
const branches = (land: boolean) => (land ? LAND_BRANCHES : BRANCHES);
/** Little paved squares where the paths meet: [x, y, radius]. */
const PLAZAS: [number, number, number][] = [
  [250, 895, 30],
  [222, 712, 17],
  [280, 512, 17],
  [250, 362, 27],
];
export const GATE: Point = { x: 250, y: 332 };
/** The vegetable patch by 香積廚房: x, y, width, height. */
const GARDEN = { x: 262, y: 737, w: 32, h: 46 };

/** A path through points with softly rounded corners. */
const pathD = (pts: Point[]) => {
  if (pts.length < 3) return pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    d += `L${f1((a.x + b.x) / 2)} ${f1((a.y + b.y) / 2)}Q${b.x} ${b.y} ${f1((b.x + c.x) / 2)} ${f1((b.y + c.y) / 2)}`;
  }
  const last = pts[pts.length - 1];
  return d + `L${last.x} ${last.y}`;
};

/** A smooth line through points, for the river. */
function smoothD(pts: Point[]) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    d += `Q${a.x} ${a.y} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`;
  }
  const last = pts[pts.length - 1];
  return d + `L${last.x} ${last.y}`;
}

// ---------------------------------------------------------------- small bits

/** A tuft of grass: three soft green blades. */
function Grass({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-3.2 0.4q0.2-3.4-1.2-5.6M-0.4 0.4q-0.2-4.4 1-7.4M2.4 0.4q0.6-3 2.6-4.4" {...S("grass-deep", 1.5)} />
    </g>
  );
}

const PETALS = [0, 72, 144, 216, 288].map((a) => {
  const r = ((a - 90) * Math.PI) / 180;
  return [f1(Math.cos(r) * 2.2), f1(Math.sin(r) * 2.2)];
});

function Flower({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="isle-flower" data-kind="flower" pointerEvents="auto">
        <circle r="7" fill="transparent" />
        <path d="M0 2v4.4" {...S("grass-deep", 1)} />
        <path d="M0 5.2c-1.6-1.8-3.2-1.6-3.8-0.6c1.2 0.9 2.6 1 3.8 0.6z" {...F("grass-deep")} />
        {PETALS.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r="1.9" style={{ fill: c }} />
        ))}
        <circle r="1.2" {...F("yellow")} />
      </g>
    </g>
  );
}

function Rock({ x, y, s = 1, seed = 1 }: { x: number; y: number; s?: number; seed?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={blob(0, -3, 9.6, 5.6, 6, seed, 0.08)} {...F("stone-dark")} />
      <path d={blob(-1.6, -4, 6.4, 3.8, 6, seed + 1, 0.08)} {...F("stone")} />
    </g>
  );
}

const TREE_SHAPES = {
  back: blob(1.4, -21.6, 13, 11.6, 7, 3, 0.14),
  front: blob(-0.8, -23, 11.6, 10.6, 7, 3, 0.14),
};

export function Tree({ x, y, s = 1, kind = "round", kite }: { x: number; y: number; s?: number; kind?: "round" | "pine" | "palm" | "bamboo"; /** The tree the kite gets caught in. */ kite?: boolean }) {
  let art: ReactNode;
  if (kind === "palm") {
    art = (
      <>
        <path d="M-1.8 0.4c-0.4-10 1.4-20 5.6-28.4l3 0.8c-3.4 8.6-5 18.4-4.6 27.6z" {...F("bamboo")} />
        <path d="M-1.6 -6.4l3 0.4v1.6l-3-0.4zM-1 -13l3 0.6v1.6l-3-0.6zM0.6 -19.4l3 0.8v1.6l-3-0.8z" {...F("bamboo-dark")} />
        {[-70, -26, 14, 54, 100].map((a, i) => (
          <g key={a} transform={`rotate(${a} 5.6 -28)`}>
            <path d="M5.6 -28c6-6 16-5.4 21.4 2c-6.4-1.4-13.6-1.4-21.4-2z" {...F(i % 2 ? "tree-dark" : "tree")} />
          </g>
        ))}
        <circle cx="4.2" cy="-26.4" r="2" {...F("trunk")} />
        <circle cx="7.6" cy="-25.8" r="2" {...F("trunk")} />
      </>
    );
  } else if (kind === "pine") {
    // A soft rounded cone in two tiers, the right half one shade darker.
    art = (
      <>
        <path d="M-1.6 0.4v-8h3.2v8z" {...F("trunk")} />
        {[
          [-30, -5, 13],
          [-44, -20, 10],
        ].map(([t, b, hw]) => (
          <g key={t}>
            <path d={`M0 ${t}Q${f1(hw * 0.4)} ${t + 4} ${hw} ${b}Q0 ${b + 3.4} ${-hw} ${b}Q${f1(-hw * 0.4)} ${t + 4} 0 ${t}z`} {...F("forest")} />
            <path d={`M0 ${t}Q${f1(hw * 0.4)} ${t + 4} ${hw} ${b}Q${f1(hw * 0.5)} ${b + 2.6} 0 ${f1(b + 3.4)}z`} {...F("forest-dark")} />
          </g>
        ))}
        <ellipse cx="-3.6" cy="-32" rx="1.8" ry="3.2" transform="rotate(20 -3.6 -32)" {...F("leaf-light")} opacity={0.7} />
      </>
    );
  } else if (kind === "bamboo") {
    art = (
      <>
        <path d="M-3.4 0.4v-40h2.6v40zM1.2 0.4v-46h2.6v46z" {...F("tree")} />
        <path d="M-3.4 -12h2.6v1.2h-2.6zM-3.4 -26h2.6v1.2h-2.6zM1.2 -18h2.6v1.2h-2.6zM1.2 -33h2.6v1.2h-2.6z" {...F("tree-dark")} />
        {[
          [-2, -36, -32],
          [2.6, -26, 28],
          [-2, -20, -40],
          [2.6, -42, 40],
        ].map(([cx, cy, a], i) => (
          <g key={i} transform={`rotate(${a} ${cx} ${cy})`}>
            <path d={`M${cx} ${cy}c4-2.6 9-2.6 12.4 0c-4 1.6-8.4 1.6-12.4 0z`} {...F(i % 2 ? "tree-dark" : "tree")} />
          </g>
        ))}
      </>
    );
  } else {
    art = (
      <>
        <path d="M-2.2 0.6v-14h4.4v14z" {...F("trunk")} />
        <path d={TREE_SHAPES.back} {...F("tree-dark")} />
        <path d={TREE_SHAPES.front} {...F("tree")} />
        <ellipse cx="-4.6" cy="-27.4" rx="4.6" ry="3.4" transform="rotate(-20 -4.6 -27.4)" {...F("leaf-light")} />
        <circle cx="1.6" cy="-30.6" r="1.5" {...F("leaf-light")} />
      </>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="isle-tree" data-kind="tree" data-tree={kind} data-kite-tree={kite || undefined}>
        <ellipse cx="1" cy="0.6" rx="10" ry="2.6" {...GROUND} />
        {art}
      </g>
    </g>
  );
}

/** A small round paper lantern, hanging from (0, 0). */
function Lantern({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-0.4 -2h0.8v2.4h-0.8z" {...F("post")} />
      <path d="M-3.6 4.2c0-2.6 1.6-4.2 3.6-4.2s3.6 1.6 3.6 4.2s-1.6 4.2-3.6 4.2s-3.6-1.6-3.6-4.2z" {...F("lantern")} />
      <path d="M0.6 0.1c1.8 0.6 3 2.2 3 4.1s-1.2 3.5-3 4.1c0.6-1.2 0.9-2.6 0.9-4.1s-0.3-2.9-0.9-4.1z" {...SHADE} />
      <path d="M-2.2 -0.4h4.4v1.2h-4.4zM-2.2 7.6h4.4v1.2h-4.4z" {...F("yellow")} />
    </g>
  );
}

function LanternPost({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="1" cy="0.6" rx="4.4" ry="1.3" {...GROUND} />
      <path d="M-2.4 0.6l0.4-2.6h4l0.4 2.6z" {...F("post")} />
      <path d="M-0.8 -2v-20h1.6v20z" {...F("post")} />
      <path d="M-0.8 -22.4h8.6v1.6h-8.6z" {...F("post")} />
      <Lantern x={7} y={-20.8} />
    </g>
  );
}

/** A window: a soft blue pane, white cross bars and a little sill. */
function Win({ x, y, w, h, bars = true }: { x: number; y: number; w: number; h: number; bars?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="0.8" {...F("window")} />
      <path d={`M${x + w * 0.55} ${y}h${w * 0.45}v${h}h${-w * 0.45}z`} {...F("window-dark")} />
      {bars && w >= 7 && <path d={`M${x + w / 2} ${y}v${h}`} stroke={WHITE} strokeWidth={0.9} />}
      {bars && h >= 9 && <path d={`M${x} ${y + h / 2}h${w}`} stroke={WHITE} strokeWidth={0.9} />}
      <path d={`M${x - 1} ${y + h}h${w + 2}v1.6h${-w - 2}z`} {...F("wall-shade")} />
    </g>
  );
}

const POT_LEAVES = blob(0, -9.4, 4.8, 4.2, 6, 21, 0.18);

/** A potted shrub standing on the ground at (x, 0). */
function Pot({ x, c = "coral" }: { x: number; c?: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="0.6" cy="0.4" rx="4.6" ry="1.2" {...GROUND} />
      <path d={POT_LEAVES} {...F("tree")} />
      <circle cx="-1.6" cy="-11" r="1.4" {...F("leaf-light")} />
      <path d="M-3.4 -5.8h6.8l-1 5.8h-4.8z" {...F(c)} />
      <path d="M0.6 -5.8h2.8l-1 5.8h-1.8z" {...SHADE} />
    </g>
  );
}

/** A little wooden bench, legs on the ground at (x, 0). */
function Bench({ x, w = 14 }: { x: number; w?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="0.6" cy="0.4" rx={w / 2 + 1} ry="1.1" {...GROUND} />
      <path d={`M${-w / 2 + 1} 0v-5h1.4v5zM${w / 2 - 2.4} 0v-5h1.4v5z`} {...F("wood-dark")} />
      <rect x={-w / 2} y="-10" width={w} height="2.4" rx="1" {...F("wood")} />
      <rect x={-w / 2 - 0.6} y="-6" width={w + 1.2} height="2.4" rx="1" {...F("wood")} />
    </g>
  );
}

/** A cardboard box with a strip of tape, sitting at (x, y) top-left. */
function Crate({ x, y, w = 10, h = 8 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0h${w}v${h}h${-w}z`} {...F("beige")} />
      <path d={`M${w * 0.62} 0h${w * 0.38}v${h}h${-w * 0.38}z`} {...SHADE} />
      <path d={`M${w / 2 - 1.2} 0h2.4v${h * 0.45}h-2.4z`} {...F("beige-light")} />
    </g>
  );
}

// ---------------------------------------------------------------- buildings
// Each building stands with its door at (0, 0), drawn straight on from the
// front like the buildings in the 懶人包: flat walls, a darker band under the
// eaves, and the right-hand parts a shade darker.

/** A soft flat ground shadow under a building. */
function Shadow({ rx, cx = 2 }: { rx: number; cx?: number }) {
  return <ellipse cx={cx} cy="0.8" rx={rx} ry="4" {...GROUND} />;
}

/** A grey tiled temple roof with lifted eave tips, as on the 靜思堂. */
/** A small 卍, the Buddhist sign over the gable, `u` wide per stroke, centred at (x, y). */
function Manji({ x, y, u, c }: { x: number; y: number; u: number; c: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${u})`}
      d="M-2.5 -2.5h3v2h1v-2h1v3h-2v1h2v1h-3v-2h-1v2h-1v-3h2v-1h-2z"
      {...F(c)}
    />
  );
}

/**
 * 靜思堂, after the foundation's own 懶人包 drawing (參考圖「靜思堂的功能」):
 * three tiers of grey roof, the white 人-shaped gable sweeping down in front,
 * the three round jewels on top, pale columns and a warm door.
 * Drawn at that picture's size, measured from the middle of the doorstep.
 */
function Hall() {
  const both = [-1, 1];
  return (
    <g>
      <Shadow rx={58} />
      <g transform="scale(0.178)">
        {/* Side wings: a beam on slim columns. */}
        {both.map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d="M262 -178h36v36h-36z" {...F("wall-shade")} />
            <path d="M246 -142h15v142h-15zM276 -142h15v142h-15z" {...F("wall-shade")} />
            <path d="M246 -142h15v12h-15zM276 -142h15v12h-15z" {...F("roof-dark")} />
          </g>
        ))}
        <path d="M-268 -200h536v80h-24v120h-488v-120h-24z" {...F("wall")} />
        {/* The two lower tiers of roof, peeping out at the sides. */}
        {both.map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d="M200 -300L262 -313L257 -294L246 -291Q248 -224 316 -182L311 -173H150V-300Z" {...F("roof-dark")} />
            <path d="M200 -330L248 -343L243 -325L232 -322Q234 -240 300 -201L295 -192H150V-330Z" {...F("roof-dark")} />
            <path d="M190 -316H222Q226 -244 276 -204H190Z" {...F("roof-grey")} />
            {/* The top tier: tiled slope inside a darker edge. */}
            <path d="M0 -358H205L219 -365L214 -348L207 -346Q206 -250 268 -211L262 -200H60L0 -300Z" {...F("roof-dark")} />
            <path d="M30 -347H196Q196 -262 246 -215H124Q50 -258 30 -347Z" {...F("roof-grey")} />
            <path
              d={`${wavy(52, 188, -332, 13, 3.2)}${wavy(60, 192, -306, 13, 3.2)}${wavy(74, 200, -280, 13, 3.2)}${wavy(96, 212, -254, 13, 3.2)}${wavy(126, 228, -230, 13, 3.2)}`}
              {...S("tile", 4.4)}
            />
          </g>
        ))}
        {/* The 人-shaped gable. */}
        <path d="M-29 -376H29Q34 -196 213 -194V-183Q150 -181 104 -205H-104Q-150 -181 -213 -183V-194Q-34 -196 -29 -376Z" {...F("roof-dark")} />
        <path d="M-19 -341H19Q38 -214 158 -190V-143H-158V-190Q-38 -214 -19 -341Z" {...F("wall-soft")} />
        <path d="M-17 -304h34v56h-34z" {...F("plaque")} />
        <path d="M-6 -304v56M6 -304v56M-17 -286h34M-17 -267h34" {...S("door-dark", 1.6, 0.6)} />
        <Manji x={0} y={-229} u={5.4} c="gilt" />
        {/* Three jewels over a little wave. */}
        <path d="M-27 -385q9 9 18 2q9 -7 18 0q9 7 18 -2" {...S("roof-dark", 5)} />
        <circle cx="-12" cy="-392" r="7.4" {...F("roof-dark")} />
        <circle cx="12" cy="-392" r="7.4" {...F("roof-dark")} />
        <circle cx="0" cy="-408" r="7.4" {...F("roof-dark")} />
        {/* Pale posts and columns. */}
        {both.map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d="M186 -184h13v184h-13z" {...F("grille")} opacity={0.6} />
            <path d="M57 -142h15v142h-15zM103 -142h15v142h-15z" {...F("wall-shade")} />
            <path d="M57 -142h15v12h-15zM103 -142h15v12h-15z" {...F("roof-dark")} />
            {[120, 204].map((x) => (
              <g key={x}>
                <path d={`M${x} -74h38v74h-38z`} {...F("grille")} />
                <path d={`M${x + 5} -68h12v62h-12zM${x + 21} -68h12v62h-12z`} {...F("wall")} />
                <path d={`M${x + 5} -41h12v8h-12zM${x + 21} -41h12v8h-12z`} {...F("grille-dark")} />
              </g>
            ))}
          </g>
        ))}
        {/* Name board over the door. */}
        <path d="M-57 -196h114v22h-114z" {...F("roof-dark")} />
        <path d="M-27 -196h12v22h-12zM15 -196h12v22h-12z" {...F("wall-shade")} />
        <path d="M-64 -175h128v45h-128z" {...F("wall-shade")} />
        <text x="2" y="-141" textAnchor="middle" fontSize="33" fontWeight="800" letterSpacing="4" style={v("gilt")}>
          靜思堂
        </text>
        <path d="M-45 -99h90v99h-90z" {...F("wall-shade")} />
        <path d="M-36 -90h72v90h-72z" {...F("door")} />
        <path d="M0 -90h36v90h-36z" {...F("door-dark")} opacity={0.35} />
        {/* A low white railing. */}
        {both.map((k) => (
          <path key={k} transform={`scale(${k} 1)`} d={`M60 -10H296${Array.from({ length: 15 }, (_, i) => `M${64 + i * 16.4} -22V0`).join("")}`} {...S("wall-shade", 3.4)} />
        ))}
      </g>
      <path d="M-14 2.4v-3h28v3z" {...F("stone-dark")} />
    </g>
  );
}

/**
 * 靜思書軒: the shops are rooms inside larger buildings, so this is their
 * shopfront: the green sign band (松山), timber window frames and shelves with
 * black metal edges (義順), wooden tables with white chairs, and clay pots.
 */
function BookHouse() {
  const goods = ["coral", "beige", "yellow", "tree", "pink", "navy", "beige-light", "blue"];
  return (
    <g>
      <Shadow rx={48} />
      <path d="M-44 0v-2.6h88v2.6z" {...F("stone-dark")} />
      <path d="M-42 -2.6v-47h84v47z" {...F("wall")} />
      {/* High windows in a row of timber frames, under a thin flat roof. */}
      <path d="M-46 -52.6h92v3.6h-92z" {...F("shelf-black")} />
      <path d="M-40 -48h80v8.6h-80z" {...F("wood")} />
      <path d={Array.from({ length: 8 }, (_, i) => `M${f1(-39 + i * 9.82)} -47h8.8v6.6h-8.8z`).join("")} {...F("glow")} />
      {/* The sign band. */}
      <path d="M-44 -39.4h88v11.4h-88z" {...F("shop-green")} />
      <text x="0" y="-33" textAnchor="middle" fontSize="6.6" fontWeight="800" letterSpacing="1.4" fill={WHITE}>
        靜思書軒
      </text>
      <text x="0" y="-29.6" textAnchor="middle" fontSize="2.6" fontWeight="700" letterSpacing="0.5" fill={WHITE}>
        JING SI BOOKS &amp; CAFE
      </text>
      {/* Glass front: the shelves inside. */}
      <path d="M-40 -28h52v24h-52z" {...F("wood")} />
      <path d="M-38.6 -26.6h49.2v21.4h-49.2z" {...F("glow")} />
      {[-19.6, -12.4, -5.2].map((y, row) => (
        <g key={y}>
          {Array.from({ length: 13 }, (_, i) => {
            if ((i * 5 + row * 3) % 11 === 0) return null;
            const h = 3.2 + ((i * 3 + row * 2) % 4) * 0.55;
            return <rect key={i} x={f1(-37.6 + i * 3.7)} y={y - h} width="2.9" height={h} rx="0.3" {...F(goods[(i * 3 + row * 5) % goods.length])} />;
          })}
          <path d={`M-38.6 ${y}h49.2v1h-49.2z`} {...F("wood-dark")} />
        </g>
      ))}
      <path d="M-38.6 -27v23M-22.2 -27v23M-5.8 -27v23M10.6 -27v23" {...S("shelf-black", 0.9)} />
      {/* Glass doors with long wooden handles. */}
      <path d="M15 -28h24v25.4h-24z" {...F("shelf-black")} />
      <path d="M16.4 -26.6h10v24h-10zM27.8 -26.6h9.8v24h-9.8z" {...F("window")} />
      <path d="M25 -18.6v8M29.2 -18.6v8" {...S("wood", 1.3)} />
      <path d="M18 -13l5 -9" stroke={WHITE} strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
      {/* A wooden table and two white chairs outside. */}
      <g transform="translate(-27 2.4)">
        <ellipse cx="0" cy="0.4" rx="16" ry="1.6" {...GROUND} />
        {[-1, 1].map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d="M14.4 -10.8q1.8 0 1.8 2v3.4h-2z" fill={WHITE} />
            <path d="M8.6 -5.8h7.4v1.4h-7.4z" fill={WHITE} />
            <path d="M9.4 -4.4L8.8 0M15.2 -4.4L15.8 0" {...S("wood", 1.1)} />
          </g>
        ))}
        <path d="M-6.4 -8.4h12.8v1.6h-12.8z" {...F("wood")} />
        <path d="M-5.4 -6.8V0M5.4 -6.8V0" {...S("shelf-black", 1)} />
        <path d="M-1.4 -8.4v-2h2.8v2z" {...F("stone-dark")} />
        <circle cx="0" cy="-11.6" r="1.9" {...F("tree")} />
      </g>
      {/* Clay pots by the door. */}
      {[42.6, 49].map((x, i) => (
        <g key={x} transform={`translate(${x} ${1.6 + i})`}>
          <path d="M-0.4 -4.4Q-4 -7 -3.4 -10.4Q-1 -9 -0.4 -5.4Q-0.6 -10 1 -12Q2.4 -9 0.8 -5.2Q2 -8 4 -8.6Q4 -5.6 1 -4.4Z" {...F(i ? "tree" : "tree-dark")} />
          <path d="M-2.8 -4.6h5.6l-0.8 4.6h-4z" {...F("shutter")} />
        </g>
      ))}
    </g>
  );
}

/**
 * 大愛屋, after 大愛村 of 1999: single-storey homes built two and two, cream
 * panel walls, a low pale green roof, a window for every room, and red-brick
 * paving with young trees in front.
 */
function LoveHomes() {
  const pair = (
    <g>
      <path d="M-34 0v-2h68v2z" {...F("stone-dark")} />
      <path d="M-32 -2v-19L0 -31L32 -21V-2z" {...F("home-wall")} />
      <path d="M-24 -21v19M-8 -26v24M8 -26v24M24 -21v19" {...S("home-seam", 0.7)} />
      <path d="M0 -31v29" {...S("home-seam", 1.2)} />
      <path d="M-37 -19.4L0 -33.8L37 -19.4V-16.2L0 -30.2L-37 -16.2z" {...F("home-roof")} />
      <path d="M0 -33.8L37 -19.4V-16.2L0 -30.2z" {...F("home-roof-dark")} />
      <path d="M-3 -24.4h6v3h-6z" {...F("home-seam")} />
      {[-1, 1].map((k) => (
        <g key={k} transform={`scale(${k} 1)`}>
          {/* Each home: a door by the shared wall under a small porch, and two windows. */}
          <path d="M3 -2v-13h7.4v13z" {...F("door-grey")} />
          <path d="M4.4 -13.4h4.6v4.4h-4.6z" {...F("window")} />
          <circle cx="9" cy="-6.6" r="0.7" {...F("post")} />
          <path d="M1.4 -17.4h10.8l1.2 2.4h-12z" {...F("home-roof-dark")} />
          <Win x={13} y={-14.4} w={7} h={6.6} />
          <Win x={22.6} y={-14.4} w={6.6} h={6.6} />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      <Shadow rx={44} cx={0} />
      {/* A second pair behind, so it reads as a village. */}
      <g transform="translate(14 -9) scale(0.84)">{pair}</g>
      <g transform="translate(-9 0)">{pair}</g>
      {/* Red-brick paving with grass between. */}
      <path d="M-46 0h74l3 3.6h-80z" {...F("brick")} />
      <path d="M-45 1.8h75M-36 0l-1 1.8M-24 0l-0.6 1.8M-12 0l-0.3 1.8M0 0v1.8M12 0l0.4 1.8M24 0l0.8 1.8M-31 1.8l-1 1.8M-18 1.8l-0.5 1.8M-6 1.8v1.8M6 1.8l0.2 1.8M18 1.8l0.6 1.8" {...S("path", 0.6)} />
      {/* A young tree with its stake. */}
      <g transform="translate(38 1)">
        <ellipse cx="0.6" cy="0.4" rx="6" ry="1.3" {...GROUND} />
        <path d="M-0.8 0v-13h1.6v13z" {...F("trunk")} />
        <path d="M3 0v-9" {...S("wood-dark", 0.9)} />
        <circle cx="0" cy="-16" r="6.4" {...F("tree")} />
        <circle cx="-2" cy="-18" r="2.6" {...F("leaf-light")} />
      </g>
    </g>
  );
}

/**
 * 環保站, after the foundation's 環保教育站: a sheet-metal shed open to the
 * front under a low ridged roof, a green name board, white sacks piled at the
 * back, and black wire baskets and blue crates where things are sorted.
 */
function Station() {
  /** A round wire basket heaped with one kind of thing. */
  const basket = (x: number, y: number, heap: string[], k = 1) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx="0.4" cy="0.3" rx="7.4" ry="1.4" {...GROUND} />
      {heap.map((c, i) => (
        <g key={i} transform={`translate(${-4.6 + i * 3} ${-9.6 - (i % 2) * 1.6}) rotate(${-24 + i * 16})`}>
          <path d="M-1.5 3v-5q0 -1.4 0.8 -1.8v-1.4h1.4v1.4q0.8 0.4 0.8 1.8v5z" {...F(c)} />
        </g>
      ))}
      <path d="M-7.4 -8.6h14.8l-1.4 8.6h-12z" {...F("wire")} opacity={0.32} />
      <path d="M-7.8 -8.6h15.6M-6.9 -5.6h13.8M-6.5 -2.8h13M-6 0h12M-4.4 -8.6l0.7 8.6M-1.4 -8.6l0.2 8.6M1.4 -8.6l-0.2 8.6M4.4 -8.6l-0.7 8.6M-7.4 -8.6l1.4 8.6M7.4 -8.6l-1.4 8.6" {...S("wire", 0.8)} />
    </g>
  );
  const sack = (x: number, y: number, k = 1) => (
    <g key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-6.4 0Q-8 -7 -3 -9.4L-1.4 -11.6H1.4L3 -9.4Q8 -7 6.4 0Z" {...F("white")} />
      <path d="M2.4 -9.6Q8 -7 6.4 0H2.6Q4.6 -5 2.4 -9.6Z" {...SHADE} />
      <path d="M-2.4 -9.4h4.8" {...S("coral", 0.8)} />
    </g>
  );
  return (
    <g>
      <Shadow rx={50} cx={4} />
      <path d="M-43 0v-3h92v3z" {...F("stone-dark")} />
      {/* The deep inside, with daylight from the clear strips in the roof. */}
      <path d="M-40 -3v-30h86v30z" {...F("shed-in")} />
      <path d="M-24 -33h8l3 16h-14zM18 -33h8l3 16h-14z" fill={WHITE} opacity={0.13} />
      {[sack(-24, -9), sack(-11, -9), sack(-17.6, -17, 0.94), sack(2, -9), sack(14, -9), sack(8, -17, 0.94)]}
      {/* Tied newspapers against the wall. */}
      <path d="M24 -9v-5h12v5zM25 -14v-5h11v5z" {...F("sand-dark")} />
      <path d="M24 -11.6h12M25 -16.6h11" {...S("white", 0.6)} />
      <path d="M29.4 -19h1.2v10h-1.2z" {...F("coral")} />
      <path d="M-40 -9h86v6h-86z" {...F("stone")} />
      {/* Sheet-metal side walls. */}
      {[-43, 39].map((x) => (
        <g key={x}>
          <path d={`M${x} -1.4v-33h10v33z`} {...F("steel-light")} />
          <path d={`M${x + 2} -34v32.6M${x + 4.6} -34v32.6M${x + 7.2} -34v32.6`} {...S("steel", 0.9)} />
        </g>
      ))}
      {/* Blue crates, stacked. */}
      <g transform="translate(-24.6 -1)">
        <path d="M-6 0v-5.4h12v5.4zM-6 -6v-5.4h12v5.4z" {...F("blue")} />
        <path d="M-4.4 -1.6h8.8M-4.4 -3.6h8.8M-4.4 -7.6h8.8M-4.4 -9.6h8.8" {...S("blue-dark", 0.8)} />
        <path d="M-4 -11.4l1 -2.4h3l1.4 2.4zM1.4 -11.4l0.6 -3.4h2.4v3.4z" {...F("sand")} />
      </g>
      {basket(-8, 0.4, ["window", "leaf-light", "window", "blue"])}
      {basket(9, 0.4, ["steel", "yellow", "coral", "steel"])}
      {basket(26, 0.4, ["tree", "leaf-light", "tree", "wood"])}
      {/* The low roof, ridged sheets with two clear strips. */}
      <path d="M-49 -38L-41 -50H47L55 -38z" {...F("steel")} />
      <path d={Array.from({ length: 13 }, (_, i) => `M${-42 + i * 7.4} -38.4L${f1(-35.4 + i * 6.4)} -49.6`).join("")} {...S("steel-dark", 0.8)} />
      <path d="M-22 -38.4L-17.8 -49.6h5.4L-15 -38.4zM20 -38.4L17.6 -49.6h5.4L27 -38.4z" {...F("window")} />
      <path d="M-49 -38.4h104v2.6h-104z" {...F("steel-dark")} />
      {/* The green name board. */}
      <path d="M-31 -37h68v8.6h-68z" {...F("sign-green")} />
      <path d="M-31 -29.4h68v1h-68z" {...SHADE} />
      <text x="3.6" y="-30.7" textAnchor="middle" fontSize="6.4" fontWeight="800" letterSpacing="1.5" fill={WHITE}>
        環保教育站
      </text>
    </g>
  );
}

/**
 * 竹林小屋, after Taiwan's old 竹管厝: whitewashed walls showing their bamboo
 * frame, a low thatched roof held down by poles, a pair of plank doors,
 * barred windows, and a bench by the wall.
 */
function BambooHut() {
  const post = (x: number) => (
    <g key={x}>
      <path d={`M${x - 1.3} -2.6v-25h2.6v25z`} {...F("bamboo")} />
      <path d={`M${x - 1.6} -10.6h3.2v1h-3.2zM${x - 1.6} -19.4h3.2v1h-3.2z`} {...F("bamboo-dark")} />
    </g>
  );
  const tube = (x: number, y: number, h: number) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <rect x="-3" y={-h} width="6" height={h} rx="1.1" {...F("tree")} />
      <path d={`M0.8 ${-h}h2.2v${h}h-2.2z`} {...SHADE} />
      <path d={`M-3 ${-h / 2}h6v1h-6z`} {...F("tree-dark")} />
      <path d={`M-1.3 ${1.6 - h}h2.6v1h-2.6z`} {...F("ink")} />
    </g>
  );
  return (
    <g>
      <Shadow rx={40} cx={-2} />
      {/* A low stone footing. */}
      <path d="M-33 0v-3h62v3z" {...F("stone-dark")} />
      <path d="M-9 1.6v-2.4h14v2.4z" {...F("stone")} />
      {/* Whitewashed wall in its bamboo frame. */}
      <path d="M-31 -3v-25h58v25z" {...F("wall")} />
      <path d="M-31 -28h58v4.6h-58z" {...SHADE} />
      <path d="M-31 -9.6h20v1.6h-20zM7 -9.6h20v1.6h-20z" {...F("bamboo")} />
      {[-30, -11.4, 7.4, 26].map(post)}
      {/* A pair of plank doors under a lintel. */}
      <path d="M-9.4 -2.8v-19.6h14.8v19.6z" {...F("trunk")} />
      <path d="M-8.2 -2.8v-18.2h5.8v18.2zM-1.6 -2.8v-18.2h5.8v18.2z" {...F("wood-dark")} />
      <path d="M-5.3 -20.4v17M1.3 -20.4v17" {...S("trunk", 0.6, 0.7)} />
      <circle cx="-3.5" cy="-11.4" r="0.7" {...F("ink")} />
      <circle cx="-0.5" cy="-11.4" r="0.7" {...F("ink")} />
      {/* Barred wooden windows. */}
      {[-26, 11.4].map((x) => (
        <g key={x}>
          <path d={`M${x} -21.8h11v9.6h-11z`} {...F("wood-dark")} />
          <path d={`M${x + 1.2} -20.6h8.6v7.2h-8.6z`} {...F("window")} />
          <path d={[3.2, 5.5, 7.8].map((d) => `M${x + d} -20.6v7.2`).join("")} {...S("wood-dark", 0.9)} />
        </g>
      ))}
      {/* Low thatched roof: the straw in layers, two poles laid across, a rounded ridge. */}
      <path d="M-40 -25.6Q-31 -33 -27 -46.5H23Q27 -33 36 -25.6z" {...F("beige")} />
      <path d={scallops(-40, 36, -26, 3.8)} {...F("beige-dark")} />
      <path d="M-20 -44l-4 9M-10 -44l-2 7M2 -44v8M13 -44l2 7M20 -43l3 8M-29 -33l-3 4M-17 -33l-2 4.5M-5 -33v4.5M8 -33l1 4.5M20 -33l2 4.5" {...S("beige-dark", 0.9, 0.8)} />
      <path d="M-29.4 -38.6H25.4M-34.4 -31H30.4" {...S("bamboo-dark", 1.5)} />
      <path d="M-29.5 -44.6q-1 -4.4 3.5 -4.4h48q4.5 0 3.5 4.4z" {...F("wood-dark")} />
      <path d="M-20 -49v4.4M-6 -49v4.4M8 -49v4.4M20 -49v4.4" {...S("bamboo", 1.2)} />
      {/* Coin tubes waiting on a bench, and a big one at the corner. */}
      <path d="M11 1v-5M23 1v-5" {...S("trunk", 1.3)} />
      <path d="M9 -5.4h16v1.8h-16z" {...F("wood")} />
      {tube(13, -5.4, 9)}
      {tube(20.6, -5.4, 9)}
      <g transform="translate(-37 1) scale(1.25)">
        <ellipse cx="0.4" cy="0.3" rx="4" ry="1" {...GROUND} />
        {tube(0, 0, 13)}
      </g>
    </g>
  );
}

/**
 * 香積廚房, after the foundation's 行動廚房: a white frame open to the front, its
 * lid lifted as a canopy; steel worktops with a steamer cabinet, a wide wok
 * over the fire, a soup pot and gas rice cookers, and the gas bottle outside.
 */
function Kitchen() {
  const cooker = (x: number, y: number) => (
    <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
      <path d="M-5.6 0v-5.4h11.2v5.4z" {...F("white")} />
      <path d="M2.6 0v-5.4h3v5.4z" {...SHADE} />
      <path d="M-6.4 -5.2v-1.6h12.8v1.6z" {...F("stone-dark")} />
      <path d="M-5 -6.8q5 -2.8 10 0z" {...F("white")} />
      <path d="M-1.2 -8.6h2.4v1h-2.4z" {...F("ink")} />
      <path d="M-4.6 0h9.2v1.6h-9.2z" {...F("post")} />
      <circle cx="0" cy="-2.2" r="0.8" {...F("coral")} />
    </g>
  );
  return (
    <g>
      <Shadow rx={46} cx={0} />
      {/* Back wall inside, with a hood over the fire. */}
      <path d="M-38 -3v-39h76v39z" {...F("kitchen-back")} />
      <path d="M-15 -42h28l-4 7h-20z" {...F("steel-dark")} />
      {/* Steam cabinet, its door a tall window onto the trays. */}
      <path d="M-35 -3v-29h16v29z" {...F("steel")} />
      <path d="M-33 -28.6h11v16.4h-11z" {...F("steel-dark")} />
      <path d="M-32.2 -25.8h9.4M-32.2 -22.4h9.4M-32.2 -19h9.4M-32.2 -15.6h9.4" stroke={WHITE} strokeWidth={1.3} strokeLinecap="round" />
      <path d="M-20.4 -23v6" {...S("post", 1)} />
      {/* The stove and its wok, a wooden spatula in it. */}
      <path d="M-17 -3v-11h34v11z" {...F("steel")} />
      <path d="M-15 -11.4h13v6h-13z" {...F("steel-dark")} />
      <path d="M-12.4 -6.4q1.4 -3.4 2 -0.8q1.4 -4.4 2.6 0q1 -2.8 2 0.8z" {...F("coral")} />
      <path d="M-4 -18.4L5 -31" {...S("wood-dark", 1.7)} />
      <path d="M-17.6 -19h20.2q-2 6 -10.1 6t-10.1 -6z" {...F("ink")} />
      <path d="M-16 -19q8.5 -4.6 17 0z" {...F("tree")} />
      <circle cx="-10" cy="-20.4" r="1.1" {...F("coral")} />
      <circle cx="-5" cy="-20.6" r="1.1" {...F("yellow")} />
      <path d="M-19.4 -19.4h23.8" {...S("post", 1.2)} />
      {/* The soup pot. */}
      <path d="M6 -14v-9.6h9.6v9.6z" {...F("steel-light")} />
      <path d="M12.6 -14v-9.6h3v9.6z" {...SHADE} />
      <path d="M5 -23.4h11.6v-1.6h-11.6z" {...F("steel-dark")} />
      {/* Rice cookers, two up and one down. */}
      <path d="M19 -18h18v1.6h-18zM19 -4.6h18v1.6h-18z" {...F("steel-dark")} />
      {cooker(28, -19.6)}
      {cooker(28, -6.2)}
      {/* Steam. */}
      <path d="M-13 -24.6q-2 -2.4 0 -4.6t0 -4.6M-7 -25.4q-2 -2.4 0 -4.6t0 -4.6" stroke={WHITE} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.85} />
      {/* White frame, and the lid lifted into a canopy with the name on its edge. */}
      <path d="M-41 0v-43h4v43zM37 0v-43h4v43z" {...F("white")} />
      <path d="M39 0v-43h2v43z" {...SHADE} />
      <path d="M-41 0v-4h82v4z" {...F("white")} />
      <path d="M-41 0v-1.4h82v1.4z" {...SHADE} />
      <path d="M-40 -51h80l6 6.4h-92z" {...F("steel-light")} />
      <path d="M-46 -44.6h92v8.4h-92z" {...F("white")} />
      <path d="M-46 -37.2h92v1h-92z" {...SHADE} />
      <text x="0" y="-38.3" textAnchor="middle" fontSize="6.6" fontWeight="800" letterSpacing="1.6" {...F("blue")}>
        香積廚房
      </text>
      {/* The gas bottle, and a basket of greens just delivered. */}
      <g transform="translate(-42 1)">
        <ellipse cx="0.4" cy="0.2" rx="4.4" ry="1.1" {...GROUND} />
        <path d="M-3.4 0v-10.4q0 -2.6 3.4 -2.6t3.4 2.6v10.4z" {...F("gas")} />
        <path d="M1 0v-13q2.4 0.2 2.4 2.6v10.4z" {...SHADE} />
        <path d="M-1.4 -15.4h2.8v2.6h-2.8z" {...F("post")} />
      </g>
      <g transform="translate(36 2)">
        <ellipse cx="0.6" cy="0.4" rx="7" ry="1.2" {...GROUND} />
        <circle cx="-2.4" cy="-7.4" r="2.8" {...F("tree")} />
        <circle cx="2" cy="-7.8" r="2.6" {...F("leaf-light")} />
        <circle cx="0" cy="-6.4" r="2" {...F("coral")} />
        <path d="M-5.6 -6h11.2l-1.2 6h-8.8z" {...F("wood")} />
        <path d="M1 -6h4.6l-1.2 6h-3.4z" {...SHADE} />
      </g>
    </g>
  );
}

/** A closed arch (the warehouse's front end). */
const ARCH = (rx: number, ry: number) => `M${-rx} 0C${-rx} ${-ry * 1.3} ${rx} ${-ry * 1.3} ${rx} 0z`;

/** 物資倉庫: a barrel-roofed warehouse in royal blue, a roll-up door and stacked boxes. */
function Warehouse() {
  return (
    <g>
      <Shadow rx={40} cx={4} />
      {/* The barrel roof running back, then the front arch. */}
      <path d={ARCH(27, 32)} transform="translate(8 -4)" {...F("blue-dark")} />
      <path d="M26 0L35 -4H26z" {...F("blue-dark")} />
      <path d={ARCH(27, 32)} {...F("blue")} />
      <path d={ARCH(24, 29.4)} {...F("wall")} />
      {/* Vent and roll-up door. */}
      <rect x="-6" y="-28" width="12" height="4.4" rx="1" {...F("window")} />
      <path d="M-12 0v-20h24v20z" {...F("door-grey")} />
      <path d={[-16.6, -13, -9.4, -5.8].map((y) => `M-12 ${y}h24`).join("")} {...S("wall-shade", 1)} />
      <path d="M-12 -20h24v2.2h-24z" {...F("stone-dark")} />
      <rect x="-2.4" y="-3.4" width="4.8" height="1.6" rx="0.8" {...F("navy")} />
      {/* Boxes on a pallet. */}
      <path d="M-42 0v-1.8h23v1.8z" {...F("wood-dark")} />
      <Crate x={-42} y={-9.8} />
      <Crate x={-31} y={-9.8} />
      <Crate x={-37} y={-17.8} />
    </g>
  );
}

/** 社區長照據點: a low, friendly day centre with a ramp and handrail, big windows, a shady porch and chairs. */
function CareCentre() {
  return (
    <g>
      <Shadow rx={50} cx={0} />
      <path d="M-42 0v-3h84v3z" {...F("stone-dark")} />
      <path d="M-39 -3v-26h78v26z" {...F("wall")} />
      <path d="M-39 -12h78v9h-78z" {...F("pink")} opacity={0.55} />
      <path d="M-39 -29h78v3.4h-78z" {...F("wall-shade")} />
      {/* Big windows; two heads of grey hair and a plant inside. */}
      {[-35, 17].map((x) => (
        <g key={x}>
          <rect x={x} y="-23.4" width="18" height="12" rx="1.2" {...F("window")} />
          <path d={`M${x + 11} -23.4h7v12h-7z`} {...F("window-dark")} />
          <path d={`M${x + 9} -23.4v12`} stroke={WHITE} strokeWidth={1} />
          <path d={`M${x - 1} -11.4h20v1.8h-20z`} {...F("card")} />
        </g>
      ))}
      <circle cx="-30.4" cy="-14.6" r="2.5" {...F("stone-dark")} />
      <circle cx="-22" cy="-14.8" r="2.5" {...F("stone")} />
      <path d={blob(30.6, -14.6, 2.6, 2.8, 5, 8, 0.2)} {...F("tree")} />
      {/* Wide sliding door. */}
      <path d="M-11 -3v-19.6h22v19.6z" {...F("wood-dark")} />
      <path d="M-9.4 -3v-18h8.6v18zM0.8 -3v-18h8.6v18z" {...F("window")} />
      <path d="M-2.6 -11v4M2.6 -11v4" {...S("wood-dark", 1.2)} />
      {/* A wide coral roof, one shade darker on the front edge, with a little raised sign. */}
      <path d="M-47 -28h94l-9 -13h-76z" {...F("coral-2")} />
      <path d={`${wavy(-42, 42, -32.4, 5, 1.2)}${wavy(-39, 39, -37, 5, 1.2)}`} {...S("coral-dark", 1)} opacity={0.6} />
      <path d="M-47 -28h94v2.8h-94z" {...F("coral-dark")} />
      <rect x="-12" y="-47" width="24" height="13.6" rx="4" {...F("card")} />
      <path d="M0 -35.8c-4.6-3-6.4-5.2-5-7.4c1.2-1.8 3.6-1.6 5 0.4c1.4-2 3.8-2.2 5-0.4c1.4 2.2-0.4 4.4-5 7.4z" {...F("coral")} />
      {/* The ramp and its handrail. */}
      <path d="M11 0L45 0L11 -3z" {...F("stone")} />
      <path d="M13 -10L42 -7M13 -10v7M27 -8.6v7M42 -7v7" {...S("blue", 1.4)} />
      {/* A bench and a flower pot on the left. */}
      <Bench x={-28} w={15} />
      <Pot x={-46} c="yellow" />
    </g>
  );
}

/**
 * 靜思精舍, after its real front: a low grey granite hall under a white tiled
 * roof with lifted eaves, a gabled porch edged in dark red on four white
 * columns, dark red doors, wooden shutters, low red railings and small pines.
 */
/** Once the 通關賀卡 can be collected the lamps are on: warm windows and two lit lanterns on the porch. The walls keep their own grey. */
function Abode({ open }: { open: boolean }) {
  return (
    <g>
      <Shadow rx={60} />
      {/* Granite hall. */}
      <path d="M-55 0v-4h110v4z" {...F("stone")} />
      <path d="M-55 -1.4h110v1.4h-110z" {...F("stone-dark")} />
      <path d="M-45 -4v-24h90v24z" {...F("granite")} />
      <path d="M-45 -28h90v4.4h-90z" {...F("granite-dark")} />
      <path d="M-31 -23.6v19.6M31 -23.6v19.6" {...S("granite-dark", 0.8)} />
      {/* Windows, each with a wooden shutter. */}
      {[-41, 32.4].map((x) => (
        <g key={x}>
          <path d={`M${x} -21h8.6v11.4h-8.6z`} {...F(open ? "lamp" : "ink")} opacity={open ? 1 : 0.65} />
          <path d={`M${x + 4.4} -21h4.2v11.4h-4.2z`} {...F("shutter")} />
          <path d={`M${x + 4.4} -17.4h4.2M${x + 4.4} -13.8h4.2`} {...S("maroon", 0.6, 0.7)} />
        </g>
      ))}
      {/* The hipped grey roof, tips lifted; its dark red underside shows as a line. */}
      <path d="M-62 -28.6Q-50 -23.6 -36 -24H36Q50 -23.6 62 -28.6L60 -30Q0 -25 -60 -30Z" {...F("maroon")} />
      <path d="M-62.4 -29Q-49 -25.6 -36 -26H36Q49 -25.6 62.4 -29L61.4 -31.4Q40 -33.4 27 -46.6H-27Q-40 -33.4 -61.4 -31.4Z" {...F("abode-tile")} />
      <path d={`${wavy(-47, 47, -30.6, 4, 1)}${wavy(-39, 39, -34.8, 4, 1)}${wavy(-33.6, 33.6, -39, 4, 1)}${wavy(-29.6, 29.6, -43, 4, 1)}`} {...S("abode-line", 0.9)} />
      <path d="M-30 -48.4q1.6 1.4 4 1.4h52q2.4 0 4-1.4l-1.4 4h-57.2z" {...F("abode-ridge")} />
      <path d="M-28.6 -44.8h57.2v0.9h-57.2z" {...F("abode-ridge")} />
      {/* The porch gable: a grey tiled edge over a dark red edge and a granite face. */}
      <path d="M0 -51.4Q12 -36.6 33 -27.6L30.4 -24.4H-30.4L-33 -27.6Q-12 -36.6 0 -51.4Z" {...F("abode-ridge")} />
      <path d="M0 -48.4Q12 -35 31 -26.6L28 -24H-28L-31 -26.6Q-12 -35 0 -48.4Z" {...F("maroon")} />
      <path d="M0 -44.8Q10.6 -33.4 25.4 -26V-23.6H-25.4V-26Q-10.6 -33.4 0 -44.8Z" {...F("granite-light")} />
      <Manji x={0} y={-36.4} u={0.92} c="ink" />
      <text x="0" y="-27.6" textAnchor="middle" fontSize="5.2" fontWeight="800" letterSpacing="0.9" style={v("ink")}>
        靜思精舍
      </text>
      {/* The ridge end: a low rounded cap over the point of the gable, with three round tile ends. */}
      <path d="M-7.4 -47Q-5.4 -48.6 -5.2 -50.4Q-4.8 -53.2 0 -53.2Q4.8 -53.2 5.2 -50.4Q5.4 -48.6 7.4 -47L4.6 -45.4Q1.6 -47.6 0 -49Q-1.6 -47.6 -4.6 -45.4Z" {...F("abode-ridge")} />
      {[[-2.7, -50], [0, -51.3], [2.7, -50]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1" {...F("abode-line")} />
      ))}
      {/* Inside the porch: the wall in shade, the door and a bell-shaped relief on each side. */}
      <path d="M-25 -4v-19.8h50v19.8z" {...F("granite-dark")} />
      <path d="M-6.4 -4v-17h12.8v17z" {...F("maroon")} />
      <path d="M0 -4v-17M-6.4 -15.4h12.8M-6.4 -9.6h12.8" {...S("shutter", 0.7, 0.8)} />
      {[-1, 1].map((k) => (
        <path key={k} transform={`translate(${k * 10.6} 0)`} d="M-2.6 -10.4Q-1.6 -12 -1.6 -14.4Q-1.6 -16.6 0 -16.6Q1.6 -16.6 1.6 -14.4Q1.6 -12 2.6 -10.4Z" {...F("maroon")} />
      ))}
      {/* Four white columns with dark bands. */}
      {[-22, -14.6, 14.6, 22].map((x) => (
        <g key={x}>
          <path d={`M${x - 2} -3v-21h4v21z`} {...F("white")} />
          <path d={`M${x + 0.8} -3v-21h1.2v21z`} {...F("wall-shade")} />
          <path d={`M${x - 2} -20.6h4v1.2h-4zM${x - 2} -17.8h4v1.2h-4zM${x - 2.6} -4.6h5.2v2h-5.2z`} {...F("maroon")} />
        </g>
      ))}
      {open &&
        [-1, 1].map((k) => (
          <g key={k} transform={`translate(${k * 18.3} -23.6)`}>
            <path d="M0 0v2.4" {...S("ink", 0.6)} />
            <path d="M-2 4.6q0 -2.4 2 -2.4t2 2.4t-2 2.4t-2 -2.4z" {...F("lamp")} />
            <path d="M-1.2 2h2.4v0.8h-2.4zM-1.2 6.4h2.4v0.8h-2.4z" {...F("maroon")} />
          </g>
        ))}
      {/* Broad steps and the low red railings. */}
      <path d="M-27 2v-2.4h54v2.4z" {...F("stone-dark")} />
      <path d="M-25 -0.4v-2.2h50v2.2z" {...F("stone")} />
      {[-1, 1].map((k) => (
        <path key={k} d={`M${k * 28} -9.4H${k * 55}M${k * 28} -6.6H${k * 55}M${k * 28} -10.2v6.4M${k * 37} -10.2v6.4M${k * 46} -10.2v6.4M${k * 55} -10.2v6.4`} {...S("shutter", 1.2)} />
      ))}
      {/* Clipped pines on either side. */}
      {[-1, 1].map((k) => (
        <g key={k} transform={`translate(${k * 49} 1.4) scale(${k} 1)`}>
          <path d="M-0.4 0Q-2.4 -7 0.6 -12Q2 -15 1 -19" {...S("trunk", 1.7)} />
          <ellipse cx="2" cy="-8.8" rx="6.4" ry="2.3" {...F("forest-dark")} />
          <ellipse cx="-1.8" cy="-13.4" rx="5.8" ry="2.3" {...F("forest")} />
          <ellipse cx="1.4" cy="-18.4" rx="4.8" ry="2.6" {...F("forest-dark")} />
        </g>
      ))}
    </g>
  );
}

/** The green mountains behind 靜思精舍, a strip of mist across them. Drawn from their foot at (0, 0). */
function Mountains() {
  return (
    <g pointerEvents="none">
      <path d="M-118 4Q-98 -18 -80 -34Q-66 -48 -50 -34Q-30 -62 -6 -78Q8 -86 22 -72Q36 -58 48 -44Q62 -56 78 -40Q98 -20 118 4Q60 14 0 14Q-60 14 -118 4Z" {...F("forest-dark")} />
      <path d="M-104 6Q-84 -14 -66 -24Q-50 -32 -34 -16Q-14 -44 8 -54Q26 -58 44 -28Q60 -38 76 -22Q92 -6 104 6Q50 14 0 14Q-50 14 -104 6Z" {...F("forest")} />
      <path d="M-84 -20q8-6 18-3q8-8 20-3q12-6 22 0q10-3 16 3q-10 5-24 3q-14 5-28 1q-14 4-24-1zM22 -42q7-5 15-2q8-6 17-1q9-3 15 3q-9 4-20 2q-14 4-27-2z" fill={WHITE} fillOpacity={0.72} />
    </g>
  );
}

/** 阿福's information desk by the dock: a small counter under a striped awning. The counter only; 阿福 stands beside it. */
function InfoDesk() {
  return (
    <g pointerEvents="none">
      <ellipse cx="0" cy="0.6" rx="17" ry="2.6" {...GROUND} />
      <path d="M-13 0v-27h1.8v27zM11.2 0v-27H13v27z" {...F("wood-dark")} />
      <path d="M-15 0v-11h30v11z" {...F("wood")} />
      <path d="M-16 -11h32v2.6h-32z" {...F("wood-dark")} />
      <circle cx="0" cy="-5" r="3.6" {...F("blue")} />
      <text x="0" y="-2.9" textAnchor="middle" fontSize="6" fontWeight="800" fill={WHITE}>?</text>
      <path d="M-17 -25l3-7h28l3 7z" {...F("yellow")} />
      <path d="M-9.6 -25l1.6-7h5.4l-0.6 7zM3.2 -25l-0.6-7h5.4l1.6 7z" fill={WHITE} />
      <path d={scallops(-17, 17, -25.2, 3.4)} {...F("yellow")} />
    </g>
  );
}
/** Where the desk stands; 阿福 is a step to its right. */
export const DESK: Point = { x: 182, y: 912 };

/** The six stage buildings in STAGES order, and how much bigger than drawn each stands on the map. */
const BUILDING_ART: [() => ReactNode, number][] = [
  [BookHouse, 1.22],
  [LoveHomes, 1.2],
  [Station, 1.2],
  [BambooHut, 1.26],
  [Kitchen, 1.22],
  [Warehouse, 1.3],
];
const ABODE_SCALE = 1.2;

// ---------------------------------------------------------------- the map

export interface Place {
  /** Middle of the front wall, where the building stands. */
  at: Point;
  /** Roughly how tall it is, so its sign can sit just above it. */
  height: number;
}

/** Stage buildings in STAGES order, then the summit. */
export const PLACES: Place[] = [
  { at: { x: 372, y: 322 }, height: 66 }, // 靜思書軒
  { at: { x: 124, y: 812 }, height: 50 }, // 大愛屋
  { at: { x: 138, y: 696 }, height: 54 }, // 環保站
  { at: { x: 368, y: 486 }, height: 70 }, // 竹林小屋
  { at: { x: 372, y: 742 }, height: 72 }, // 香積廚房
  { at: { x: 344, y: 856 }, height: 50 }, // 物資倉庫
  { at: { x: 250, y: 140 }, height: 70 }, // 靜思精舍
];

/** Places with something to do but no mini-game stamp. */
export type ExtraId = "hall" | "care";
export const EXTRAS: { id: ExtraId; name: string; does: string; at: Point; height: number }[] = [
  { id: "hall", name: "靜思堂", does: "每日好話", at: { x: 138, y: 338 }, height: 80 },
  { id: "care", name: "長照據點", does: "陪長輩動一動", at: { x: 124, y: 508 }, height: 54 },
];
const EXTRA_ART: Record<ExtraId, [() => ReactNode, number]> = { hall: [Hall, 1.08], care: [CareCentre, 1.16] };
/** One building on its own, for a sheet: SITES order (the stages, 靜思精舍, then EXTRAS). Feet at (0, 0). */
export function PlaceArt({ i }: { i: number }) {
  if (i === PLACES.length - 1)
    return (
      <>
        <g transform="translate(0 -16)">
          <Mountains />
        </g>
        <g transform={`scale(${ABODE_SCALE})`}>
          <Abode open={false} />
        </g>
      </>
    );
  const [Art, k] = i >= PLACES.length ? EXTRA_ART[EXTRAS[i - PLACES.length].id] : BUILDING_ART[i];
  return (
    <g transform={`scale(${k})`}>
      <Art />
    </g>
  );
}

/** Middle of the island, where the sea bands around it are scaled from. */
export const ISLAND_MID: Point = { x: 250, y: 495 };
const scaleIsland = (sx: number, sy: number) =>
  `translate(${ISLAND_MID.x} ${ISLAND_MID.y}) scale(${sx} ${sy}) translate(${-ISLAND_MID.x} ${-ISLAND_MID.y})`;

/** Street lanterns along the main path (not the six stamp lanterns). */
export const LANTERN_POSTS: Point[] = ([[836, -18], [746, -18], [672, 18], [548, -19], [430, 18]] as const).map(([y, d]) => ({ x: Math.round(pathX(TRUNK, y) + d), y }));

/** Where the six path lanterns stand, in stamp order, either side of the path up to 靜思精舍. */
export const LANTERNS: Point[] = [312, 294, 276, 258, 240, 222].map((y, i) => ({ x: Math.round(pathX(SUMMIT_PATH, y) + (i % 2 ? 18 : -18)), y }));

// ---- the computer view: where things stand once the island lies on its side

/** On a computer: where each building is drawn (view units), in PLACES order, then EXTRAS. */
const LAND_BUILDINGS: Point[] = [
  { x: 704, y: 392 },
  { x: 204, y: 172 },
  { x: 312, y: 130 },
  { x: 548, y: 420 },
  { x: 334, y: 420 },
  { x: 196, y: 384 },
  { x: 848, y: 228 },
  { x: 656, y: 140 },
  { x: 486, y: 162 },
];
/** Index of EXTRAS[0] in buildingView. */
export const EXTRA_BASE = 7;
const siteOf = (i: number): { at: Point; height: number } => (i >= EXTRA_BASE ? EXTRAS[i - EXTRA_BASE] : PLACES[i]);
/** Where building i (PLACES order, then EXTRAS) is drawn: the middle of its front. */
export const buildingView = (i: number, land: boolean): Point => (land ? LAND_BUILDINGS[i] : siteOf(i).at);

/** Where to stand to go in: just in front of building i's door, in map units. */
export function doorOf(i: number, land: boolean): Point {
  if (i === PLACES.length - 1) return { x: PLACES[i].at.x, y: PLACES[i].at.y + 12 };
  const p = buildingView(i, land);
  return fromView({ x: p.x, y: p.y + 12 }, land);
}

/** A box on the map, in map units: x0..x1 across, y0..y1 down. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * How far each building's drawing reaches left and right of where it stands,
 * and up from there, on the map (art size times its scale), in buildingView
 * order: PLACES order, then EXTRAS.
 */
const BUILDING_REACH: [number, number][] = [
  [62, 60],
  [54, 54],
  [56, 63],
  [53, 40],
  [58, 56],
  [56, 47],
  [70, 70],
  [65, 65],
  [58, 56],
];

/** A box drawn in the view, as a box on the map. */
const viewBoxToMap = (b: Box, land: boolean): Box =>
  land ? { x0: b.y0, x1: b.y1, y0: MAP_H - b.x1, y1: MAP_H - b.x0 } : b;

/**
 * The ground each building (and the welcome arch's pillars) covers where it is
 * drawn, in map units, so nobody walks over a house. Buildings stand in
 * different spots on a phone and a computer, so each view has its own; the
 * door points just in front stay free.
 */
export function footprints(land: boolean): Box[] {
  const boxes: Box[] = BUILDING_REACH.map(([l, r], i) => {
    const p = buildingView(i, land);
    return viewBoxToMap({ x0: p.x - l, x1: p.x + r, y0: p.y - siteOf(i).height + 6, y1: p.y - 1 }, land);
  });
  // The arch's two pillars (the arch stands on the phone's map only).
  if (!land) for (const dx of [-18, 18]) boxes.push({ x0: GATE.x + dx - 3.5, x1: GATE.x + dx + 3.5, y0: GATE.y - 26, y1: GATE.y + 1 });
  // The cinema (cloth down to the stools), the 靜思語 book and the 大竹筒: nobody ends up hidden behind them.
  const add = (at: Point, half: number, up: number, down: number) => {
    const c = toView(at, land);
    boxes.push(viewBoxToMap({ x0: c.x - half, x1: c.x + half, y0: c.y - up, y1: c.y + down }, land));
  };
  add(cinemaAt(land), 29, 36, 10);
  add(wordsAt(land), 24, 30, 1);
  add(GIVING, 9, 20, 1);
  const d = toView(DESK, land);
  boxes.push(viewBoxToMap({ x0: d.x - 16, x1: d.x + 16, y0: d.y - 12, y1: d.y }, land));
  return boxes;
}

/** The paths as drawn in a view, in map units: the main path, branches, and the summit path. */
export function roadLines(land: boolean): Point[][] {
  return [TRUNK, SUMMIT_PATH, ...branches(land)];
}

/** Where stamp lantern i is drawn. */
export const lanternView = (i: number, land: boolean): Point => toView(LANTERNS[i], land);
/** Computer view: trees moved off a building or road, by index in TREES. */
const LAND_TREES: Record<number, Point> = {
  5: { x: 806, y: 398 },
  9: { x: 420, y: 458 },
  10: { x: 408, y: 448 },
  13: { x: 270, y: 452 },
  14: { x: 116, y: 388 },
  15: { x: 104, y: 372 },
};
/** Computer view: the bamboo grove, around the hut. */
const LAND_BAMBOO: Point[] = [
  { x: 604, y: 388 },
  { x: 616, y: 404 },
  { x: 606, y: 422 },
  { x: 618, y: 438 },
  { x: 630, y: 424 },
];
/** Where street lantern post i is drawn. */
export const lanternPostView = (i: number, land: boolean): Point => toView(LANTERN_POSTS[i], land);

function PathLantern({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {lit && <circle cx="0" cy="-15" r="9" fill="#fff1b8" opacity={0.6} />}
      <ellipse cx="0.8" cy="0.6" rx="3.8" ry="1.1" {...GROUND} />
      <path d="M-2.6 0.6l0.4-2.8h4.4l0.4 2.8z" {...F("post")} />
      <path d="M-0.7 -2.4v-9.6h1.4v9.6z" {...F("post")} />
      <path d="M-3.6 -15.4c0-2.6 1.4-4 3.6-4s3.6 1.4 3.6 4s-1.4 4-3.6 4s-3.6-1.4-3.6-4z" style={{ fill: lit ? C("lantern") : C("lantern-off") }} />
      {lit && <path d="M-1.2 -17.4h2.4v4h-2.4z" fill="#fff1b8" />}
      <path d="M0.8 -19.2c1.6 0.6 2.8 1.8 2.8 3.8s-1.2 3.2-2.8 3.8c0.4-1 0.6-2.4 0.6-3.8s-0.2-2.8-0.6-3.8z" {...SHADE} />
      <path d="M-2.4 -20.2h4.8v1.2h-4.8zM-2.4 -12h4.8v1.2h-4.8z" {...F(lit ? "yellow" : "post")} />
    </g>
  );
}

/** Little white wave marks on the open water: [x, y, size]. */
const WAVES: number[][] = [
  [24, 60, 1],
  [440, 30, 1],
  [170, 14, 0.8],
  [12, 300, 0.9],
  [490, 260, 0.8],
  [488, 440, 1],
  [10, 500, 0.8],
  [12, 740, 1],
  [492, 660, 0.8],
  [490, 900, 1],
  [16, 930, 0.8],
  [130, 986, 1],
  [420, 980, 0.9],
  [60, 975, 0.8],
];

/** Trees, in groups: [x, y, kind, size]. The round tree KITE_TREE_INDEX holds the kite. */
const TREES: [number, number, "round" | "pine" | "palm", number][] = [
  // Cone trees on the slopes below 靜思精舍.
  [112, 190, "pine", 0.9],
  [92, 214, "pine", 0.72],
  [128, 214, "pine", 0.62],
  [398, 182, "pine", 0.92],
  [418, 206, "pine", 0.72],
  [384, 208, "pine", 0.6],
  // By the bookshop and 靜思堂.
  [446, 392, "round", 0.8],
  [50, 402, "round", 0.8],
  // The kite tree, south-west of the bridge.
  [212, 664, "round", 0.95],
  // River banks.
  [448, 596, "round", 0.85],
  [432, 606, "round", 0.62],
  [46, 566, "round", 0.85],
  [44, 700, "round", 0.8],
  [454, 690, "pine", 0.8],
  // Palms on the beach.
  [402, 846, "palm", 0.85],
  [390, 860, "palm", 0.64],
  [84, 850, "palm", 0.8],
];
/** Index in TREES of the tree the kite gets caught in (KITE_TREE in quests.ts). */
export const KITE_TREE_INDEX = 8;

/** The bamboo grove around the hut. */
const BAMBOO: number[][] = [
  [434, 482],
  [446, 498],
  [436, 514],
  [446, 466],
  [434, 530],
];

/** Tappable flowers, in small beds. */
const FLOWERS: [number, number, string][] = [
  [180, 430, "var(--isle-coral)"],
  [189, 435, "#ffffff"],
  [312, 402, "var(--isle-yellow)"],
  [304, 407, "var(--isle-pink)"],
  [186, 574, "var(--isle-pink)"],
  [196, 579, "#ffffff"],
  [212, 930, "var(--isle-coral)"],
];

/** Grass tufts, a few at a time. */
const TUFTS: number[][] = [
  [176, 926],
  [184, 931],
  [420, 650],
  [430, 656],
  [204, 462],
  [330, 262],
  [60, 640],
  [214, 806],
];

/** Flat patches on the grass: [cx, cy, rx, ry, seed], darker then lighter. */
const GRASS_DARK: number[][] = [
  [130, 372, 74, 34, 1],
  [372, 372, 70, 32, 2],
  [372, 520, 72, 36, 3],
  [140, 716, 72, 32, 4],
  [250, 930, 74, 20, 5],
  [180, 640, 26, 12, 7],
];
const GRASS_LIGHT: number[][] = [
  [132, 524, 76, 36, 11],
  [372, 740, 70, 32, 12],
  [132, 822, 58, 24, 13],
  [340, 868, 54, 22, 14],
  [300, 650, 30, 12, 16],
];

/** A few pebbles along the edges of the main path, as dots. */
const PEBBLES = (() => {
  const r = rng(77);
  let d = "";
  for (let i = 0; i < TRUNK.length - 1; i += 7) {
    const a = TRUNK[i];
    const b = TRUNK[i + 1];
    const t = 0.3 + r() * 0.4;
    const side = (i / 7) % 2 ? 1 : -1;
    d += `M${f1(a.x + (b.x - a.x) * t + side * (3 + r() * 2.4))} ${f1(a.y + (b.y - a.y) * t)}h0.01`;
  }
  return d;
})();

/** The buildings in drawing order, north to south. */
const BUILDING_ORDER = [6, 7, 0, 8, 3, 2, 4, 1, 5];

/** Grass flicks at view spots: short upright blades, drawn as one path. */
const flicks = (pts: Point[]) => pts.map(({ x, y }) => `M${x} ${y}l-1-3M${f1(x + 2.2)} ${y}l0.3-3.8M${f1(x + 4.2)} ${y}l1.2-2.6`).join("");
const MEADOW_PTS: Point[] = [
  [150, 262], [320, 286], [96, 262], [210, 470], [320, 440], [440, 440], [60, 470], [300, 556], [90, 590], [340, 640],
  [80, 650], [440, 740], [210, 700], [62, 770], [440, 800], [200, 900], [320, 940], [300, 700], [400, 262], [190, 580],
].map(([x, y]) => ({ x, y }));
/** Small grass flicks scattered over the meadow. */
const MEADOW = flicks(MEADOW_PTS);
const MEADOW_LAND = flicks(MEADOW_PTS.map((p) => toView(p, true)));

/** Rocks on the beach and one by the river: [x, y]. */
const ROCKS: number[][] = [
  [408, 884],
  [92, 884],
  [334, 598],
];
/** Where the reeds grow on the river's north bank. */
const REEDS: Point = { x: 300, y: 568 };
/** The dock's two posts in the water, and how far out it reaches. */
const DOCK_POSTS = [237, 263];
const DOCK_END = 996;

/** The river's reeds by the bridge: upright stems at (0, 0). */
function Reeds() {
  return (
    <>
      <path d="M-3 0v-9M0 1v-12M3 0v-8" {...S("grass-deep", 1.6)} />
      <path d="M0 -10.6v-2.8" {...S("trunk", 2.2)} />
    </>
  );
}

/** A dock post standing in the water at (0, 0). */
function DockPost() {
  return (
    <>
      <ellipse cx="0" cy="0.4" rx="4.6" ry="1.6" {...S("wave", 1, 0.9)} />
      <path d="M-1.6 0v-14h3.2v14z" {...F("trunk")} />
    </>
  );
}

/** One building drawn a little larger than its art, with a big tap target. */
function BuildingAt({ i, p, lit }: { i: number; p: Point; lit: number }) {
  if (i >= EXTRA_BASE) {
    const spot = EXTRAS[i - EXTRA_BASE];
    const [Art, k] = EXTRA_ART[spot.id];
    return (
      <g transform={`translate(${p.x} ${p.y})`}>
        <g data-kind="extra" data-extra={spot.id}>
          <g transform={`scale(${k})`}>
            <Art />
          </g>
          <rect x="-58" y={-spot.height - 6} width="116" height={spot.height + 14} fill="transparent" />
        </g>
      </g>
    );
  }
  if (i === PLACES.length - 1) {
    return (
      <g transform={`translate(${p.x} ${p.y})`}>
        <g transform="translate(0 -20)">
          <Mountains />
        </g>
        <g data-kind="building" data-stop={i}>
          <g transform={`scale(${ABODE_SCALE})`}>
            <Abode open={lit >= CARD_STAMPS} />
          </g>
          <rect x="-66" y="-70" width="132" height="80" fill="transparent" />
        </g>
      </g>
    );
  }
  const [Art, k] = BUILDING_ART[i];
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g data-kind="building" data-stop={i}>
        <g transform={`scale(${k})`}>
          <Art />
        </g>
        <rect x="-58" y={-PLACES[i].height - 6} width="116" height={PLACES[i].height + 14} fill="transparent" />
      </g>
    </g>
  );
}

/** Welcome arch on the way up to the Abode, with a small grey tiled top; always open. */
function Gate({ p }: { p: Point }) {
  return (
    <g transform={`translate(${p.x} ${p.y})`} pointerEvents="none">
      <ellipse cx="-17" cy="0.8" rx="4" ry="1.1" {...GROUND} />
      <ellipse cx="19" cy="0.8" rx="4" ry="1.1" {...GROUND} />
      <path d="M-19.6 0v-29h3.2v29zM16.4 0v-29h3.2v29z" {...F("wall")} />
      <path d="M-17.6 0v-29h1.2v29zM18.4 0v-29h1.2v29z" {...F("wall-shade")} />
      <path d="M-21 0.6l0.4-3h5.2l0.4 3zM15 0.6l0.4-3h5.2l0.4 3z" {...F("stone-dark")} />
      <path d="M-17 -25.6h34v3h-34z" {...F("door")} />
      <path d="M-25 -28.6q2 1.2 5 1.2h40q3 0 5-1.2l-2.4-4.2c-8-1.6-37.2-1.6-45.2 0z" {...F("roof-grey")} />
      <path d="M-20 -27.4h40v1.6h-40z" {...F("roof-dark")} />
      <path d={wavy(-18, 18, -31, 4, 0.9)} {...S("tile", 1)} />
    </g>
  );
}

/**
 * Everything that stays still: sea, land, river, paths, buildings, trees.
 * `land`: the computer view, with the ground turned on its side and
 * everything standing on it drawn upright, nearer (lower) things in front.
 */
export const IslandBackground = memo(function IslandBackground({ lit, land = false }: { lit: number; land?: boolean }) {
  const allPaths = [TRUNK, ...branches(land)];
  const river = smoothD(RIVER);
  const { w, h } = viewSize(land);
  const V = (x: number, y: number) => toView({ x, y }, land);
  const waves = WAVES.map(([x, y, k], i) => {
    const p = V(x, y);
    return (
      <g key={i} transform={`translate(${p.x} ${p.y}) scale(${k})`}>
        <path d="M-6 0q3-3 6 0q3-3 6 0" {...S("wave", 1.5, 0.9)} />
      </g>
    );
  });
  const rocks = [
    <Rock key="r1" {...V(ROCKS[0][0], ROCKS[0][1])} s={0.8} seed={3} />,
    <Rock key="r2" {...V(ROCKS[1][0], ROCKS[1][1])} s={0.6} seed={5} />,
    <Rock key="r3" {...V(ROCKS[2][0], ROCKS[2][1])} s={0.5} seed={9} />,
  ];
  const sprouts = [0, 1, 2].flatMap((r) =>
    [0, 1, 2, 3].map((c) => {
      const p = V(GARDEN.x + 7 + c * 6.2, GARDEN.y + 10.6 + r * 13);
      return <path key={`sp${r}${c}`} d={`M${p.x} ${p.y}q-3.4-0.6-3.8-4q3.4 0.2 3.8 2.6q0.4-3.4 4-3.8q-0.2 4.2-4 5.2z`} {...F(c % 2 ? "tree" : "grass-deep")} />;
    })
  );
  const flowers = FLOWERS.map(([x, y, c], i) => <Flower key={`fl${i}`} {...V(x, y)} c={c} />);
  const tufts = TUFTS.map(([x, y], i) => <Grass key={`tu${i}`} {...V(x, y)} />);
  const trees = TREES.map(([x, y, k, s], i) => <Tree key={`t${i}`} {...((land && LAND_TREES[i]) || V(x, y))} kind={k} s={s} kite={i === KITE_TREE_INDEX} />);
  const bamboo = BAMBOO.map(([x, y], i) => <Tree key={`b${i}`} {...(land ? LAND_BAMBOO[i] : V(x, y))} kind="bamboo" s={0.9} />);
  const posts = LANTERN_POSTS.map((_, i) => <LanternPost key={`lp${i}`} {...lanternPostView(i, land)} />);
  const buildings = BUILDING_ORDER.map((i) => (
    <BuildingAt key={`h${i}`} i={i} p={buildingView(i, land)} lit={lit} />
  ));
  const gate = <Gate key="gate" p={GATE} />;
  const desk = (
    <g key="desk" transform={at(DESK, land)}>
      <InfoDesk />
    </g>
  );
  const lamps = LANTERNS.map((_, i) => <PathLantern key={`pl${i}`} {...lanternView(i, land)} lit={i < lit} />);

  /** Computer view: what stands on the island, sorted so nearer things are drawn in front. */
  const standing = () => {
    const keyed = (nodes: ReactNode[], y: (i: number) => number) => nodes.map((n, i) => ({ n, y: y(i) }));
    const all = [
      ...keyed(rocks, (i) => V(ROCKS[i][0], ROCKS[i][1]).y),
      ...keyed(flowers, (i) => V(FLOWERS[i][0], FLOWERS[i][1]).y),
      ...keyed(tufts, (i) => V(TUFTS[i][0], TUFTS[i][1]).y),
      ...keyed(trees, (i) => (LAND_TREES[i] ?? V(TREES[i][0], TREES[i][1])).y),
      ...keyed(bamboo, (i) => LAND_BAMBOO[i].y),
      ...keyed(posts, (i) => lanternPostView(i, true).y),
      ...keyed(buildings, (i) => buildingView(BUILDING_ORDER[i], true).y),
      { n: desk, y: V(DESK.x, DESK.y).y },
      ...keyed(lamps, (i) => lanternView(i, true).y),
    ];
    return all.sort((a, b) => a.y - b.y).map((a) => a.n);
  };

  return (
    <>
      <defs>
        <clipPath id="isle-land">
          <path d={ISLAND_PATH} />
        </clipPath>
        {/* The river runs out over the beach and stops at the water. */}
        <clipPath id="isle-shore">
          <path d={ISLAND_PATH} transform={scaleIsland(1.042, 1.027)} />
        </clipPath>
      </defs>

      <rect width={w} height={h} style={v("sea-deep")} data-kind="sea" />

      <g transform={land ? LAND_TURN : undefined}>
        <g pointerEvents="none">
          {/* Open water: a lighter band of sea around the island, little white wave marks. */}
          <path d={ISLAND_PATH} transform={scaleIsland(1.17, 1.1)} style={v("sea")} />
          {!land && waves}
          {/* The shallows with a dashed line of foam, then the beach. */}
          <path d={ISLAND_PATH} transform={scaleIsland(1.09, 1.058)} style={v("shallow")} />
          <path d={ISLAND_PATH} transform={scaleIsland(1.068, 1.044)} {...S("wave", 1.8, 0.95)} strokeDasharray="16 9 6 9" />
          <path d={ISLAND_PATH} transform={scaleIsland(1.042, 1.027)} style={v("sand-dark")} />
          <path d={ISLAND_PATH} transform={scaleIsland(1.034, 1.022)} style={v("sand")} />
        </g>
        <path d={ISLAND_PATH} style={v("grass")} data-land="" />
        <g pointerEvents="none">
          <g clipPath="url(#isle-land)">
            {GRASS_DARK.map(([cx, cy, rx, ry, s]) => (
              <path key={s} d={blob(cx, cy, rx, ry, 8, s * 13, 0.08)} style={v("grass-dark")} />
            ))}
            {GRASS_LIGHT.map(([cx, cy, rx, ry, s]) => (
              <path key={s} d={blob(cx, cy, rx, ry, 7, s * 13, 0.08)} style={v("grass-light")} />
            ))}
            {!land && <path d={MEADOW} {...S("grass-deep", 1)} />}
          </g>

          {/* The hill under the summit: a lighter rise with a darker front band. */}
          <g clipPath="url(#isle-land)">
            {land ? (
              // Turned on its side, a front band would read as a stray stripe: a round rise instead.
              <path d={blob(250, 96, 196, 176, 9, 31, 0.05)} style={v("hill")} />
            ) : (
              <>
                <path d="M0 0H500V300C440 282 330 296 250 288C170 296 60 282 0 300Z" style={v("hill")} />
                <path d="M0 300C60 282 170 296 250 288C330 296 440 282 500 300V310C440 292 330 306 250 298C170 306 60 292 0 310Z" style={v("grass-dark")} />
                <path d="M70 218C130 196 190 214 250 206C310 214 370 196 430 218C380 236 310 226 250 230C190 226 120 236 70 218Z" style={v("hill-top")} />
              </>
            )}
          </g>

          {/* River: sandy banks, the water, a few white ripples, a lily pad and reeds. */}
          <g clipPath="url(#isle-shore)">
            <path d={river} {...S("sand", 26)} />
            <path d={river} {...S("river", 17)} />
          </g>
          <path d="M70 623c6-2 10-3 16-4M330 578c6-2 10-3 14-5M404 563c4-1.4 7-2.2 11-3M180 601c4 0.4 7 0.4 10 0" {...S("wave", 1.4, 0.9)} />
          <ellipse cx="146" cy="607" rx="4" ry="2.4" {...F("tree")} />
          <circle cx="147" cy="606" r="1.3" {...F("pink")} />
          <ellipse cx="154" cy="609.4" rx="2.6" ry="1.5" {...F("tree-dark")} />
          {!land && (
            <g transform={`translate(${REEDS.x} ${REEDS.y})`}>
              <Reeds />
            </g>
          )}

          {/* Paths: a soft darker band under each, then the cream path, then a few pebbles. */}
          <g transform={land ? "translate(1.4 0)" : "translate(0 1.4)"}>
            {allPaths.map((p, i) => (
              <path key={`e${i}`} d={pathD(p)} {...S("grass-dark", i ? 9.6 : 14.2)} />
            ))}
            <path d={pathD(SUMMIT_PATH)} {...S("grass-dark", 12.4)} />
          </g>
          {allPaths.map((p, i) => (
            <path key={`f${i}`} d={pathD(p)} {...S("path", i ? 9.6 : 14.2)} />
          ))}
          <path d={pathD(SUMMIT_PATH)} {...S("path", 12.4)} />
          <path d={PEBBLES} {...S("path-dark", 1.8)} />
          {[172, 196, 220, 244, 268, 292, 316].map((y) => (
            <path key={y} d={`M${f1(pathX(SUMMIT_PATH, y) - 5.6)} ${y}q5.6 0.8 11.2 0`} {...S("path-dark", 1.2)} />
          ))}
          {/* Paved squares at the crossings. */}
          {PLAZAS.map(([x, y, r]) => (
            <g key={y}>
              <circle cx={x} cy={y} r={r} {...F("path")} />
              <circle cx={x} cy={y} r={r - 5} {...S("path-dark", 1.2)} />
              {r > 20 && (
                <>
                  <circle cx={x} cy={y} r={r * 0.42} {...S("path-dark", 1.2)} />
                  {Array.from({ length: 12 }, (_, i) => {
                    const a = (i * Math.PI) / 6;
                    return <path key={i} d={`M${f1(x + Math.cos(a) * r * 0.42)} ${f1(y + Math.sin(a) * r * 0.42)}L${f1(x + Math.cos(a) * (r - 5))} ${f1(y + Math.sin(a) * (r - 5))}`} {...S("path-dark", 1)} />;
                  })}
                </>
              )}
            </g>
          ))}
          {/* The vegetable patch: soil in rows. */}
          <rect x={GARDEN.x} y={GARDEN.y} width={GARDEN.w} height={GARDEN.h} rx="7" {...F("wood")} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={GARDEN.x + 3.5} y={GARDEN.y + 4.5 + i * 13} width={GARDEN.w - 7} height="8.4" rx="4" {...F("wood-dark")} />
          ))}

          {/* Bridge: planks, rails and posts. */}
          <g transform={land ? `translate(${BRIDGE.x + 2.4} ${BRIDGE.y - 1}) rotate(-79)` : `translate(${BRIDGE.x + 1} ${BRIDGE.y + 2.4}) rotate(-79)`}>
            <path d="M-21 -11h42v22h-42z" {...GROUND} />
          </g>
          <g transform={`translate(${BRIDGE.x} ${BRIDGE.y}) rotate(-79)`}>
            <path d="M-20.5 -9h41v18h-41z" {...F("wood-dark")} />
            {[-19.6, -14.6, -9.6, -4.6, 0.4, 5.4, 10.4, 15.4].map((x) => (
              <path key={x} d={`M${x} -8.6h4.2v17.2h-4.2z`} {...F("wood")} />
            ))}
            <path d="M-22 -11h44v2.2h-44zM-22 8.8h44v2.2h-44z" {...F("wood-dark")} />
            {[-21, 0, 21].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-10" r="2.1" {...F("trunk")} />
                <circle cx={x} cy="10" r="2.1" {...F("trunk")} />
              </g>
            ))}
          </g>

          {/* Dock: posts and planks. */}
          {!land &&
            DOCK_POSTS.map((x) => (
              <g key={x} transform={`translate(${x} ${DOCK_END})`}>
                <DockPost />
              </g>
            ))}
          <path d="M238 944h24v48h-24z" {...F("wood-dark")} />
          {[944.6, 950, 955.4, 960.8, 966.2, 971.6, 977, 982.4].map((y) => (
            <path key={y} d={`M239 ${y}h22v4.4h-22z`} {...F("wood")} />
          ))}
          <path d="M254 944h7v48h-7z" {...SHADE} />
          {!land && rocks}
        </g>
      </g>

      {land ? (
        <>
          {/* The ground bits that stand up, upright on the turned ground. */}
          <g pointerEvents="none">
            {waves}
            <path d={MEADOW_LAND} {...S("grass-deep", 1)} />
            {sprouts}
            <g transform={at(REEDS, true)}>
              <Reeds />
            </g>
            {DOCK_POSTS.map((x) => (
              <g key={x} transform={at({ x, y: DOCK_END }, true)}>
                <DockPost />
              </g>
            ))}
          </g>
          {standing()}
        </>
      ) : (
        <>
          {/* Flower beds and a few tufts. */}
          <g pointerEvents="none">
            {sprouts}
            {flowers}
            {tufts}
          </g>

          {/* Trees and the bamboo grove. */}
          {trees}
          {bamboo}

          <g pointerEvents="none">{posts}</g>

          {/* Buildings, drawn a little larger than their art. */}
          {buildings}
          {desk}
          {gate}
          {/* One lantern per stamp along the path up; each stamp lights one. */}
          {lamps}
        </>
      )}
    </>
  );
});

// ---------------------------------------------------------------- foreground

/** A flat white cloud: round puffs on a flat base, as in the 懶人包. */
const CLOUD = "M-22 4a5 5 0 0 1 3.4-7.4a8 8 0 0 1 12-5.6a10 10 0 0 1 17.4 1.4a7 7 0 0 1 9.4 5.6a4.4 4.4 0 0 1 2 6z";

function Cloud({ x, y, s = 1, delay }: { x: number; y: number; s?: number; delay: number }) {
  return (
    <g className="isle-cloud" style={{ animationDelay: `${delay}s` }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d={CLOUD} fill={WHITE} fillOpacity={0.95} />
      </g>
    </g>
  );
}

export function Clouds({ land = false }: { land?: boolean }) {
  // On a computer the clouds drift over the sea above and below the island, spread along it.
  return (
    <g pointerEvents="none">
      {land ? (
        <>
          <Cloud x={150} y={20} delay={0} />
          <Cloud x={520} y={486} s={0.8} delay={-16} />
          <Cloud x={860} y={18} s={0.7} delay={-30} />
        </>
      ) : (
        <>
          <Cloud x={70} y={40} delay={0} />
          <Cloud x={330} y={150} s={0.8} delay={-16} />
          <Cloud x={170} y={660} s={0.7} delay={-30} />
        </>
      )}
    </g>
  );
}

export function Boat({ land = false }: { land?: boolean }) {
  return (
    <g transform={at({ x: 300, y: 984 }, land)}>
      <g className="isle-boat" data-kind="boat" style={{ pointerEvents: "auto" }}>
        <path d="M-0.8 0v-26h1.6v26z" {...F("trunk")} />
        <path d="M2 -24c5 6 10 13 14 21h-14z" fill={WHITE} />
        <path d="M-2 -22c-4 6-8 12-11 18h11z" {...F("pink")} />
        <path d="M-20 0h40c-2 4-4 7-7 10h-26c-3-3-5-6-7-10z" {...F("coral")} />
        <path d="M-18.6 2.2h37.2v1.8h-37.2z" fill={WHITE} fillOpacity={0.9} />
      </g>
    </g>
  );
}

/** Small moving life: smoke, steam, gulls, butterflies and a jumping fish. */
export const Critters = memo(function Critters({ land = false }: { land?: boolean }) {
  return (
    <g pointerEvents="none">
      {/* Smoke from the workshop chimney and steam from the kitchen. */}
      {[
        [4, -20.5, -84],
      ].map(([b, dx, dy]) => {
        const { x, y } = buildingView(b, land);
        return [x + dx, y + dy];
      }).map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3.4" fill={WHITE} fillOpacity={0.95} className="isle-smoke" />
          <circle cx={x + 4} cy={y - 7} r="2.6" fill={WHITE} fillOpacity={0.95} className="isle-smoke" style={{ animationDelay: "1s" }} />
        </g>
      ))}
      {[
        [420, 52, 0],
        [14, 480, -6],
        [488, 760, -12],
      ].map(([x, y, d], i) => (
        <g key={i} transform={at({ x, y }, land)}>
          <g className="isle-gull" style={{ animationDelay: `${d}s` }}>
            <g data-kind="critter" data-critter="gull" style={{ pointerEvents: "auto" }}>
              <circle r="10" fill="transparent" />
              <path d="M-7 0.4q3.5-4.4 7 0q3.5-4.4 7 0" {...S("navy", 1.3)} />
            </g>
          </g>
        </g>
      ))}
      {[
        [206, 906, "var(--isle-coral)", 0],
        [300, 690, "var(--isle-yellow)", -2],
        [206, 390, "var(--isle-blue)", -4],
      ].map(([x, y, c, d], i) => (
        <g key={i} transform={at({ x: x as number, y: y as number }, land)}>
          <g className="isle-fly" style={{ animationDelay: `${d}s` }}>
            <g data-kind="critter" data-critter="butterfly" style={{ pointerEvents: "auto" }}>
              <circle r="10" fill="transparent" />
              <g className="isle-flap">
                <path d="M0 0c-4-5-7-3-6 0c-1 3 3 4 6 0zM0 0c4-5 7-3 6 0c1 3-3 4-6 0z" style={{ fill: c as string }} />
              </g>
            </g>
          </g>
        </g>
      ))}
      <g transform={at({ x: 150, y: 990 }, land)}>
        <g className="isle-fish">
          <path d="M-5 0c3-4 8-4 10 0c-2 4-7 4-10 0zM-5 0l-4-3v6z" {...F("coral")} />
          <circle cx="2.4" cy="-0.6" r="0.8" {...F("ink")} />
        </g>
      </g>
    </g>
  );
});

/** Falling petals over the summit once the island is cleared. */
export function Petals({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {[
        [-40, 0],
        [-10, -1.2],
        [24, -2.2],
        [46, -0.6],
        [4, -3],
      ].map(([dx, d], i) => (
        <g key={i} transform={`translate(${dx} -90)`}>
          <path d="M0 0c2-3 5-3 5 0s-3 4-5 0z" style={{ fill: i % 2 ? C("coral") : C("pink"), animationDelay: `${d}s` }} className="isle-petal" />
        </g>
      ))}
    </g>
  );
}

/** A pulsing ring and small flag where the character is heading. */
export function Target({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse rx="9" ry="4" fill="none" stroke={WHITE} strokeWidth={2} className="isle-target" />
      <ellipse rx="4.5" ry="2" {...F("accent")} opacity={0.5} />
      <g className="isle-flag">
        <path d="M-0.6 0v-16h1.2v16z" {...F("navy")} />
        <path d="M0.6 -16c3 0.6 6 1.6 9 3.5c-3 1.6-6 2.8-9 3.5z" {...F("accent")} />
      </g>
    </g>
  );
}

/** A lucky bag waiting to be found. */
export function Bag() {
  return (
    <g className="isle-bag">
      <ellipse cx="0.6" cy="9" rx="7" ry="2" {...GROUND} />
      <path d="M-4 -6l-2.4-4c4-1 8-1 12.4 0l-2 4z" {...F("coral")} />
      <path d="M-8 8c-2-8 2-12 5-14h6c3 2 7 6 5 14c-5 1.4-11 1.4-16 0z" {...F("coral")} />
      <path d="M3 -6c3 2 6.4 6 5 14c-1.6 0.4-3.2 0.7-5 0.8c1.4-5 1.4-10 0-14.8z" {...SHADE} />
      <rect x="-5" y="-7.2" width="10" height="2.4" rx="1.2" {...F("yellow")} />
      <text x="0" y="5" textAnchor="middle" fontSize="7" fontWeight="900" fill={WHITE}>
        福
      </text>
      {/* A larger invisible target, so the small bag is easy to tap. */}
      <circle r="16" fill="transparent" />
    </g>
  );
}

// ---------------------------------------------------------------- errands

export type QuestThing = "glasses" | "lunch" | "kite" | "can" | "paper" | "bottle" | "cane" | "heart" | "book" | "water" | "note";

/** Small things for the villagers' errands, drawn around (0, 0). */
export function QuestArt({ kind }: { kind: QuestThing }) {
  switch (kind) {
    case "glasses":
      return (
        <g>
          <circle cx="-4.2" cy="0" r="3.4" fill={WHITE} opacity={0.7} />
          <circle cx="4.2" cy="0" r="3.4" fill={WHITE} opacity={0.7} />
          <circle cx="-4.2" cy="0" r="3.4" fill="none" stroke="#7a5440" strokeWidth={1.3} />
          <circle cx="4.2" cy="0" r="3.4" fill="none" stroke="#7a5440" strokeWidth={1.3} />
          <path d="M-0.9 -0.4h1.8M-7.6 -0.8l-2.2-1.2M7.6 -0.8l2.2-1.2" stroke="#7a5440" strokeWidth={1.1} strokeLinecap="round" />
        </g>
      );
    case "lunch":
      return (
        <g>
          <path d="M-7 5v-9h14v9z" {...F("yellow")} />
          <path d="M2 5v-9h5v9z" {...SHADE} />
          <path d="M-7 -2.2v-3.2h14v3.2z" {...F("coral")} />
          <path d="M-3 -5.4c0-2.6 6-2.6 6 0" {...S("coral", 1.2)} />
        </g>
      );
    case "kite":
      return (
        <g>
          <path d="M0 -8l6 7-6 9-6-9z" {...F("coral")} />
          <path d="M0 -8l6 7-6 9z" {...SHADE} />
          <path d="M0 -8v16M-6 -1h12" stroke={WHITE} strokeWidth={0.8} opacity={0.85} />
          <path d="M0 8c-2 3 2 5 0 8s2 4 0 6" {...S("yellow-dark", 1.1)} />
        </g>
      );
    case "cane":
      return <path d="M-3 9L2 -5C3.4 -9.4 -2.6 -11 -4 -6.4" fill="none" stroke="#9a6b3f" strokeWidth={2.2} strokeLinecap="round" />;
    case "book":
      return (
        <g>
          <path d="M-7 4.4V-4.6Q-3.4 -6.6 0 -4.4Q3.4 -6.6 7 -4.6V4.4Q3.4 2.6 0 4.8Q-3.4 2.6 -7 4.4Z" {...F("blue")} />
          <path d="M-6 2.8V-5Q-3 -6.4 0 -4.2V3.4Q-3 1.4 -6 2.8ZM6 2.8V-5Q3 -6.4 0 -4.2V3.4Q3 1.4 6 2.8Z" fill={WHITE} />
          <path d="M-4.6 -2.8h3M-4.6 -0.8h3M1.6 -2.8h3M1.6 -0.8h3" {...S("wall-shade", 0.8)} />
        </g>
      );
    case "water":
      return (
        <g transform="translate(0.8 0.4) scale(0.86)">
          <path d="M4 -2.6Q9.4 -5.4 9 1.6Q8.4 4 4 3.4" {...S("blue-dark", 1.4)} />
          <path d="M-4.4 -3.6h9v8.2h-9z" {...F("blue")} />
          <path d="M-4.4 1.6L-9.6 -4.4L-8.4 -5.4L-4.4 -1.8z" {...F("blue")} />
          <path d="M-11 -3.4l1.8-3 2 1.6z" {...F("blue-dark")} />
        </g>
      );
    case "note":
      return (
        // A folded card standing a little open, a big heart on the front. No thin
        // lines meeting in the middle: in the round badge those looked like clock hands.
        <g transform="rotate(-8)">
          <path d="M-4.4 -7.4L6.8 -8.6V6L-4.4 7.4z" {...F("yellow-dark")} />
          <path d="M-7 -7h10.6a1 1 0 0 1 1 1V6.6a1 1 0 0 1 -1 1H-7z" {...F("yellow")} />
          <path d="M-1.2 3.8C-7.4 -0.4 -4.4 -5 -1.2 -2.2C2 -5 5 -0.4 -1.2 3.8Z" {...F("coral")} />
        </g>
      );
    case "heart":
      return <path d="M0 6.4C-11 -0.6 -5.6 -8.4 0 -3.4C5.6 -8.4 11 -0.6 0 6.4Z" {...F("coral")} />;
    case "can":
      return (
        <g transform="rotate(-70)">
          <path d="M-2.6 4.5v-9h5.2v9z" fill="#b7c3cf" />
          <path d="M-2.6 1.6v-3h5.2v3z" fill="#3561cf" />
        </g>
      );
    case "paper":
      return <path d="M-4.5 -2.5l3-2.2 3.6 1 2.4 2.6-1 3.2-3.4 1.6-3.6-1.4z" fill="#ffffff" />;
    case "bottle":
      return (
        <g transform="rotate(75)">
          <path d="M-2.4 3.4v-5.4c0-1 0.6-1.6 1.6-1.6h1.6c1 0 1.6 0.6 1.6 1.6v5.4c0 1-0.6 1.6-1.6 1.6h-1.6c-1 0-1.6-0.6-1.6-1.6z" fill="#cfe2f6" />
          <path d="M-1.2 -3.4v-2.2h2.4v2.2z" fill="#3561cf" />
        </g>
      );
  }
}

/**
 * The kite caught in the tree. (dx, dy) is the foot of the trunk seen from the
 * kite: it rocks about that point, so tree and kite sway as one.
 */
export function StuckKite({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g data-kind="quest" data-item="kite-tree" style={{ pointerEvents: "auto", transformBox: "view-box", transformOrigin: `${dx}px ${dy}px` }}>
        <g transform="rotate(-24) scale(1.35)">
          <QuestArt kind="kite" />
        </g>
        <g className="isle-quest-arrow">
          <path d="M-5 -27h10l-5 6z" {...F("coral")} />
        </g>
        {/* The whole tree takes the tap. */}
        <rect x={dx - 17} y={-16} width={34} height={dy + 20} fill="transparent" />
      </g>
    </g>
  );
}

/** An errand item lying on the map, with a soft ground shadow and a big tap target. */
export function QuestItem({ kind, item, x, y, from }: { kind: QuestThing; item: string; x: number; y: number; /** Floats down from here when it appears. */ from?: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        data-kind="quest"
        data-item={item}
        className={from ? "isle-kite-fall" : undefined}
        style={{ pointerEvents: "auto", ...(from && { ["--fx" as string]: `${from.x - x}px`, ["--fy" as string]: `${from.y - y}px` }) }}
      >
        {/* A soft pulsing ring and a bobbing arrow, so it's easy to spot. */}
        <circle cy="1" r="15" fill={WHITE} opacity={0.6} />
        <circle cy="1" r="15" fill="none" style={{ stroke: C("coral") }} strokeWidth={2} className="isle-quest-ping" />
        <ellipse cx="0" cy="8" rx="11" ry="2.6" {...GROUND} />
        <g className="isle-bag">
          <g transform="scale(1.75)">
            <QuestArt kind={kind} />
          </g>
        </g>
        <g className="isle-quest-arrow">
          <path d="M-5 -27h10l-5 6z" {...F("coral")} />
        </g>
        <circle r="22" fill="transparent" />
      </g>
    </g>
  );
}

/** Where the big bamboo bank (投竹筒) stands, by the main path at the entrance square. */
export const GIVING: Point = { x: 312, y: 912 };

/** A tall bamboo coin bank on a small cloth-covered table, after the bamboo tubes of 竹筒歲月. */
export function GivingBox() {
  return (
    <g data-kind="giving" style={{ pointerEvents: "auto" }}>
      <ellipse cx="0" cy="0.6" rx="17" ry="3" {...GROUND} />
      <path d="M-14 0v-9h28v9z" {...F("white")} />
      <path d="M9 0v-9h5v9z" {...SHADE} />
      <path d="M-15.4 -8.4v-3h30.8v3z" {...F("coral")} />
      {/* The tube, its joints, and the cut top with a coin slot. */}
      <path d="M-8.6 -11.4v-25h17.2v25z" {...F("tree")} />
      <path d="M4.6 -11.4v-25h4v25z" {...F("tree-dark")} />
      <path d="M-9.4 -14.6h18.8v1.8h-18.8zM-9.4 -34.4h18.8v1.8h-18.8z" {...F("tree-dark")} />
      <ellipse cx="0" cy="-36.4" rx="8.6" ry="2.9" {...F("bamboo")} />
      <path d="M-4.6 -37.1h9.2v1.4h-9.2z" {...F("ink")} />
      {/* A coin on its way in. */}
      <circle cx="0" cy="-42" r="3.4" {...F("yellow")} />
      <circle cx="0" cy="-42" r="2.1" {...S("yellow-dark", 0.7)} />
      {/* Paper label. */}
      <path d="M-4.4 -31.4h8.8v15.4h-8.8z" {...F("white")} />
      {["竹", "筒"].map((c, k) => (
        <text key={c} x="0" y={-25 + k * 7} textAnchor="middle" fontSize="6.4" fontWeight="800" style={v("coral-dark")}>
          {c}
        </text>
      ))}
      <rect x="-20" y="-46" width="40" height="50" fill="transparent" />
    </g>
  );
}

/** Where the cinema stands, in map units: clear of the bridge and the road behind it (and, on a computer, of the kitchen's sign). */
export const cinemaAt = (land: boolean): Point => ({ x: land ? 294 : 296, y: 643 });
/**
 * An old-time outdoor film show: a white cloth tied between two bamboo poles, a
 * string of bulbs, and a reel projector on a crate throwing its light past the stools.
 */
export function Cinema() {
  const stool = (x: number, y: number) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-3.4 0l0.8 -4h1.4l-0.6 4zM3.4 0l-0.8 -4h-1.4l0.6 4z" {...F("wood-dark")} />
      <rect x="-4.4" y="-5.6" width="8.8" height="2.2" rx="1.1" {...F("wood")} />
    </g>
  );
  return (
    <g data-kind="cinema" style={{ pointerEvents: "auto" }}>
      <ellipse cx="0" cy="-1.4" rx="30" ry="3" {...GROUND} />
      {/* Bamboo poles with their joints. */}
      {[-27, 27].map((x) => (
        <g key={x}>
          <path d={`M${x - 1.3} -1v-46h2.6v46z`} {...F("bamboo")} />
          <path d={`M${x - 1.7} -12h3.4v1.2h-3.4zM${x - 1.7} -24h3.4v1.2h-3.4zM${x - 1.7} -36h3.4v1.2h-3.4z`} {...F("bamboo-dark")} />
        </g>
      ))}
      {/* The cloth, tied at the corners, hanging a little loose. */}
      <path d="M-27 -41L-22 -38.5M27 -41L22 -38.5M-27 -13L-22 -14.5M27 -13L22 -14.5" {...S("wood-dark", 0.9)} />
      <path d="M-23 -39.5Q0 -36.8 23 -39.5Q21.8 -26 23 -13.5Q12 -11.4 0 -12.8Q-12 -11.4 -23 -13.5Q-21.8 -26 -23 -39.5z" fill={WHITE} />
      {/* The film: a sunset over the hills, and a big one leading a small one by the hand. */}
      <path d="M-19.5 -36Q0 -34 19.5 -36Q18.8 -26 19.5 -16.8Q0 -15.4 -19.5 -16.8Q-18.8 -26 -19.5 -36z" {...F("yellow")} opacity={0.55} />
      <circle cx="8" cy="-25" r="5" {...F("coral")} />
      <path d="M-19.3 -21.5Q-10 -26.5 -1 -22Q9 -25 19.3 -20.5L19.5 -16.8Q0 -15.4 -19.5 -16.8z" {...F("forest")} />
      <g {...F("navy")}>
        <circle cx="-8" cy="-29.6" r="1.9" />
        <path d="M-10.2 -21.4q0 -6 2.2 -6t2.2 6z" />
        <circle cx="-3" cy="-26.2" r="1.5" />
        <path d="M-4.7 -21q0 -3.9 1.7 -3.9t1.7 3.9z" />
        <path d="M-6.6 -25.4L-4 -23.6l-0.5 0.9L-7 -24.4z" />
      </g>
      {/* Bulbs strung from pole to pole. */}
      <path d="M-27 -46.5Q0 -39 27 -46.5" {...S("wood-dark", 0.7)} />
      {[-20, -12, -4, 4, 12, 20].map((x, i) => (
        <circle key={x} cx={x} cy={-42.1 - (x * x) / 196} r="1.7" {...F(i % 2 ? "coral" : "yellow")} />
      ))}
      {/* Light from the projector, then the stools, then the projector on its crate. */}
      <path d="M0 -2.5L-18 -14.5H18z" fill={WHITE} opacity={0.38} />
      {stool(-20, 5)}
      {stool(-10, 7)}
      {stool(11, 7)}
      {stool(21, 5)}
      <ellipse cx="0" cy="9.6" rx="7" ry="1.5" {...GROUND} />
      <path d="M-4.8 3.6h9.6v6h-9.6z" {...F("wood")} />
      <path d="M-4.8 5.8h9.6v1.1h-9.6z" {...F("wood-dark")} />
      <path d="M-3.8 -1.6h7.6v5.2h-7.6z" {...F("blue")} />
      <circle cx="-2.7" cy="-4" r="3" {...F("navy")} />
      <circle cx="3.1" cy="-4" r="3" {...F("navy")} />
      <circle cx="-2.7" cy="-4" r="1.1" fill={WHITE} />
      <circle cx="3.1" cy="-4" r="1.1" fill={WHITE} />
      <rect x="-30" y="-49" width="60" height="60" fill="transparent" />
    </g>
  );
}

/** Where to draw a 靜思語, in map units: on open grass below the round plaza (phone), or between 靜思堂 and 靜思精舍 (computer). */
export const wordsAt = (land: boolean): Point => (land ? { x: 204, y: 266 } : { x: 274, y: 452 });
/**
 * 靜思語 to read: a big open book on a wooden table, with a box of cards to
 * pick from and a small plant. Books and cards on purpose: nothing hung up or
 * shaken out of a tube, which would look like drawing lots at a shrine.
 */
export function WordBox() {
  return (
    <g data-kind="words" style={{ pointerEvents: "auto" }}>
      <ellipse cx="0" cy="0.8" rx="28" ry="3.6" {...GROUND} />
      {/* The book, leaning back on its stand: blue cover, white pages, lines of writing. */}
      <path d="M-18.4 -35.4Q-9 -38 0 -34.6Q9 -38 18.4 -35.4V-10.6H-18.4z" {...F("blue")} />
      <path d="M-16.8 -34Q-8 -36.4 0 -33V-11.6Q-8 -14.6 -16.8 -12.4z" fill={WHITE} />
      <path d="M16.8 -34Q8 -36.4 0 -33V-11.6Q8 -14.6 16.8 -12.4z" fill={WHITE} />
      <path d="M0 -33Q3 -34.4 5 -34.7V-13.4Q3 -13 0 -11.6z" {...SHADE} />
      <path d="M-13.4 -30.6v11.6M-10.2 -31v14.4M-7 -31v9.6" {...S("navy", 1.1, 0.75)} />
      <path d="M8.6 -31v14.4M11.8 -30.8v9.4" {...S("navy", 1.1, 0.75)} />
      <path d="M-3.8 -17.6C-6 -19.2 -4.9 -21 -3.8 -20C-2.7 -21 -1.6 -19.2 -3.8 -17.6z" {...F("coral")} />
      {/* A ribbon marking the page. */}
      <path d="M13.4 -35.2h2.4v9l-1.2 -1.4l-1.2 1.4z" {...F("yellow")} />
      {/* Table. */}
      <path d="M-21.6 1v-10h3.2v10zM18.4 1v-10h3.2v10z" {...F("trunk")} />
      <path d="M-25 -11.6h50v3.4h-50z" {...F("wood")} />
      <path d="M-25 -8.8h50v1.4h-50z" {...F("wood-dark")} />
      {/* The box of cards. */}
      {(["pink", "white", "yellow"] as const).map((c, k) => (
        <rect key={c} x={11.6 + k * 3} y={-22.4 + (k % 2) * 1.4} width="6" height="8" rx="0.9" transform={`rotate(${k * 7 - 7} ${14.6 + k * 3} -12)`} {...F(c)} />
      ))}
      <path d="M10.6 -17h14v5.4h-14z" {...F("wood-dark")} />
      <path d="M15.4 -15.8h4.4v2.6h-4.4z" {...F("beige-light")} />
      {/* A small plant. */}
      <path d="M-20.6 -16.4Q-26 -19 -25.4 -24Q-20.8 -22.4 -20.6 -16.4zM-20.6 -16.4Q-15.4 -18.6 -15.8 -23.4Q-20.2 -22 -20.6 -16.4z" {...F("tree-dark")} />
      <path d="M-20.6 -16.4Q-23.4 -22 -20.6 -26.4Q-17.8 -22 -20.6 -16.4z" {...F("tree")} />
      <path d="M-24 -17h6.8l-1 5.4h-4.8z" {...F("coral")} />
      <rect x="-26" y="-38" width="52" height="42" fill="transparent" />
    </g>
  );
}

// ---------------------------------------------------------------- variety

/** Part of the day, from the real local clock. */
export type DayPhase = "morning" | "day" | "dusk" | "night";

export function dayPhase(hour: number): DayPhase {
  if (hour >= 5 && hour < 9) return "morning";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

const TINT: Record<DayPhase, { fill: string; opacity: number } | null> = {
  morning: { fill: "#ffe2c2", opacity: 0.14 },
  day: null,
  dusk: { fill: "#f0a184", opacity: 0.16 },
  night: { fill: "#2f4b6e", opacity: 0.24 },
};

const STARS: [number, number, number][] = [
  [30, 34, 0],
  [130, 14, -0.8],
  [380, 14, -1.6],
  [480, 60, -0.4],
  [16, 200, -1.2],
  [488, 330, -2],
  [12, 560, -0.6],
  [490, 800, -1.8],
];

/**
 * A soft wash over the still map for morning, dusk and night. At night a few
 * stars come out over the sea and the street lanterns glow. Mono mode skips
 * the wash so contrast stays as it is.
 */
export function DayLight({ phase, mono, lit, land = false }: { phase: DayPhase; mono: boolean; lit: number; land?: boolean }) {
  const tint = TINT[phase];
  const dark = phase === "night" || phase === "dusk";
  const { w, h } = viewSize(land);
  return (
    <g pointerEvents="none">
      {tint && !mono && <rect width={w} height={h} fill={tint.fill} opacity={tint.opacity} />}
      {phase === "night" &&
        STARS.map(([x, y, d], i) => (
          <g key={i} transform={at({ x, y }, land)}>
            <path d="M0 -3.4v6.8M-3.4 0h6.8" stroke="#fffff3" strokeWidth={1.2} strokeLinecap="round" className="isle-twinkle" style={{ animationDelay: `${d}s` }} />
          </g>
        ))}
      {dark &&
        LANTERN_POSTS.map((_, i) => lanternPostView(i, land)).map((p, i) => (
          <circle key={i} cx={p.x + 7} cy={p.y - 17} r={phase === "night" ? 10 : 7} fill="#ffe7a8" opacity={0.45} className="isle-glow" style={{ animationDelay: `${-i * 0.5}s` }} />
        ))}
      {dark &&
        LANTERNS.slice(0, lit).map((_, i) => lanternView(i, land)).map((p, i) => (
          <circle key={`l${i}`} cx={p.x} cy={p.y - 15} r="11" fill="#ffe7a8" opacity={0.4} className="isle-glow" style={{ animationDelay: `${-i * 0.4}s` }} />
        ))}
    </g>
  );
}

/** A newly lit path lantern: a warm glow that swells a few times. */
export function LanternFlare({ index, land = false }: { index: number; land?: boolean }) {
  if (!LANTERNS[index]) return null;
  const p = lanternView(index, land);
  return (
    <g transform={`translate(${p.x} ${p.y - 15})`} pointerEvents="none">
      <circle r="10" fill="#fff1b8" className="isle-flare" />
      <circle r="8" fill="none" stroke="#ffe7a8" strokeWidth={2} className="isle-flare-ring" />
    </g>
  );
}

/** Once the 通關賀卡 can be collected: small lights drifting up around the Abode. */
export function AbodeLights({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {[
        [-58, -8, 0],
        [-36, -50, -1.4],
        [-14, -14, -2.6],
        [22, -54, -0.7],
        [44, -10, -3.2],
        [62, -40, -2],
      ].map(([dx, dy, d], i) => (
        <g key={i} transform={`translate(${dx} ${dy})`}>
          <circle r={i % 2 ? 1.8 : 2.4} fill="#ffe7a8" className="isle-float" style={{ animationDelay: `${d}s` }} />
        </g>
      ))}
    </g>
  );
}

/** One-off little effects: a fish jumping, falling leaves, sparkles, a passing gull. */
export type FxKind = "fish" | "leaf" | "sparkle" | "gull";
export function Fx({ kind, x, y }: { kind: FxKind; x: number; y: number }) {
  let art: ReactNode;
  if (kind === "fish") {
    art = (
      <g className="isle-jump">
        <path d="M-5 0c3-4 8-4 10 0c-2 4-7 4-10 0zM-5 0l-4-3v6z" style={v("coral")} />
        <circle cx="2.4" cy="-0.6" r="0.8" style={v("ink")} />
      </g>
    );
  } else if (kind === "leaf") {
    art = <path d="M0 0c2-3 5-3 6 0c-2 3-5 3-6 0z" style={v("tree")} className="isle-leaf" />;
  } else if (kind === "sparkle") {
    art = <path d="M0 -4v8M-4 0h8" {...S("yellow", 1.4)} className="isle-spark" />;
  } else {
    art = <path d="M-7 0q3.5-4 7 0q3.5-4 7 0" {...S("navy", 1.3)} className="isle-cross" />;
  }
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {art}
    </g>
  );
}

// ---------------------------------------------------------------- villagers

export type VillagerTopic = "recycle" | "kitchen" | "relief" | "bridge" | "youth" | "care" | "grandpa" | "book";

export interface Villager {
  name: string;
  /** Where they belong, said on their sheets and bubbles ("在環保站幫忙"). */
  place: string;
  /** The small tag under their feet on the map. */
  tag: RoleTagStyle;
  look: Look;
  /** Size next to the player (1); the map draws everyone at MAP_CHAR_SCALE on top of this. */
  scale: number;
  /** Units per second; they stroll, slower than the player. */
  speed: number;
  topic: VillagerTopic;
  /** Walked there and back along the paths, near their own building. */
  route: Point[];
  /** The same in the computer view, where the paths and buildings lie differently (still in map units). */
  landRoute: Point[];
}
const routeOf = (vl: Villager, land: boolean) => (land ? vl.landRoute : vl.route);

/** A role tag's words and colours (CSS colours; the 懶人包 palette, so colour modes follow). */
export interface RoleTagStyle {
  text: string;
  bg: string;
  fg: string;
}

export const VILLAGERS: Villager[] = [
  {
    name: "環保志工",
    place: "在環保站幫忙",
    tag: { text: "環保志工", bg: "var(--isle-tag-eco)", fg: "#ffffff" },
    look: { outfit: "vest", hair: "bun", hairColor: "#303c44", skin: "#f9dec4", accessories: ["ecobag"] },
    scale: 0.96,
    speed: 14,
    topic: "recycle",
    route: [{ x: 186, y: 737 }, { x: 196, y: 731 }, { x: 206, y: 724 }],
    landRoute: [{ x: 160, y: 716 }, { x: 178, y: 732 }, { x: 196, y: 730 }],
  },
  {
    name: "香積志工",
    place: "在香積廚房幫忙",
    tag: { text: "香積志工", bg: "var(--tc-coral)", fg: "#ffffff" },
    look: { outfit: "apron", hair: "bun", hairColor: "#7a5440", skin: "#eec29d", accessories: ["chefhat"] },
    scale: 0.96,
    speed: 12,
    topic: "kitchen",
    route: [{ x: 272, y: 708 }, { x: 288, y: 713 }, { x: 300, y: 721 }],
    landRoute: [{ x: 398, y: 734 }, { x: 372, y: 736 }, { x: 344, y: 732 }],
  },
  {
    name: "小朋友",
    place: "住在大愛屋",
    tag: { text: "小朋友", bg: "var(--tc-blue)", fg: "#ffffff" },
    look: { outfit: "sailor", hair: "mushroom", hairColor: "#303c44", skin: "#eec29d", accessories: ["backpack"] },
    scale: 0.74,
    speed: 18,
    topic: "relief",
    route: [{ x: 172, y: 853 }, { x: 190, y: 849 }, { x: 208, y: 841 }],
    landRoute: [{ x: 204, y: 824 }, { x: 208, y: 808 }, { x: 206, y: 792 }],
  },
  {
    name: "阿嬤",
    place: "在長照據點",
    tag: { text: "阿嬤", bg: "var(--tc-pink-card)", fg: "var(--tc-coral-text)" },
    look: { outfit: "sweater", hair: "curly", hairColor: "#c9c4bc", skin: "#eec29d", accessories: ["flower"] },
    scale: 0.92,
    speed: 9,
    topic: "bridge",
    route: [{ x: 136, y: 552 }, { x: 146, y: 553 }],
    landRoute: [{ x: 194, y: 512 }, { x: 195, y: 504 }],
  },
  {
    name: "青年志工",
    place: "在竹筒旁邊幫忙",
    tag: { text: "青年志工", bg: "var(--tc-purple)", fg: "#ffffff" },
    look: { outfit: "youth", hair: "bun", hairColor: "#303c44", skin: "#f9dec4", accessories: [] },
    scale: 0.96,
    speed: 10,
    topic: "youth",
    route: [{ x: 346, y: 890 }, { x: 355, y: 890 }, { x: 364, y: 887 }],
    landRoute: [{ x: 302, y: 878 }, { x: 318, y: 872 }, { x: 334, y: 876 }],
  },
  {
    name: "長照志工",
    place: "陪伴島上的長輩",
    tag: { text: "長照志工", bg: "var(--tc-navy)", fg: "#ffffff" },
    look: { outfit: "volunteer", hair: "bun", hairColor: "#303c44", skin: "#f9dec4", accessories: [] },
    scale: 0.96,
    speed: 11,
    topic: "care",
    route: [{ x: 236, y: 500 }, { x: 234, y: 482 }, { x: 222, y: 466 }],
    landRoute: [{ x: 226, y: 500 }, { x: 232, y: 484 }, { x: 224, y: 468 }],
  },
  {
    name: "阿公",
    place: "在長照據點",
    tag: { text: "阿公", bg: "var(--tc-cream-card)", fg: "var(--tc-navy)" },
    look: { outfit: "coat", hair: "sidepart", hairColor: "#c9c4bc", skin: "#eec29d", accessories: ["glasses"] },
    scale: 0.94,
    speed: 8,
    topic: "grandpa",
    route: [{ x: 204, y: 546 }, { x: 214, y: 543 }],
    landRoute: [{ x: 214, y: 556 }, { x: 220, y: 548 }],
  },
  {
    name: "書軒志工",
    place: "在靜思書軒幫忙",
    tag: { text: "書軒志工", bg: "#8a6242", fg: "#ffffff" },
    look: { outfit: "grey", hair: "bun", hairColor: "#303c44", skin: "#f9dec4", accessories: ["glasses"] },
    scale: 0.96,
    speed: 10,
    topic: "book",
    route: [{ x: 281, y: 369 }, { x: 287, y: 370 }, { x: 293, y: 370 }],
    landRoute: [{ x: 372, y: 220 }, { x: 350, y: 216 }, { x: 330, y: 216 }],
  },
];

/** 阿福, the guide by the dock. */
export const GUIDE_TAG: RoleTagStyle = { text: "導覽 阿福", bg: "var(--tc-yellow)", fg: "var(--tc-ink)" };

/** Rough width of a tag's words, in CSS pixels at TAG_FONT. */
const TAG_FONT = 10.5;
const tagWidth = (text: string) => [...text].reduce((w, ch) => w + (ch === " " ? 3.5 : /[\x00-\xff]/.test(ch) ? 6.4 : TAG_FONT), 0) + 12;

/**
 * An islander's label (NPC): a plain white slip under the feet with a strip of
 * their colour, quite unlike the solid pill players wear over their heads.
 * Drawn in screen pixels times `k` (map units per pixel), so it stays the
 * same size on a phone and a computer.
 */
export function RoleTag({ tag, k, y = 2 }: { tag: RoleTagStyle; k: number; y?: number }) {
  const w = tagWidth(tag.text) + 2;
  return (
    <g transform={`translate(0 ${y}) scale(${k.toFixed(4)})`} className="isle-tag" pointerEvents="none">
      <rect x={-w / 2} y={0} width={w} height={15.5} rx={3.5} fill="#ffffff" fillOpacity={0.94} />
      <path d={`M${-w / 2 + 4} 0h-0.5a3.5 3.5 0 0 0-3.5 3.5v8.5a3.5 3.5 0 0 0 3.5 3.5h0.5z`} style={{ fill: tag.bg }} />
      <text x={2} y={11.4} textAnchor="middle" fontSize={TAG_FONT} fontWeight={600} letterSpacing={0.3} style={{ fill: "var(--tc-ink)" }}>
        {tag.text}
      </text>
    </g>
  );
}

/** How high (in pixels) a player's name pill stands over the head. */
export const PLAYER_TAG_H = 24;
/**
 * A real player's name: a solid coloured pill with a little pointer, over the
 * head. Your own is coral, larger, and marked 「你」. Hangs up from (0, 0).
 */
export function PlayerTag({ nick, k, color, me = false, lift = 0 }: { nick: string; k: number; color: string; me?: boolean; lift?: number }) {
  const font = me ? 12.5 : 11.5;
  const name = nick || "玩家";
  const words = [...name].reduce((w, ch) => w + (/[\x00-\xff]/.test(ch) ? font * 0.62 : font + 0.4), 0);
  const badge = me ? 19 : 0;
  const w = words + 18 + badge;
  const h = me ? 20 : 18;
  return (
    <g transform={`scale(${k.toFixed(4)}) translate(0 ${-lift})`} className="isle-tag" pointerEvents="none">
      <path d="M-4.6 -5.4h9.2L0 0z" style={{ fill: color }} />
      <rect x={-w / 2 - 1.5} y={-h - 5.5} width={w + 3} height={h + 3} rx={(h + 3) / 2} fill="#ffffff" />
      <rect x={-w / 2} y={-h - 4} width={w} height={h} rx={h / 2} style={{ fill: color }} />
      {me && (
        <>
          <circle cx={-w / 2 + h / 2} cy={-h / 2 - 4} r={7.6} fill="#ffffff" />
          <text x={-w / 2 + h / 2} y={-h / 2 - 0.2} textAnchor="middle" fontSize={10.5} fontWeight={800} style={{ fill: color }}>
            你
          </text>
        </>
      )}
      <text x={badge / 2} y={-h / 2 - 4 + font * 0.36} textAnchor="middle" fontSize={font} fontWeight={800} fill="#ffffff">
        {name}
      </text>
    </g>
  );
}

/** True when a step of (dx, dy) on the map goes mostly up the screen, so we see the walker's back. */
export function walksAway(dx: number, dy: number, land: boolean): boolean {
  const [sx, sy] = land ? [-dy, dx] : [dx, dy];
  return sy < 0 && -sy > Math.abs(sx) * 1.1;
}

/** Route point each villager starts on, so they are spread out. */
const startAt = (i: number) => i % (VILLAGERS[i].route.length - 1); // both routes are the same length

/**
 * The villagers stroll back and forth on their routes. Moved with one rAF
 * loop that writes transforms straight to the DOM, so React does not re-render.
 * `where` is kept up to date for speech bubbles; `hold` pauses one villager.
 */
export const Villagers = memo(function Villagers({
  where,
  hold,
  asking = [],
  land = false,
  tagK = 0,
  quiet = false,
}: {
  where: MutableRefObject<Point[]>;
  hold: MutableRefObject<number | null>;
  /** Villagers with an errand to ask about get a small bubble overhead. */
  asking?: number[];
  /** Drawn in the computer view (the island on its side). */
  land?: boolean;
  /** Map units per screen pixel, for the role tags; 0 hides them. */
  tagK?: number;
  /** A sheet is open: the tags step back. */
  quiet?: boolean;
}) {
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const sizes = useRef<(SVGGElement | null)[]>([]);
  const bodies = useRef<(SVGGElement | null)[]>([]);
  /** Where each one is on its route. */
  const walkersLand = useRef(land);
  const walkers = useRef<{ at: Point; next: number; dir: 1 | -1; wait: number; face: 1 | -1; moving: boolean; away: boolean }[] | null>(null);

  useEffect(() => {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (walkersLand.current !== land) walkers.current = null;
    walkersLand.current = land;
    const state = (walkers.current ??= VILLAGERS.map((vl, i) => ({
      at: { ...routeOf(vl, land)[startAt(i)] },
      next: startAt(i) + 1,
      dir: 1 as 1 | -1,
      wait: Math.random() * 2,
      face: 1 as 1 | -1,
      moving: false,
      away: false,
    })));
    const draw = (i: number) => {
      const s = state[i];
      const vl = VILLAGERS[i];
      where.current[i] = s.at;
      const k = vl.scale * MAP_CHAR_SCALE;
      const p = toView(s.at, land);
      nodes.current[i]?.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      sizes.current[i]?.setAttribute("transform", `scale(${(k * s.face).toFixed(3)} ${k.toFixed(3)})`);
      // Legs and arms swing while they walk, as the player's do.
      const back = s.moving && s.away;
      Array.from(bodies.current[i]?.children ?? []).forEach((body, k) => {
        // The first drawing faces us, the second shows the back.
        (body as SVGGElement).style.display = (k === 1) === back ? "" : "none";
        body.classList.toggle("avatar-walk", s.moving);
        body.classList.toggle("avatar-idle", !s.moving);
      });
    };
    state.forEach((_, i) => draw(i));
    if (still) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(now - last, 60) / 1000;
      last = now;
      state.forEach((s, i) => {
        const vl = VILLAGERS[i];
        if (hold.current === i) {
          if (s.moving) {
            s.moving = false;
            draw(i);
          }
          return;
        }
        if (s.wait > 0) {
          s.wait -= dt;
          if (s.moving) {
            s.moving = false;
            draw(i);
          }
          return;
        }
        const goal = routeOf(vl, land)[s.next];
        const dx = goal.x - s.at.x;
        const dy = goal.y - s.at.y;
        const dist = Math.hypot(dx, dy);
        const stride = vl.speed * dt;
        // Face the way they walk on screen.
        const across = land ? -dy : dx;
        if (Math.abs(across) > 0.3) s.face = across > 0 ? 1 : -1;
        if (dist > 0.3) s.away = walksAway(dx, dy, land);
        s.moving = true;
        if (dist <= stride) {
          s.at = { ...goal };
          const end = s.next + s.dir;
          if (end < 0 || end >= vl.route.length) {
            s.dir = s.dir === 1 ? -1 : 1;
            s.wait = 1.5 + Math.random() * 3;
          } else if (Math.random() < 0.15) s.wait = 0.8 + Math.random() * 1.5;
          s.next += s.dir;
        } else {
          s.at = { x: s.at.x + (dx / dist) * stride, y: s.at.y + (dy / dist) * stride };
        }
        draw(i);
      });
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [where, hold, land]);

  return (
    <g>
      {VILLAGERS.map((vl, i) => {
        const p = routeOf(vl, land)[startAt(i)];
        const k = vl.scale * MAP_CHAR_SCALE;
        return (
          <g key={i} ref={(el) => void (nodes.current[i] = el)} transform={at(p, land)}>
            <g data-kind="villager" data-villager={i} style={{ pointerEvents: "auto" }}>
              <ellipse cx="0" cy="-15" rx="13" ry="19" fill="transparent" />
              <g ref={(el) => void (sizes.current[i] = el)} transform={`scale(${k} ${k})`}>
                <g ref={(el) => void (bodies.current[i] = el)}>
                  <Avatar look={vl.look} />
                  <Avatar look={vl.look} back />
                </g>
              </g>
              {tagK > 0 && (
                <g opacity={quiet ? 0 : 1} style={{ transition: "opacity 0.2s" }}>
                  <RoleTag tag={vl.tag} k={tagK} />
                </g>
              )}
              {asking.includes(i) && (
                <g transform={`translate(0 ${-(MAP_CHAR_H * vl.scale + 13).toFixed(1)}) scale(0.8)`}>
                  <g className="isle-bounce">
                    <path d="M-9 -8h18a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-6l-3 4-3-4h-6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z" fill="#ffffff" />
                    <path d="M0 -4.6v4" stroke="#dd7b7c" strokeWidth={2.4} strokeLinecap="round" />
                    <circle cx="0" cy="2.6" r="1.3" fill="#dd7b7c" />
                  </g>
                </g>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
});
