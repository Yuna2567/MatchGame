import type { CSSProperties, ReactNode } from "react";
import type { IngredientId } from "../lib/kitchen";

// Flat pictures for 蔬食便當, 64×64: soft fills, no dark outlines. Each piece
// uses two or three tones of its own hue (base, a deeper shade on the
// lower-right, a soft white highlight on the upper-left: light comes from the
// top-left). Colours come from the --kit-* variables in
// app/kitchen/kitchen.css, so the colour modes restyle them; each ingredient
// has its own silhouette so shape alone tells them apart.

const fill = (name: string): CSSProperties => ({ fill: `var(--kit-${name})` });
const thin = (name: string, width = 1.6): { stroke: string; strokeWidth: number; strokeLinecap: "round"; fill: "none" } => ({
  stroke: `var(--kit-${name})`,
  strokeWidth: width,
  strokeLinecap: "round",
  fill: "none",
});
/** Same fill and a round-joined stroke of the same tone: softens sharp corners. */
const soft = (name: string, width = 3): CSSProperties => ({
  fill: `var(--kit-${name})`,
  stroke: `var(--kit-${name})`,
  strokeWidth: width,
  strokeLinejoin: "round",
});
const hi = (opacity: number): CSSProperties => ({ fill: "#ffffff", opacity });
const hiLine = (w: number, opacity: number): CSSProperties => ({
  fill: "none",
  stroke: "#ffffff",
  strokeWidth: w,
  strokeLinecap: "round",
  opacity,
});
const shadow = (cx = 32, rx = 22) => <ellipse cx={cx} cy={58.5} rx={rx} ry={2.6} style={{ ...fill("ink"), opacity: 0.08 }} />;

const MOUND = "M8 47C9 28 20 15 32 15s23 13 24 32c-8 4-40 4-48 0z";
// The lit top of the mound, drawn over the full mound in a darker tone.
const MOUND_TOP = "M10 42C11 26 21 15 32 15s21 11 22 27c-8 3.5-36 3.5-44 0z";

// Grains scattered over a mound: x, y, angle.
const GRAINS: [number, number, number][] = [
  [24, 25, -30],
  [32, 21, 10],
  [40, 25, 40],
  [19, 32, -50],
  [27, 31, 20],
  [35, 29, -20],
  [44, 32, 60],
  [15, 40, -15],
  [22, 38, 45],
  [30, 38, -40],
  [38, 36, 15],
  [47, 40, -60],
  [26, 44, 5],
  [34, 44, 70],
  [41, 44, -25],
  [18, 45, 30],
];

/** Small rice grains: a shade tone below-right, the grain on top. */
function Grains({ tones }: { tones: string[] }) {
  return (
    <>
      {GRAINS.map(([x, y, a], i) => {
        const tone = tones[i % tones.length];
        return (
          <g key={`${x}-${y}`} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x + 0.5} cy={y + 0.6} rx={2.3} ry={1.15} style={{ ...fill(tone === "rice" ? "rice-shade" : "grain-shade"), opacity: 0.9 }} />
            <ellipse cx={x} cy={y} rx={2.2} ry={1.05} style={fill(tone)} />
          </g>
        );
      })}
    </>
  );
}

// Corn kernels, laid out row by row inside the cob's outline.
const KERNELS = (() => {
  const out: { x: number; y: number; w: number; h: number; last: boolean }[] = [];
  for (let y = 9; y <= 50; y += 4.6) {
    const t = (y + 2 - 30.5) / 25.5;
    const half = 12.4 * Math.sqrt(Math.max(0, 1 - t * t * t * t));
    const cols = half > 9 ? 4 : 3;
    const w = (half * 2 - 1) / cols;
    for (let c = 0; c < cols; c++) {
      out.push({ x: +(32 - half + 0.5 + c * w).toFixed(2), y, w: +(w - 0.9).toFixed(2), h: 3.8, last: c === cols - 1 });
    }
  }
  return out;
})();

