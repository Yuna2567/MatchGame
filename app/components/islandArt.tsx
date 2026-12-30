import { memo, useEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import { Avatar, type Look } from "./Avatar";

// Artwork for 慈濟島 in a 360×1120 map, drawn like a Tzu Chi 懶人包
// illustration: flat shapes with no outlines, no gradients and no filters,
// a soft bright palette, and one darker flat tone for the shady side. Fill
// colours come from CSS variables so the colour modes restyle the island.
// The still background is drawn once (memoised); anything that moves lives
// in the foreground.
export const MAP_W = 360;
export const MAP_H = 1120;
/**
 * Characters (drawn about 64 units tall) are shown at this size on the map,
 * so a person comes up to about half a house.
 */
export const MAP_CHAR_SCALE = 0.58;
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

export const ISLAND_PATH =
  "M60 176C48 104 140 64 192 82C262 62 334 116 318 204C346 284 336 364 326 444C350 524 340 612 322 692C346 772 334 862 316 932C328 1004 288 1066 216 1074C150 1090 76 1064 54 1002C28 932 44 862 38 792C22 712 44 632 36 562C24 482 44 402 34 332C26 262 40 214 60 176Z";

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
  { x: 0, y: 672 },
  { x: 40, y: 660 },
  { x: 90, y: 640 },
  { x: 140, y: 646 },
  { x: 186, y: 651 },
  { x: 230, y: 642 },
  { x: 280, y: 626 },
  { x: 330, y: 614 },
  { x: 360, y: 608 },
];
export const BRIDGE: Point = { x: 186, y: 651 };

/** The main path from the dock to the summit gate, then short paths to each door. */
export const TRUNK: Point[] = [
  { x: 236, y: 1050 },
  { x: 222, y: 1012 },
  { x: 200, y: 975 },
  { x: 186, y: 930 },
  { x: 188, y: 880 },
  { x: 192, y: 830 },
  { x: 188, y: 770 },
  { x: 186, y: 710 },
  { x: 182, y: 672 },
  { x: 190, y: 630 },
  { x: 196, y: 600 },
  { x: 190, y: 560 },
  { x: 182, y: 510 },
  { x: 178, y: 460 },
  { x: 178, y: 400 },
  { x: 178, y: 345 },
];
export const SUMMIT_PATH: Point[] = [
  { x: 178, y: 345 },
  { x: 180, y: 300 },
  { x: 180, y: 248 },
];
export const BRANCHES: Point[][] = [
  [{ x: 206, y: 990 }, { x: 272, y: 1012 }],
  [{ x: 186, y: 945 }, { x: 112, y: 942 }],
  [{ x: 190, y: 882 }, { x: 262, y: 882 }],
  [{ x: 188, y: 802 }, { x: 96, y: 802 }],
  [{ x: 194, y: 602 }, { x: 264, y: 602 }],
  [{ x: 188, y: 572 }, { x: 94, y: 572 }],
  [{ x: 178, y: 482 }, { x: 252, y: 482 }],
];
export const GATE: Point = { x: 178, y: 342 };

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