const SHAPES: Record<IngredientId, ReactNode> = {
  rice: (
    <>
      {shadow(32, 24)}
      <path d={MOUND} style={fill("rice-shade")} />
      <path d={MOUND_TOP} style={fill("rice")} />
      <Grains tones={["rice"]} />
    </>
  ),
  grain_rice: (
    <>
      {shadow(32, 24)}
      <path d={MOUND} style={fill("grain-shade")} />
      <path d={MOUND_TOP} style={fill("grain")} />
      <path d="M16 34c2-8 8-14 14-16" style={hiLine(2.4, 0.4)} />
      <Grains tones={["grain-dot", "rice", "grain", "grain-dot", "rice"]} />
    </>
  ),
  // 青江菜: two broad leaves around a pale, ribbed stem.
  greens: (
    <>
      {shadow(32, 16)}
      <path d="M32 58C17 52 8 33 16 11c13 2 20 21 16 47z" style={fill("green")} />
      <path d="M32 58C47 52 56 33 48 11c-13 2-20 21-16 47z" style={fill("green-dark")} />
      <path d="M18 16c-4 14 0 28 9 37" style={hiLine(2.2, 0.3)} />
      {/* veins */}
      <path d="M21 22c2 6 4 12 5 18M15 28c3 2 6 4 9 7M14 38c3 1 6 3 9 5M19 15c1 3 2 5 4 7" {...thin("stem", 1)} opacity={0.7} />
      <path d="M43 22c-2 6-4 12-5 18M49 28c-3 2-6 4-9 7M50 38c-3 1-6 3-9 5" {...thin("green", 1)} opacity={0.8} />
      {/* the pale stem, ribbed, with its right side in shade */}
      <path d="M26.5 58.5c-1-14 1-26 5.5-36 4.5 10 6.5 22 5.5 36z" style={fill("stem")} />
      <path d="M32 22.5c4.5 10 6.5 22 5.5 36H33c1-12 0-24-1-36z" style={{ ...fill("green"), opacity: 0.22 }} />
      <path d="M29.5 55c-.5-10 .5-18 2-25M34.5 55c.3-8 0-15-1.2-21" {...thin("green", 0.9)} opacity={0.45} />
    </>
  ),
  tofu: (
    <>
      {shadow(32, 21)}
      <path d="M12 25l20-11 20 11-20 11z" style={soft("tofu")} />
      <path d="M12 25l20 11v20L12 45z" style={soft("tofu-side")} />
      <path d="M52 25L32 36v20l20-11z" style={soft("tofu-shade")} />
      {/* lit top edges */}
      <path d="M13.5 24.5l18.5-10M32 14.5l16 8.8" style={hiLine(1.3, 0.85)} />
      <path d="M12.8 27v17" style={hiLine(1.1, 0.5)} />
      {/* soft pores on each face */}
      <g style={{ ...fill("tofu-shade"), opacity: 0.9 }}>
        <ellipse cx={26} cy={24} rx={1.1} ry={0.7} />
        <ellipse cx={34} cy={20.5} rx={1} ry={0.6} />
        <ellipse cx={38.5} cy={26.5} rx={1.1} ry={0.7} />
        <ellipse cx={29} cy={29} rx={0.9} ry={0.55} />
        <ellipse cx={42} cy={23} rx={0.8} ry={0.5} />
      </g>
      <g style={{ ...fill("tofu-shade"), opacity: 0.8 }}>
        <circle cx={18} cy={37} r={0.8} />
        <circle cx={24} cy={44} r={0.7} />
        <circle cx={21} cy={48} r={0.6} />
      </g>
      <g style={{ ...fill("tofu-side"), opacity: 0.9 }}>
        <circle cx={42} cy={41} r={0.8} />
        <circle cx={46} cy={36} r={0.7} />
        <circle cx={39} cy={48} r={0.6} />
      </g>
    </>
  ),
  // 香菇: a domed cap with the cross cut on top, pale gills below.
  mushroom: (
    <>
      {shadow(32, 17)}
      <path d="M25 36l-2 19c5 3 13 3 18 0l-2-19z" style={fill("stem")} />
      <path d="M33 36l1.5 20.8c2.6-.3 5-1 6.5-1.8l-2-19z" style={{ ...fill("mushroom-dot"), opacity: 0.8 }} />
      <path d="M27 41v11" style={hiLine(1.3, 0.6)} />
      {/* gills under the rim */}
      <path d="M8 34c9 6 39 6 48 0l-1 3c-9 6-37 6-46 0z" style={fill("mushroom-dot")} />
      <path d="M14 37.5l1 1.5M20 39l.6 1.6M26 39.8l.3 1.7M32 40v1.8M38 39.8l-.3 1.7M44 39l-.6 1.6M50 37.5l-1 1.5" {...thin("mushroom-dark", 0.9)} opacity={0.6} />
      {/* cap: base, shaded lower-right, lit top */}
      <path d="M7 35C7 19 19 9 32 9s25 10 25 26c-9 5-41 5-50 0z" style={fill("mushroom")} />
      <path d="M57 35c-9 5-41 5-50 0 1 2 2 3 3 3.6 10 4 34 4 44 0 1-.6 2-1.6 3-3.6z" style={fill("mushroom-dark")} />
      <path d="M44 12.5c8 4 13 12 13 22.5-3 1.7-6.5 2.8-10 3.4 3.5-8 3.5-18-3-25.9z" style={{ ...fill("mushroom-dark"), opacity: 0.55 }} />
      <path d="M13 26c2-7 8-12.5 15-14" style={hiLine(2.4, 0.3)} />
      {/* pale flecks on the cap */}
      <g style={{ ...fill("mushroom-dot"), opacity: 0.85 }}>
        <ellipse cx={22} cy={22} rx={3.6} ry={2.3} />
        <ellipse cx={36} cy={16} rx={2.8} ry={1.8} />
        <ellipse cx={44} cy={25} rx={2.3} ry={1.6} />
        <ellipse cx={31} cy={27} rx={1.7} ry={1.2} />
        <circle cx={16} cy={30} r={1.1} />
        <circle cx={39} cy={32} r={1} />
        <circle cx={28} cy={14} r={0.9} />
      </g>
    </>
  ),
  corn: (
    <>
      {shadow(32, 15)}
      <path d="M32 5c10 0 13 13 13 28s-4 23-13 23-13-8-13-23 3-28 13-28z" style={fill("corn-line")} />
      {KERNELS.map((k) => (
        <g key={`${k.x}-${k.y}`}>
          <rect x={k.x} y={k.y} width={k.w} height={k.h} rx={1.6} style={fill("corn")} />
          <rect x={k.x + 0.7} y={k.y + 0.6} width={Math.max(0.8, k.w * 0.32)} height={1.1} rx={0.55} style={hi(0.75)} />
          {k.last && <rect x={k.x} y={k.y} width={k.w} height={k.h} rx={1.6} style={{ ...fill("corn-line"), opacity: 0.35 }} />}
        </g>
      ))}
      {/* husk: a pale leaf on the left, a green one on the right */}
      <path d="M32 59C19 57 11 45 13 27c7 8 12 18 19 32z" style={fill("husk")} />
      <path d="M15 32c2 9 7 17 14 23" style={hiLine(1.4, 0.45)} />
      <path d="M32 59c13-2 21-14 19-32-7 8-12 18-19 32z" style={fill("green")} />
      <path d="M32 59c13-2 21-14 19-32-1 13-8 24-19 32z" style={fill("green-dark")} opacity={0.6} />
      <path d="M48 33c-3 9-8 16-14 22" {...thin("green-dark", 1)} opacity={0.8} />
      <path d="M32 59v3" {...thin("husk", 2.4)} />
    </>
  ),
  carrot: (
    <>
      {shadow(26, 18)}
      {/* feathery top */}
      <path d="M45 19c-2-6-1-11 2-15 2 4 2 9 0 15z" style={fill("green")} />
      <path d="M47 19c1-6 5-10 10-11-1 5-4 9-9 12z" style={fill("green-dark")} />
      <path d="M48 21c4-2 9-2 13 0-3 3-8 4-12 3z" style={fill("green")} />
      <path d="M47 18c-.6-4-.4-8 .6-12M49 20c3-3 5-6 7-10" {...thin("stem", 0.8)} opacity={0.7} />
      {/* body, with the lower side in shade and a lit ridge on top */}
      <path d="M8 58c9-11 22-29 30-38 5-5 12 1 8 7-8 9-25 23-38 31z" style={fill("carrot")} />
      <path d="M8 58c13-8 30-22 38-31 2-3 2-5 1-7 0 3-3 6-6 9-9 9-21 19-33 29z" style={fill("carrot-line")} opacity={0.5} />
      <path d="M17 45c6-7 12-14 20-23" style={hiLine(1.8, 0.4)} />
      <path d="M21 45l4 3M29 36l4 3M36 28l3 3M14 52l2 1.6" {...thin("carrot-line", 1.6)} />
    </>
  ),
  // 海帶結: a ribbon of kelp tied in a knot.
  kelp: (
    <>
      {shadow(32, 14)}
      <path d="M25 6c6 8-6 16 0 26s-6 16 0 26h12c-6-10 6-16 0-26s6-18 0-26z" style={fill("kelp")} />
      <path d="M31 6h6c6 8-6 18 0 26s-6 16 0 26h-5c-6-10 6-16 0-26s6-18-1-26z" style={{ ...fill("ink"), opacity: 0.12 }} />
      {/* wavy sheen along the lit edge */}
      <path d="M27 9c3.5 6-3.5 13 .5 20M27.5 36c3 5-3 10 0 18" style={hiLine(1.4, 0.35)} />
      <path d="M31 12c1 4-2 8-1 12M31 42c1 4-2 8 0 12" {...thin("kelp-light", 1.3)} opacity={0.8} />
      {/* the knot band, wrapped across */}
      <path d="M12 27c13-5 27-5 40 0v9c-13-5-27-5-40 0z" style={fill("kelp-light")} />
      <path d="M12 32c13-5 27-5 40 0v4c-13-5-27-5-40 0z" style={{ ...fill("kelp"), opacity: 0.3 }} />
      <path d="M15 28.6c10-3.4 22-3.4 34 0" style={hiLine(1.2, 0.5)} />
      <ellipse cx={32} cy={31.5} rx={4.5} ry={5.5} style={fill("kelp")} />
      <ellipse cx={30.8} cy={30} rx={1.6} ry={2.2} style={hi(0.3)} />
    </>
  ),
  // A thick slice of steamed pumpkin: orange flesh on a curved green rind.
  pumpkin: (
    <>
      {shadow(32, 24)}
      <path d="M6 30c8 20 44 20 52 0-3 16-15 26-26 26S9 46 6 30z" style={fill("pumpkin-rind")} />
      <path d="M58 30c-3 16-15 26-26 26 9-3 19-11 22-22z" style={{ ...fill("ink"), opacity: 0.12 }} />
      <path d="M10 38c4 8 12 13 20 14" style={hiLine(1.2, 0.35)} />
      <path d="M6 30c3-10 15-17 26-17s23 7 26 17c-8 18-44 18-52 0z" style={fill("pumpkin")} />
      <path d="M8 33c9 12 39 12 48 0" {...thin("pumpkin-seed", 1.2)} opacity={0.35} />
      <path d="M12 30c3-7 11-12 20-12s17 5 20 12c-6 3-34 3-40 0z" style={fill("pumpkin-light")} />
      <path d="M15 25c4-4 10-6 15-6.5" style={hiLine(1.8, 0.55)} />
      <g style={fill("pumpkin-seed")}>
        <ellipse cx={24} cy={25.5} rx={2.6} ry={1.5} transform="rotate(-15 24 25.5)" />
        <ellipse cx={33} cy={22.5} rx={2.6} ry={1.5} />
        <ellipse cx={42} cy={25.5} rx={2.6} ry={1.5} transform="rotate(15 42 25.5)" />
      </g>
      <g style={hi(0.6)}>
        <ellipse cx={23.2} cy={25.2} rx={1} ry={0.5} transform="rotate(-15 23.2 25.2)" />
        <ellipse cx={32.2} cy={22} rx={1} ry={0.5} />
        <ellipse cx={41.2} cy={24.8} rx={1} ry={0.5} transform="rotate(15 41.2 24.8)" />
      </g>
    </>
  ),
  // 杏鮑菇: a tall thick stem with a small flat cap.
  eryngii: (
    <>
      {shadow(32, 14)}
      <path d="M22 20c-1 12-3 24-2 32 1 6 23 6 24 0 1-8-1-20-2-32z" style={fill("eryngii")} />
      <path d="M36 20c1 12 3 24 2 32-1 4-5 5-8 5 3-2 4-4 4-8 0-9-1-19-2-29z" style={fill("eryngii-shade")} />
      <path d="M24.5 26c-.8 9-1.8 18-1.6 25" style={hiLine(2, 0.7)} />
      <path d="M27 28v20M33 30v18M30 36v15" {...thin("eryngii-shade", 1.2)} />
      {/* gills under the cap */}
      <path d="M16 21c5 3.5 27 3.5 32 0l-3 4c-6 2-20 2-26 0z" style={fill("eryngii-shade")} />
      <path d="M22 23.6l1 1.6M27 24.4l.4 1.6M32 24.6v1.6M37 24.4l-.4 1.6M42 23.6l-1 1.6" {...thin("eryngii-cap", 0.8)} opacity={0.5} />
      {/* cap */}
      <path d="M14 20c0-8 8-13 18-13s18 5 18 13c-6 4-30 4-36 0z" style={fill("eryngii-cap")} />
      <path d="M50 20c-6 4-30 4-36 0 0 .9.2 1.7.6 2.4 7 3.2 28 3.2 34.8 0 .4-.7.6-1.5.6-2.4z" style={{ ...fill("ink"), opacity: 0.15 }} />
      <path d="M19 15c3-3.5 8-5 13-5" style={hiLine(1.8, 0.35)} />
    </>
  ),
};

export function IngredientArt({ id, className }: { id: IngredientId; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      {SHAPES[id]}
    </svg>
  );
}

function Piece({ id, x, y, size }: { id: IngredientId; x: number; y: number; size: number }) {
  return (
    <g className="kit-drop">
      <svg x={x} y={y} width={size} height={size} viewBox="0 0 64 64" overflow="visible">
        {SHAPES[id]}
      </svg>
    </g>
  );
}

/**
 * Side compartments on the right of the box for each box size: where each
 * piece goes (x, y, size) and the divider lines.
 */
const LAYOUTS: Record<number, { pieces: [number, number, number][][]; dividers: string }> = {
  2: {
    pieces: [
      [[118, 24, 36], [160, 24, 36]],
      [[118, 74, 36], [160, 74, 36]],
    ],
    dividers: "M108 22v96M114 70h86",
  },
  3: {
    pieces: [
      [[120, 19, 30], [162, 19, 30]],
      [[120, 55, 30], [162, 55, 30]],
      [[120, 91, 30], [162, 91, 30]],
    ],
    dividers: "M108 22v96M114 52h86M114 88h86",
  },
  4: {
    pieces: [[[118, 25, 38]], [[160, 25, 38]], [[118, 75, 38]], [[160, 75, 38]]],
    dividers: "M108 22v96M114 70h86M157 22v96",
  },
};