export function Tree({ x, y, s = 1, kind = "round" }: { x: number; y: number; s?: number; kind?: "round" | "pine" | "palm" | "bamboo" }) {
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
      <g className="isle-tree" data-kind="tree" data-tree={kind}>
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

/** A small name board, for the hospital (it has no game sign). */
function Plaque({ x, y, text, w }: { x: number; y: number; text: string; w: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y="-5.2" width={w} height="9.8" rx="2.4" {...F("card")} />
      <text y="2.2" textAnchor="middle" fontSize="6.2" fontWeight="800" style={v("blue")} letterSpacing="0.6">
        {text}
      </text>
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

/** A latticed window like the 靜思堂's: beige panes and a darker grille. */
function Grille({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} {...F("grille")} />
      <path d={`M${x + w / 3} ${y}v${h}M${x + (2 * w) / 3} ${y}v${h}M${x} ${y + h / 2}h${w}`} {...S("grille-dark", 0.7)} />
      <path d={`M${x} ${y + h - 1.4}h${w}v1.4h${-w}z`} {...F("grille-dark")} />
    </g>
  );
}

/** A door with a rounded top, a shady right half and a small knob. */
function Door({ x, w, h, fill = "door", double = false }: { x: number; w: number; h: number; fill?: string; double?: boolean }) {
  const r = w / 2;
  return (
    <g>
      <path d={`M${x} 0v${-(h - r)}a${r} ${r} 0 0 1 ${w} 0v${h - r}z`} {...F(fill)} />
      <path d={`M${x + r} ${-h}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}h${-r}z`} {...SHADE} />
      {double ? (
        <path d={`M${x + r - 2.4} ${-h * 0.42}h1.4M${x + r + 1} ${-h * 0.42}h1.4`} {...S("yellow", 1.3)} />
      ) : (
        <circle cx={x + w * 0.78} cy={-h * 0.42} r="1" {...F("yellow")} />
      )}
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
function TempleRoof({
  eave,
  top,
  hw,
  thw,
  rows,
}: {
  /** Height of the eave line. */
  eave: number;
  /** Height of the ridge line. */
  top: number;
  /** Half width at the eave tips. */
  hw: number;
  /** Half width at the ridge. */
  thw: number;
  /** Tile rows as [y, half width]. */
  rows: [number, number][];
}) {
  const e = eave;
  const k = hw - 14;
  return (
    <>
      {/* Underside of the eaves: one darker grey. */}
      <path d={`M${-hw} ${e - 2}Q${-hw + 8} ${e + 2.6} ${-k} ${e + 2.6}H${k}Q${hw - 8} ${e + 2.6} ${hw} ${e - 2}z`} {...F("roof-dark")} />
      <path
        d={`M${-hw} ${e - 2}Q${-hw + 8} ${e} ${-k} ${e}H${k}Q${hw - 8} ${e} ${hw} ${e - 2}L${hw - 2} ${e - 4}Q${f1(hw - 12)} ${f1(e - 7)} ${thw} ${top}H${-thw}Q${f1(-hw + 12)} ${f1(e - 7)} ${-hw + 2} ${e - 4}Z`}
        {...F("roof-grey")}
      />
      {rows.map(([y, w]) => (
        <path key={y} d={wavy(-w, w, y)} {...S("tile", 1.1)} />
      ))}
      {/* Ridge beam with curled ends. */}
      <path
        d={`M${-thw - 4} ${top - 2}q-1.2-1.2-0.6-3q1.4 1.4 3 2q1.4 0.4 2.8 0.4h${2 * thw - 2.4}q1.4 0 2.8-0.4q1.6-0.6 3-2q0.6 1.8-0.6 3l-3 3h${-2 * thw + 2}z`}
        {...F("roof-dark")}
      />
    </>
  );
}

/** 靜思堂: grey tiled roof with lifted eaves, white walls and columns, latticed windows and a warm door. */
function Hall() {
  return (
    <g>
      <Shadow rx={58} />
      {/* Stone platform and front steps. */}
      <path d="M-52 0v-6h104v6z" {...F("stone")} />
      <path d="M-52 -2h104v2h-104z" {...F("stone-dark")} />
      {/* White walls, columns and windows. */}
      <path d="M-45 -6v-26h90v26z" {...F("wall")} />
      {[-42, -28, 28, 42].map((x) => (
        <path key={x} d={`M${x - 1.8} -6v-26h3.6v26z`} {...F("wall-shade")} />
      ))}
      {[-35, -21, 21, 35].map((x) => (
        <Grille key={x} x={x - 4} y={-24} w={8} h={11} />
      ))}
      {/* Centre bay with a name board and the door. */}
      <path d="M-14 -6v-28h28v28z" {...F("white")} />
      <path d="M10.6 -6v-28h3.4v28z" {...F("wall-shade")} />
      <path d="M-9 -28.6h18v4.4h-18z" {...F("grille")} />
      <path d="M-5.4 -27.2h2.6v1.6h-2.6zM-1.3 -27.2h2.6v1.6h-2.6zM2.8 -27.2h2.6v1.6h-2.6z" {...F("grille-dark")} />
      <path d="M-6.5 -6v-16h13v16z" {...F("door")} />
      <path d="M0 -6v-16h6.5v16z" {...F("door-dark")} />
      <path d="M-45 -32h90v3h-90z" {...F("wall-shade")} />
      {/* Low railing along the platform. */}
      <path d="M-50 -9.4H-16M16 -9.4H50" {...S("wall-shade", 1)} />
      <path d={[-48, -44, -40, -36, -32, -28, -24, -20, 20, 24, 28, 32, 36, 40, 44, 48].map((x) => `M${x} -9.4V-6`).join("")} {...S("wall-shade", 0.9)} />
      {/* Steps. */}
      <path d="M-15 2v-4h30v4z" {...F("stone-dark")} />
      <path d="M-12.6 -0.2v-4h25.2v4z" {...F("stone")} />
      <TempleRoof
        eave={-31}
        top={-55}
        hw={60}
        thw={28}
        rows={[
          [-37.2, 49],
          [-41.8, 43],
          [-46.6, 36],
          [-51.2, 31],
        ]}
      />
      {/* The plaque on the roof and the small crown on the ridge. */}
      <path d="M-3.6 -50.6h7.2v10.4h-7.2z" {...F("plaque")} />
      <path d="M-1.8 -48.8h3.6v3.6h-3.6z" {...F("grille")} />
      <path d="M-4.6 -58.8h9.2l-1.6-2.8h-6z" {...F("roof-dark")} />
      <circle cx="0" cy="-64.2" r="1.7" {...F("roof-dark")} />
      <circle cx="-3.2" cy="-62.6" r="1.4" {...F("roof-dark")} />
      <circle cx="3.2" cy="-62.6" r="1.4" {...F("roof-dark")} />
      <Pot x={-57} c="stone-dark" />
      <Pot x={57} c="stone-dark" />
    </g>
  );
}

/** 福氣工坊: a tall gabled workshop with a coral roof, a round window, a chimney and a crate of coloured blocks. */
function Workshop() {
  const block = (x: number, y: number, k: number) => (
    <g key={`${x},${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1" style={{ fill: `var(--piece-${k})` }} />
      <path d={`M${x + 4.4} ${y}h2.6v7h-2.6z`} {...SHADE} />
    </g>
  );
  return (
    <g>
      <Shadow rx={44} />
      {/* Chimney behind the roof. */}
      <path d="M16 -36v-20h8v20z" {...F("stone-dark")} />
      <path d="M15 -53.6v-3h10v3z" {...F("roof-dark")} />
      {/* Gable front, with the shade under the roof. */}
      <path d="M-24 0V-28L0 -46L24 -28V0z" {...F("wall")} />
      <path d="M-24 -28L0 -46L24 -28v4L0 -42L-24 -24z" {...F("wall-shade")} />
      <path d="M12 0V-33L24 -24V0z" {...SHADE} opacity={0.5} />
      <path d="M-31 -22.6L0 -52L31 -22.6l-4.6 2.6L0 -45L-26.4 -20z" {...F("coral")} />
      <path d="M0 -52L31 -22.6l-4.6 2.6L0 -45z" {...F("coral-dark")} />
      <circle cx="0" cy="-32" r="5.6" {...F("yellow")} />
      <circle cx="0" cy="-32" r="3.8" {...F("window")} />
      <path d="M0 -35.8v7.6M-3.8 -32h7.6" stroke={WHITE} strokeWidth={0.9} />
      <path d="M-24 0v-2.4h48v2.4z" {...F("stone-dark")} />
      <Win x={-19} y={-22} w={9} h={10} />
      <Win x={10} y={-22} w={9} h={10} />
      {/* Flower box under the left window. */}
      <path d="M-20.4 -7.4v-3h11.8v3z" {...F("pink")} />
      <circle cx="-17.6" cy="-11.4" r="1.3" {...F("coral")} />
      <circle cx="-14.6" cy="-11.8" r="1.3" {...F("yellow")} />
      <circle cx="-11.6" cy="-11.4" r="1.3" {...F("coral")} />
      <Door x={-6.5} w={13} h={19} fill="blue" />
      {/* Crate of blocks by the door. */}
      <g transform="translate(-37 0)">
        <ellipse cx="0.6" cy="0.4" rx="9.6" ry="1.4" {...GROUND} />
        <path d="M-8 0v-9h16v9z" {...F("beige")} />
        <path d="M3 -9h5v9h-5z" {...SHADE} />
        {[block(-7.5, -16, 1), block(-0.5, -16, 3), block(-4, -23, 2)]}
      </g>
      <Pot x={33} c="blue" />
    </g>
  );
}

/** 環保站: a long open shed with a flat yellow roof and four sorting bins. */
function Station() {
  const bins = ["paper", "plastic", "metal", "glass"] as const;
  return (
    <g>
      <Shadow rx={50} cx={4} />
      {/* Floor and back wall. */}
      <path d="M-42 0v-3h90v3z" {...F("stone-dark")} />
      <path d="M-38 -3v-27h82v27z" {...F("wall")} />
      <path d="M-38 -30h82v4h-82z" {...F("wall-shade")} />
      <path d="M-38 -14h82v1.4h-82z" {...F("wall-shade")} />
      {bins.map((id, i) => (
        <g key={id} transform={`translate(${-30 + i * 15} -16)`}>
          <ellipse cx="6" cy="16" rx="6.6" ry="1.2" {...GROUND} />
          <path d="M0 0h12l-1 16h-10z" style={{ fill: `var(--bin-${id})` }} />
          <path d="M8 0h4l-1 16h-3z" {...SHADE} />
          <rect x="3" y="4.6" width="6" height="4.2" rx="0.8" fill={WHITE} fillOpacity={0.85} />
          <rect x="-0.8" y="-3" width="13.6" height="3.2" rx="1" style={{ fill: `var(--bin-${id})` }} />
          <rect x="-0.8" y="-3" width="13.6" height="3.2" rx="1" {...SHADE} />
        </g>
      ))}
      {/* Bundled paper. */}
      <g transform="translate(36 0)">
        <ellipse cx="0.6" cy="0.4" rx="7.6" ry="1.2" {...GROUND} />
        <path d="M-6 0v-6h12v6z" {...F("white")} />
        <path d="M-5 -6v-6h11v6z" {...F("sand-dark")} />
        <path d="M-0.6 -12h1.2v12h-1.2z" {...F("coral")} />
      </g>
      {/* Posts. */}
      {[-40, 46].map((x) => (
        <path key={x} d={`M${x - 1.6} 0v-31h3.2v31z`} {...F("post")} />
      ))}
      {/* Flat roof, seen a little from above: top, then the front edge in a darker tone. */}
      <path d="M-46 -31H52L47 -41H-41z" {...F("yellow")} />
      <path d={[-30, -18, -6, 6, 18, 30, 42].map((x) => `M${x} -31.6l-1.2 -9`).join("")} {...S("yellow-dark", 1.1)} />
      <path d="M-46 -31h98v4.2h-98z" {...F("yellow-dark")} />
      <path d={scallops(-46, 52, -26.8, 3.5)} {...F("white")} />
    </g>
  );
}

/** 竹林小屋: a hut on short stilts, with bamboo walls and a tall thatched roof. */
function BambooHut() {
  return (
    <g>
      <Shadow rx={40} cx={0} />
      {/* Stilts and the deck. */}
      {[-26, -6, 20].map((x) => (
        <path key={x} d={`M${x - 1.2} 0v-9h2.4v9z`} {...F("wood-dark")} />
      ))}
      <path d="M-30 -6v-3.4h56v3.4z" {...F("wood")} />
      <path d="M-30 -6v-1.2h56v1.2z" {...F("wood-dark")} />
      {/* Ladder up to the door. */}
      <path d="M-5 1v-9M5 1v-9" {...S("wood-dark", 1.3)} />
      <path d="M-5 -2h10M-5 -5.4h10" {...S("wood-dark", 1)} />
      {/* Bamboo walls. */}
      <path d="M-24 -9.4v-23.6h44v23.6z" {...F("bamboo")} />
      <path d={[-20, -16, -12, -8, 8, 12, 16].map((x) => `M${x} -33v23.6`).join("")} {...S("bamboo-dark", 0.8)} />
      <path d="M-24 -22h44v1.6h-44z" {...F("bamboo-dark")} />
      <path d="M-24 -33h44v4h-44z" {...SHADE} />
      <g transform="translate(0 -9.4)">
        <Door x={-6} w={12} h={17} fill="door" />
      </g>
      <Win x={9} y={-28} w={8} h={8} />
      <Win x={-20} y={-28} w={8} h={8} />
      {/* Tall thatched roof with two rows of straw, a scalloped edge and the tied ridge. */}
      <path d="M-37 -30H31L13 -64H-19z" {...F("beige")} />
      <path d="M-3 -64H13L31 -30H-3z" {...SHADE} opacity={0.6} />
      <path d="M-31.4 -40.6H25.4M-25.6 -51.6H19.6" {...S("beige-dark", 1.4)} />
      <path d={scallops(-37, 31, -30.4, 3.4)} {...F("beige-dark")} />
      <path d="M-21 -63v-3.6h36v3.6z" {...F("wood-dark")} />
      {/* A big bamboo coin tube by the hut. */}
      <g transform="translate(-37 0)">
        <ellipse cx="0.6" cy="0.4" rx="5" ry="1.2" {...GROUND} />
        <rect x="-4" y="-16" width="8" height="16" rx="1.4" {...F("tree")} />
        <path d="M1 -16h3v16h-3z" {...SHADE} />
        <path d="M-4 -8.6h8v1.2h-8z" {...F("tree-dark")} />
        <path d="M-1.6 -14.2h3.2v1.2h-3.2z" {...F("ink")} />
      </g>
    </g>
  );
}

/** 香積廚房: a cottage with a long pink roof, a chimney and a striped awning over the window. */
function Kitchen() {
  return (
    <g>
      <Shadow rx={44} />
      {/* Chimney behind the roof. */}
      <path d="M-20 -40v-20h8v20z" {...F("stone-dark")} />
      <path d="M-21 -57.6v-3h10v3z" {...F("roof-dark")} />
      {/* Walls. */}
      <path d="M-30 0v-30h52v30z" {...F("wall")} />
      <path d="M-30 -30h52v4h-52z" {...F("wall-shade")} />
      <path d="M-30 0v-2.4h52v2.4z" {...F("stone-dark")} />
      {/* Roof: the long front slope with rows of shingles, the end in the darker tone. */}
      <path d="M-36 -28H28L22 -49H-30z" {...F("pink")} />
      <path d="M28 -28L22 -49h-4.6L23 -28z" {...F("pink-dark")} />
      <path d={`${wavy(-33.4, 25, -33.6, 4.4, 1.4)}${wavy(-32, 23.6, -38.6, 4.4, 1.4)}${wavy(-30.8, 22.2, -43.6, 4.4, 1.4)}`} {...S("pink-dark", 1.2)} />
      <path d="M-36 -28h64v2.6h-64z" {...F("pink-dark")} />
      {/* Window with a striped awning. */}
      <Win x={-25} y={-20} w={14} h={10} />
      <path d="M-27 -23.4h18l-1.4 4.4h-15.2z" {...F("coral")} />
      <path d="M-23.4 -23.4h2.4v4.4h-2.6zM-17.2 -23.4h2.4l0.2 4.4h-2.6z" fill={WHITE} />
      <Door x={-6} w={12} h={19} />
      <circle cx="14" cy="-17" r="4" {...F("yellow")} />
      <circle cx="14" cy="-17" r="2.7" {...F("window")} />
      {/* The big pot on a little stove. */}
      <g transform="translate(-39 0)">
        <ellipse cx="0.6" cy="0.4" rx="8" ry="1.4" {...GROUND} />
        <path d="M-6.6 0c-1-5 0-9 1-10h11.2c1 1 2 5 1 10z" {...F("navy")} />
        <path d="M2 -10h3.6c1 1 2 5 1 10h-4.6z" {...SHADE} />
        <rect x="-7.6" y="-11.6" width="15.2" height="2.4" rx="1" {...F("stone-dark")} />
        <rect x="-1.4" y="-13.8" width="2.8" height="2.4" rx="1" {...F("stone-dark")} />
      </g>
      {/* A basket of greens. */}
      <g transform="translate(36 0)">
        <ellipse cx="0.6" cy="0.4" rx="6.4" ry="1.2" {...GROUND} />
        <circle cx="-2" cy="-7.4" r="2.6" {...F("tree")} />
        <circle cx="1.8" cy="-7.8" r="2.4" {...F("leaf-light")} />
        <circle cx="0" cy="-6.4" r="2" {...F("coral")} />
        <path d="M-5 -6h10l-1.2 6h-7.6z" {...F("beige")} />
        <path d="M1 -6h4l-1.2 6h-2.8z" {...SHADE} />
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

/** 慈濟醫院: a tall white block with a lower wing, rows of windows, a blue canopy and a coral heart. */
function Hospital() {
  return (
    <g>
      <Shadow rx={44} cx={4} />
      {/* Main block. */}
      <path d="M-30 0v-58h40v58z" {...F("wall")} />
      <path d="M2 0v-58h8v58z" {...F("wall-shade")} />
      <path d="M-31.6 -56.4v-4.4h43.2v4.4z" {...F("blue")} />
      {[-50, -39].map((y) => [-25, -14, -3].map((x) => <Win key={`${x},${y}`} x={x} y={y} w={7} h={7} bars={false} />))}
      {/* Lower wing on the right. */}
      <path d="M10 0v-32h26v32z" {...F("wall")} />
      <path d="M8.6 -30.4v-3.6h28.8v3.6z" {...F("blue")} />
      <path d="M10 -30.4h26v2.4h-26z" {...F("wall-shade")} />
      <Win x={15} y={-24} w={7} h={7} bars={false} />
      <Win x={25} y={-24} w={7} h={7} bars={false} />
      <path d="M28.6 -8.6c-1.4-1.8-4.2-0.8-3.6 1.4c0.4 1.4 2.2 2.6 3.6 3.6c1.4-1 3.2-2.2 3.6-3.6c0.6-2.2-2.2-3.2-3.6-1.4z" {...F("coral")} />
      {/* Glass doors under a canopy. */}
      <path d="M-7 0v-14h14v14z" {...F("window")} />
      <path d="M0 -14h7v14h-7z" {...F("window-dark")} />
      <path d="M-0.4 -14h0.8v14h-0.8z" fill={WHITE} />
      <rect x="-10.6" y="-17.4" width="21.2" height="3.6" rx="1.2" {...F("blue")} />
      <path d="M-11 1.4v-1.8h22v1.8z" {...F("stone-dark")} />
      <Plaque x={-10} y={-26} text="慈濟醫院" w={30} />
      {/* Low hedge and a bench. */}
      <path d={blob(-22.6, -2.8, 7.6, 3, 6, 41, 0.2)} {...F("tree")} />
      <Bench x={46} w={12} />
    </g>
  );
}

/** 靜思精舍 on the summit: long white walls, warm wooden shutters and a grey tiled roof. */
function Abode({ open }: { open: boolean }) {
  return (
    <g>
      {open && <ellipse cx="0" cy="-30" rx="66" ry="46" fill="#fff6dc" opacity={0.6} />}
      <Shadow rx={58} />
      <path d="M-54 0v-4.6h108v4.6z" {...F("stone")} />
      <path d="M-54 -1.6h108v1.6h-108z" {...F("stone-dark")} />
      <path d="M-46 -4.6v-24h92v24z" {...F("wall")} />
      <path d="M-46 -28.6h92v3.4h-92z" {...F("wall-shade")} />
      {[-46, 43].map((x) => (
        <path key={x} d={`M${x} -4.6v-24h3v24z`} {...F("wall-shade")} />
      ))}
      {[-32, -17, 17, 32].map((x) => (
        <g key={x}>
          <path d={`M${x - 5} -10.6v-12.4h10v12.4z`} {...F("door")} />
          <Grille x={x - 3.6} y={-21.6} w={7.2} h={9.6} />
        </g>
      ))}
      <g transform="translate(0 -4.6)">
        <Door x={-7} w={14} h={18} fill="door" double />
      </g>
      <TempleRoof
        eave={-28}
        top={-42}
        hw={58}
        thw={34}
        rows={[
          [-32.4, 45],
          [-37, 39],
        ]}
      />
      <Pot x={-50} c="stone-dark" />
      <Pot x={50} c="stone-dark" />
    </g>
  );
}

/** The six stage buildings in STAGES order, and how much bigger than drawn each stands on the map. */
const BUILDING_ART: [() => ReactNode, number][] = [
  [Hall, 1.08],
  [Workshop, 1.24],
  [Station, 1.2],
  [BambooHut, 1.26],
  [Kitchen, 1.28],
  [Warehouse, 1.3],
];
const HOSPITAL_SCALE = 1.18;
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
  { at: { x: 112, y: 930 }, height: 72 },
  { at: { x: 264, y: 590 }, height: 68 },
  { at: { x: 94, y: 560 }, height: 54 },
  { at: { x: 252, y: 470 }, height: 84 },
  { at: { x: 262, y: 870 }, height: 78 },
  { at: { x: 272, y: 1000 }, height: 50 },
  { at: { x: 180, y: 236 }, height: 56 },
];
export const HOSPITAL: Point = { x: 96, y: 790 };

const scaleIsland = (sx: number, sy: number) => `translate(180 575) scale(${sx} ${sy}) translate(-180 -575)`;

/** Street lanterns along the main path (not the six stamp lanterns). */
export const LANTERN_POSTS: Point[] = [
  { x: 206, y: 978 },
  { x: 166, y: 862 },
  { x: 210, y: 760 },
  { x: 168, y: 548 },
  { x: 198, y: 392 },
];

/** Where the six path lanterns stand, in stamp order. */
export const LANTERNS: Point[] = [
  { x: 162, y: 330 },
  { x: 196, y: 318 },
  { x: 163, y: 300 },
  { x: 197, y: 288 },
  { x: 164, y: 270 },
  { x: 198, y: 258 },
];

// ---- the computer view: where things stand once the island lies on its side

/** The spot just in front of a building's door, as the game logic has it. */
const doorOf = (p: Point): Point => ({ x: p.x, y: p.y + 12 });

/**
 * On a computer: where each building is drawn (view units), in PLACES order,
 * then the hospital. With the island on its side the short paths to the doors
 * run up or down from the main road. A building above the road stands at the
 * end of its path, as on the phone; one below it would stand on its own path,
 * so it stands beside the path's end and a short spur runs along its front.
 */
const LAND_BUILDINGS: Point[] = [
  { x: 178, y: 100 },
  { x: 575, y: 276 },
  { x: 556, y: 82 },
  { x: 700, y: 290 },
  { x: 306, y: 282 },
  { x: 176, y: 284 },
  { x: 872, y: 110 },
  { x: 340, y: 84 },
];
/** Index of the hospital in buildingView. */
export const HOSPITAL_INDEX = 7;
/** Where building i (PLACES order, then HOSPITAL_INDEX) is drawn: the middle of its front. */
export const buildingView = (i: number, land: boolean): Point =>
  land ? LAND_BUILDINGS[i] : i === HOSPITAL_INDEX ? HOSPITAL : PLACES[i].at;

/** Computer view: the bit of path from a door point to the building's door, if it needs one. */
function landSpur(i: number): Point[] | null {
  const a = LAND_BUILDINGS[i];
  const d = toView(doorOf(i === HOSPITAL_INDEX ? HOSPITAL : PLACES[i].at), true);
  // Above the road: on up to the front steps.
  if (a.y < d.y) return Math.abs(a.x - d.x) > 1 ? [d, { x: a.x, y: d.y }, { x: a.x, y: a.y + 3 }] : [d, { x: a.x, y: a.y + 3 }];
  return [d, { x: d.x, y: a.y + 7 }, { x: a.x, y: a.y + 7 }];
}

/** Computer view: the six stamp lanterns, either side of the road up to 靜思精舍. */
const LAND_LANTERNS: Point[] = [
  { x: 786, y: 162 },
  { x: 800, y: 197 },
  { x: 814, y: 162 },
  { x: 828, y: 197 },
  { x: 842, y: 162 },
  { x: 856, y: 197 },
];
/** Where stamp lantern i is drawn. */
export const lanternView = (i: number, land: boolean): Point => (land ? LAND_LANTERNS[i] : LANTERNS[i]);
/** Computer view: the welcome arch stands on the short path up to 靜思精舍. */
const LAND_GATE: Point = { x: 872, y: 158 };
/** Computer view: trees moved off a building or road, by index in TREES. */
const LAND_TREES: Record<number, Point> = {
  0: { x: 770, y: 98 },
  1: { x: 752, y: 120 },
  2: { x: 748, y: 80 },
  7: { x: 966, y: 150 },
};
/** Computer view: the bamboo grove, around the hut. */
const LAND_BAMBOO: Point[] = [
  { x: 754, y: 302 },
  { x: 766, y: 288 },
  { x: 778, y: 304 },
  { x: 630, y: 320 },
  { x: 618, y: 308 },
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
  [18, 70, 1],
  [292, 40, 1],
  [150, 22, 0.8],
  [12, 330, 0.9],
  [342, 300, 0.8],
  [338, 470, 1],
  [8, 520, 0.8],
  [14, 760, 1],
  [344, 640, 0.8],
  [336, 880, 1],
  [10, 960, 0.8],
  [120, 1104, 1],
  [340, 1040, 0.9],
  [60, 1098, 0.8],
];

/** Trees, in groups: [x, y, kind, size]. The round tree at 318,760 holds the kite. */
const TREES: [number, number, "round" | "pine" | "palm", number][] = [
  // Cone trees on the west and east slopes of the hill.
  [86, 300, "pine", 0.9],
  [104, 322, "pine", 0.72],
  [70, 326, "pine", 0.66],
  [282, 322, "pine", 0.92],
  [298, 340, "pine", 0.7],
  // Round trees beside the Abode.
  [262, 214, "round", 0.9],
  [278, 232, "round", 0.7],
  [106, 214, "pine", 0.8],
  // A small copse west of the station.
  [60, 472, "round", 0.9],
  [78, 488, "round", 0.68],
  // By the river and the hospital road.
  [48, 650, "round", 1],
  [64, 664, "round", 0.7],
  [318, 760, "round", 0.9],
  [302, 742, "round", 0.66],
  [322, 548, "pine", 0.78],
  // South: a pair by the great hall, palms on the beach.
  [50, 872, "round", 0.85],
  [92, 1046, "palm", 1],
  [74, 1056, "palm", 0.72],
  [306, 1036, "palm", 0.9],
];

/** The bamboo grove around the hut. */
const BAMBOO: number[][] = [
  [302, 438],
  [312, 424],
  [324, 440],
  [214, 424],
  [204, 436],
];

/** Tappable flowers, in small beds. */
const FLOWERS: [number, number, string][] = [
  [62, 1022, "var(--isle-coral)"],
  [72, 1030, "#ffffff"],
  [232, 702, "var(--isle-pink)"],
  [242, 708, "#ffffff"],
  [120, 384, "var(--isle-yellow)"],
];

/** Grass tufts, a few at a time. */
const TUFTS: number[][] = [
  [140, 1016],
  [148, 1022],
  [300, 676],
  [306, 682],
  [126, 470],
  [250, 300],
  [60, 740],
  [290, 980],
];

/** Flat patches on the grass: [cx, cy, rx, ry, seed], darker then lighter. */
const GRASS_DARK: number[][] = [
  [100, 1012, 34, 13, 1],
  [284, 764, 28, 11, 2],
  [300, 940, 20, 8, 3],
  [66, 702, 24, 9, 4],
  [70, 414, 22, 14, 5],
  [302, 520, 16, 20, 6],
  [150, 862, 18, 7, 7],
];
const GRASS_LIGHT: number[][] = [
  [140, 726, 30, 10, 11],
  [250, 386, 24, 8, 12],
  [120, 452, 20, 7, 13],
  [252, 680, 22, 7, 14],
  [270, 932, 16, 6, 16],
];


/** A few pebbles along the edges of the main path, as dots. */
const PEBBLES = (() => {
  const r = rng(77);
  let d = "";
  for (let i = 0; i < TRUNK.length - 1; i++) {
    const a = TRUNK[i];
    const b = TRUNK[i + 1];
    const t = 0.3 + r() * 0.4;
    const side = i % 2 ? 1 : -1;
    d += `M${f1(a.x + (b.x - a.x) * t + side * (3 + r() * 2.4))} ${f1(a.y + (b.y - a.y) * t)}h0.01`;
  }
  return d;
})();

/** The buildings in drawing order: the six stages, the hospital, then 靜思精舍. */
const BUILDING_ORDER = [0, 1, 2, 3, 4, 5, HOSPITAL_INDEX, 6];

/** Grass flicks at view spots: short upright blades, drawn as one path. */
const flicks = (pts: Point[]) => pts.map(({ x, y }) => `M${x} ${y}l-1-3M${f1(x + 2.2)} ${y}l0.3-3.8M${f1(x + 4.2)} ${y}l1.2-2.6`).join("");
const MEADOW_PTS: Point[] = [
  [70, 250], [130, 400], [236, 412], [60, 560], [150, 520], [230, 540], [318, 600], [120, 700], [250, 726], [76, 760],
  [300, 820], [150, 840], [230, 830], [60, 980], [158, 980], [296, 912], [100, 620], [282, 700], [140, 300], [304, 380],
].map(([x, y]) => ({ x, y }));
/** Small grass flicks scattered over the meadow. */
const MEADOW = flicks(MEADOW_PTS);
const MEADOW_LAND = flicks(MEADOW_PTS.map((p) => toView(p, true)));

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
  if (i === HOSPITAL_INDEX) {
    return (
      <g transform={`translate(${p.x} ${p.y})`}>
        <g data-kind="hospital">
          <g transform={`scale(${HOSPITAL_SCALE})`}>
            <Hospital />
          </g>
        </g>
      </g>
    );
  }
  if (i === PLACES.length - 1) {
    return (
      <g transform={`translate(${p.x} ${p.y})`}>
        <g data-kind="building" data-stop={i}>
          <g transform={`scale(${ABODE_SCALE})`}>
            <Abode open={lit >= LANTERNS.length} />
          </g>
          <rect x="-66" y="-64" width="132" height="74" fill="transparent" />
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
  const allPaths = [TRUNK, ...BRANCHES];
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
    <Rock key="r1" {...V(300, 1056)} s={0.8} seed={3} />,
    <Rock key="r2" {...V(60, 1064)} s={0.6} seed={5} />,
    <Rock key="r3" {...V(262, 646)} s={0.5} seed={9} />,
  ];
  const flowers = FLOWERS.map(([x, y, c], i) => <Flower key={`fl${i}`} {...V(x, y)} c={c} />);
  const tufts = TUFTS.map(([x, y], i) => <Grass key={`tu${i}`} {...V(x, y)} />);
  const trees = TREES.map(([x, y, k, s], i) => <Tree key={`t${i}`} {...((land && LAND_TREES[i]) || V(x, y))} kind={k} s={s} />);
  const bamboo = BAMBOO.map(([x, y], i) => <Tree key={`b${i}`} {...(land ? LAND_BAMBOO[i] : V(x, y))} kind="bamboo" s={0.9} />);
  const posts = LANTERN_POSTS.map((_, i) => <LanternPost key={`lp${i}`} {...lanternPostView(i, land)} />);
  const buildings = BUILDING_ORDER.map((i) => (
    <BuildingAt key={`h${i}`} i={i} p={buildingView(i, land)} lit={lit} />
  ));
  const gate = <Gate key="gate" p={land ? LAND_GATE : GATE} />;
  const lamps = LANTERNS.map((_, i) => <PathLantern key={`pl${i}`} {...lanternView(i, land)} lit={i < lit} />);

  /** Computer view: what stands on the island, sorted so nearer things are drawn in front. */
  const standing = () => {
    const keyed = (nodes: ReactNode[], y: (i: number) => number) => nodes.map((n, i) => ({ n, y: y(i) }));
    const all = [
      ...keyed(rocks, (i) => [V(300, 1056), V(60, 1064), V(262, 646)][i].y),
      ...keyed(flowers, (i) => V(FLOWERS[i][0], FLOWERS[i][1]).y),
      ...keyed(tufts, (i) => V(TUFTS[i][0], TUFTS[i][1]).y),
      ...keyed(trees, (i) => (LAND_TREES[i] ?? V(TREES[i][0], TREES[i][1])).y),
      ...keyed(bamboo, (i) => LAND_BAMBOO[i].y),
      ...keyed(posts, (i) => lanternPostView(i, true).y),
      ...keyed(buildings, (i) => buildingView(BUILDING_ORDER[i], true).y),
      { n: gate, y: LAND_GATE.y },
      ...keyed(lamps, (i) => LAND_LANTERNS[i].y),
    ];
    return all.sort((a, b) => a.y - b.y).map((a) => a.n);
  };

  return (
    <>
      <defs>
        <clipPath id="isle-land">
          <path d={ISLAND_PATH} />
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
          <path d="M44 352C66 262 116 160 180 148C252 136 302 240 322 352C262 334 222 340 180 335C130 340 88 334 44 352Z" style={v("hill")} />
          <path d="M44 352C88 334 130 342 180 336C222 342 262 334 322 352C262 344 222 350 180 345C130 350 88 344 44 352Z" style={v("grass-dark")} />

          {/* River: sandy banks, the water, a few white ripples, a lily pad and reeds. */}
          <path d={river} {...S("sand", 26)} />
          <path d={river} {...S("river", 17)} />
          <path d="M58 662c6-2 10-3 16-4M238 641c6-2 10-3 14-5M290 626c4-1.4 7-2.2 11-3M150 648c4 0.4 7 0.4 10 0" {...S("wave", 1.4, 0.9)} />
          <ellipse cx="120" cy="645" rx="4" ry="2.4" {...F("tree")} />
          <circle cx="121" cy="644" r="1.3" {...F("pink")} />
          <ellipse cx="128" cy="647.4" rx="2.6" ry="1.5" {...F("tree-dark")} />
          {!land && (
            <g transform="translate(303 612)">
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
          {[260, 272, 284, 296, 308, 320].map((y) => (
            <path key={y} d={`M174.4 ${y}q5.6 0.8 11.2 0`} {...S("path-dark", 1.2)} />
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
            [224, 250].map((x) => (
              <g key={x} transform={`translate(${x} 1116)`}>
                <DockPost />
              </g>
            ))}
          <path d="M225 1058h24v52h-24z" {...F("wood-dark")} />
          {[1058.6, 1064, 1069.4, 1074.8, 1080.2, 1085.6, 1091, 1096.4, 1101.8].map((y) => (
            <path key={y} d={`M226 ${y}h22v4.4h-22z`} {...F("wood")} />
          ))}
          <path d="M241 1058h7v52h-7z" {...SHADE} />
          {!land && rocks}
        </g>
      </g>

      {land ? (
        <>
          {/* The ground bits that stand up, upright on the turned ground. */}
          <g pointerEvents="none">
            {waves}
            <path d={MEADOW_LAND} {...S("grass-deep", 1)} />
            <g transform={at({ x: 303, y: 612 }, true)}>
              <Reeds />
            </g>
            {[224, 250].map((x) => (
              <g key={x} transform={at({ x, y: 1116 }, true)}>
                <DockPost />
              </g>
            ))}
            {/* Short spurs of path from the door points to the doors. */}
            <g transform="translate(0 1.4)">
              {LAND_BUILDINGS.map((_, i) => {
                const s = landSpur(i);
                return s && <path key={i} d={pathD(s)} {...S("grass-dark", 9.6)} />;
              })}
            </g>
            {LAND_BUILDINGS.map((_, i) => {
              const s = landSpur(i);
              return s && <path key={i} d={pathD(s)} {...S("path", 9.6)} />;
            })}
          </g>
          {standing()}
        </>
      ) : (
        <>
          {/* Flower beds and a few tufts. */}
          <g pointerEvents="none">
            {flowers}
            {tufts}
          </g>

          {/* Trees and the bamboo grove. */}
          {trees}
          {bamboo}

          <g pointerEvents="none">{posts}</g>

          {/* Buildings, drawn a little larger than their art. */}
          {buildings}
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
          <Cloud x={120} y={22} delay={0} />
          <Cloud x={560} y={346} s={0.8} delay={-16} />
          <Cloud x={900} y={20} s={0.7} delay={-30} />
        </>
      ) : (
        <>
          <Cloud x={40} y={40} delay={0} />
          <Cloud x={220} y={120} s={0.8} delay={-16} />
          <Cloud x={120} y={640} s={0.7} delay={-30} />
        </>
      )}
    </g>
  );
}

export function Boat({ land = false }: { land?: boolean }) {
  return (
    <g transform={at({ x: 300, y: 1090 }, land)}>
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
        [1, 25, -75],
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
        [290, 96, 0],
        [26, 520, -6],
        [334, 800, -12],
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
        [160, 1010, "var(--isle-coral)", 0],
        [260, 720, "var(--isle-yellow)", -2],
        [120, 420, "var(--isle-blue)", -4],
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
      <g transform={at({ x: 120, y: 1106 }, land)}>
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

export type QuestThing = "glasses" | "lunch" | "kite" | "can" | "paper" | "bottle";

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
          <path d="M-7 5v-9h14v9z" {...F("white")} />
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

/** An errand item lying on the map, with a soft ground shadow and a big tap target. */
export function QuestItem({ kind, item, x, y, ground = true }: { kind: QuestThing; item: string; x: number; y: number; ground?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g data-kind="quest" data-item={item} style={{ pointerEvents: "auto" }}>
        {/* A soft pulsing ring and a bobbing arrow, so it's easy to spot. */}
        <circle cy="1" r="15" fill={WHITE} opacity={0.6} />
        <circle cy="1" r="15" fill="none" style={{ stroke: C("coral") }} strokeWidth={2} className="isle-quest-ping" />
        {ground && <ellipse cx="0" cy="8" rx="11" ry="2.6" {...GROUND} />}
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
  [24, 34, 0],
  [96, 18, -0.8],
  [252, 16, -1.6],
  [336, 58, -0.4],
  [18, 196, -1.2],
  [346, 330, -2],
  [14, 560, -0.6],
  [346, 770, -1.8],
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

/** Once every lantern is lit: a soft glow and small lights drifting up around the Abode. */
export function AbodeLights({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx="0" cy="-28" rx="70" ry="46" fill="#fff6d8" opacity={0.35} className="isle-glow" />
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

export type VillagerTopic = "recycle" | "kitchen" | "relief" | "bridge";

export interface Villager {
  name: string;
  look: Look;
  /** Size next to the player (1); the map draws everyone at MAP_CHAR_SCALE on top of this. */
  scale: number;
  /** Units per second; they stroll, slower than the player. */
  speed: number;
  topic: VillagerTopic;
  /** Walked there and back along the paths. */
  route: Point[];
}

export const VILLAGERS: Villager[] = [
  {
    name: "環保志工",
    look: { outfit: "volunteer", hair: "ponytail", hairColor: "#303c44", skin: "#f9dec4", accessories: [] },
    scale: 0.96,
    speed: 14,
    topic: "recycle",
    route: [
      { x: 110, y: 580 },
      { x: 188, y: 574 },
      { x: 192, y: 530 },
      { x: 180, y: 486 },
      { x: 236, y: 486 },
    ],
  },
  {
    name: "香積志工",
    look: { outfit: "apron", hair: "short", hairColor: "#7a5440", skin: "#eec29d", accessories: [] },
    scale: 0.96,
    speed: 12,
    topic: "kitchen",
    route: [
      { x: 250, y: 888 },
      { x: 190, y: 884 },
      { x: 190, y: 832 },
      { x: 188, y: 806 },
      { x: 124, y: 806 },
    ],
  },
  {
    name: "小朋友",
    look: { outfit: "sport", hair: "short", hairColor: "#303c44", skin: "#eec29d", accessories: ["strawhat"] },
    scale: 0.74,
    speed: 18,
    topic: "relief",
    route: [
      { x: 232, y: 1040 },
      { x: 222, y: 1014 },
      { x: 208, y: 992 },
      { x: 256, y: 1008 },
    ],
  },
  {
    name: "阿嬤",
    look: { outfit: "volunteer", hair: "bun", hairColor: "#c9c4bc", skin: "#eec29d", accessories: ["flower"] },
    scale: 0.92,
    speed: 9,
    topic: "bridge",
    route: [
      { x: 188, y: 764 },
      { x: 186, y: 712 },
      { x: 182, y: 676 },
      { x: 190, y: 630 },
      { x: 196, y: 604 },
      { x: 246, y: 604 },
    ],
  },
];

/** Route point each villager starts on, so they are spread out. */
const startAt = (i: number) => i % (VILLAGERS[i].route.length - 1);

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
}: {
  where: MutableRefObject<Point[]>;
  hold: MutableRefObject<number | null>;
  /** Villagers with an errand to ask about get a small bubble overhead. */
  asking?: number[];
  /** Drawn in the computer view (the island on its side). */
  land?: boolean;
}) {
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const sizes = useRef<(SVGGElement | null)[]>([]);
  const bodies = useRef<(SVGGElement | null)[]>([]);
  /** Where each one is on its route; kept when the view changes. */
  const walkers = useRef<{ at: Point; next: number; dir: 1 | -1; wait: number; face: 1 | -1; moving: boolean }[] | null>(null);

  useEffect(() => {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const state = (walkers.current ??= VILLAGERS.map((vl, i) => ({
      at: { ...vl.route[startAt(i)] },
      next: startAt(i) + 1,
      dir: 1 as 1 | -1,
      wait: Math.random() * 2,
      face: 1 as 1 | -1,
      moving: false,
    })));
    const draw = (i: number) => {
      const s = state[i];
      const vl = VILLAGERS[i];
      where.current[i] = s.at;
      const k = vl.scale * MAP_CHAR_SCALE;
      const p = toView(s.at, land);
      nodes.current[i]?.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      sizes.current[i]?.setAttribute("transform", `scale(${(k * s.face).toFixed(3)} ${k.toFixed(3)})`);
      bodies.current[i]?.classList.toggle("isle-stroll", s.moving);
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
        const goal = vl.route[s.next];
        const dx = goal.x - s.at.x;
        const dy = goal.y - s.at.y;
        const dist = Math.hypot(dx, dy);
        const stride = vl.speed * dt;
        // Face the way they walk on screen.
        const across = land ? -dy : dx;
        if (Math.abs(across) > 0.3) s.face = across > 0 ? 1 : -1;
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
        const p = vl.route[startAt(i)];
        const k = vl.scale * MAP_CHAR_SCALE;
        return (
          <g key={i} ref={(el) => void (nodes.current[i] = el)} transform={at(p, land)}>
            <g data-kind="villager" data-villager={i} style={{ pointerEvents: "auto" }}>
              <circle cx="0" cy="-16" r="23" fill="transparent" />
              <g ref={(el) => void (sizes.current[i] = el)} transform={`scale(${k} ${k})`}>
                <g ref={(el) => void (bodies.current[i] = el)}>
                  <Avatar look={vl.look} />
                </g>
              </g>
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