// Wood grain on the frame: long soft waves, a couple of knots.
const GRAIN =
  "M22 10.5c30-2 60 1.5 90-.5s58-1 84 1M30 128c40 1.6 80-1.2 120 .2s34 .8 44-.2M8.5 30c-1 20 1 40-.2 60M211.5 34c1 18-1 36 .2 54";

/**
 * A wooden lunchbox seen from above: rice on the left, two to four sides on
 * the right (slots), filled in the order they went in.
 */
export function LunchboxArt({ items, slots = 3, className }: { items: IngredientId[]; slots?: number; className?: string }) {
  const layout = LAYOUTS[slots] ?? LAYOUTS[3];
  const base = items.find((id) => id === "rice" || id === "grain_rice");
  const sides = items.filter((id) => id !== base).slice(0, layout.pieces.length);
  return (
    <svg viewBox="0 0 220 140" className={className} aria-hidden="true" focusable="false">
      <ellipse cx={112} cy={134} rx={102} ry={5} style={{ ...fill("ink"), opacity: 0.08 }} />
      {/* frame: base wood, a front lip in shade, a lit bevel on the top-left */}
      <rect x={4} y={6} width={212} height={128} rx={16} style={fill("wood")} />
      <path d="M4 118H216A16 16 0 0 1 200 134H20A16 16 0 0 1 4 118Z" style={fill("wood-dark")} />
      <path d="M216 22v96H210V22A16 16 0 0 0 200 6 16 16 0 0 1 216 22Z" style={{ ...fill("wood-dark"), opacity: 0.7 }} />
      <path d="M9 106V22A12 12 0 0 1 21 10H190" {...thin("wood-light", 2.2)} />
      <path d={GRAIN} {...thin("wood-grain", 1)} opacity={0.55} />
      <ellipse cx={170} cy={11.4} rx={3} ry={1.3} style={{ ...fill("wood-grain"), opacity: 0.5 }} />
      {/* small pegs at the corners */}
      {[
        [11, 13],
        [209, 13],
        [11, 125],
        [209, 125],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={2} style={fill("wood-grain")} />
          <circle cx={cx - 0.5} cy={cy - 0.5} r={0.8} style={fill("wood-light")} />
        </g>
      ))}
      {/* the tray, sunk in: its top and left walls in shade */}
      <rect x={14} y={16} width={192} height={108} rx={10} style={fill("box")} />
      <rect x={14} y={16} width={192} height={108} rx={10} style={{ ...fill("divider"), opacity: 0.5 }} />
      <rect x={17} y={19.5} width={189} height={104.5} rx={8.5} style={fill("box")} />
      <path d={layout.dividers} strokeWidth={3.4} strokeLinecap="round" style={{ stroke: "var(--kit-divider)" }} />
      <path d={layout.dividers} transform="translate(-0.7 -0.7)" strokeWidth={1} strokeLinecap="round" style={{ stroke: "#ffffff", opacity: 0.55 }} />
      {base && <Piece key={base} id={base} x={20} y={26} size={84} />}
      {sides.map((id, i) => (
        <g key={id}>
          {layout.pieces[i].map(([x, y, size]) => (
            <Piece key={x} id={id} x={x} y={y} size={size} />
          ))}
        </g>
      ))}
    </svg>
  );
}
