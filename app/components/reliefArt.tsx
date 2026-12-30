import type { ReactNode } from "react";
import type { ReliefItemId } from "../lib/relief";

// Flat drawings for 物資打包: soft fills, no dark outlines. Each shape uses two
// or three tones of its own hue: the base, a deeper shade on the lower-right
// and a soft white highlight on the upper-left (light comes from the
// top-left). Colours come from CSS variables in app/relief/relief.css so the
// colour-blind modes can swap them; every item also has its own silhouette and
// is always shown with its name.

const v = (name: string) => `var(--rf-${name})`;
const line = (name: string, w = 1.6) => ({
  stroke: v(name),
  strokeWidth: w,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
});
/** Soft white highlight stroke. */
const hl = (w: number, opacity: number) => ({ ...line("white", w), stroke: "#ffffff", opacity });
/** A deeper tone laid over a base: ink at low opacity. */
const SHADE = { fill: v("ink"), opacity: 0.12 };
const ground = (cx = 32, rx = 22) => <ellipse cx={cx} cy="60.5" rx={rx} ry="2.2" fill={v("ink")} opacity={0.08} />;

/** One folded blanket seen from the front, with its fold rolled on the left. */
function Fold({ x, y, w, tone }: { x: number; y: number; w: number; tone: string }) {
  return (
    <>
      <rect x={x} y={y} width={w} height="13" rx="6" fill={v(tone)} />
      <path d={`M${x + 4} ${y + 10.5}h${w - 8}a6 6 0 0 1-4 2.5H${x + 6}a6 6 0 0 1-2-2.5z`} {...SHADE} />
      <path d={`M${x + 6} ${y}a6 6 0 0 0 0 13 4.5 6.5 0 0 0 0-13z`} fill="#ffffff" opacity={0.28} />
      <path d={`M${x + 8} ${y + 2}h${w - 14}`} {...hl(1.2, 0.45)} />
      <path d={`M${x + 11} ${y + 6.5}h${w - 17}`} {...line("paper", 1.2)} strokeDasharray="2.6 2.4" opacity={0.85} />
    </>
  );
}

// A crimped snack pack, x 9 to 55: saw-tooth seals top and bottom.
const CRACKER_PACK = (() => {
  const teeth = Array.from({ length: 23 }, (_, i) => `${9 + (i + 1) * 2} ${i % 2 ? 14 : 16.5}`);
  const bottom = Array.from({ length: 23 }, (_, i) => `${55 - (i + 1) * 2} ${i % 2 ? 47.5 : 50}`);
  return `M9 14L${teeth.join("L")}V47.5L${bottom.join("L")}Z`;
})();

const ITEM_ART: Record<ReliefItemId, ReactNode> = {
  blanket: (
    <>
      {ground(32, 24)}
      <Fold x={9} y={41} w={46} tone="blanket-dark" />
      <Fold x={11} y={28.5} w={44} tone="blanket" />
      <Fold x={8} y={16} w={46} tone="blanket-dark" />
      {/* a small sewn-on tag */}
      <path d="M48 29h5v6.5l-2.5-1.6-2.5 1.6z" fill={v("paper")} />
    </>
  ),
  rice: (
    <>
      {ground(32, 18)}
      {/* gathered top and the tie */}
      <path d="M22 15l-5-9 7 3 3-5 2 7M42 15l5-9-7 3-3-5-2 7" fill={v("rice-dark")} />
      <path d="M24 9.5l3-3.5 2 6M40 9.5l-3-3.5-2 6" {...hl(1, 0.45)} />
      <path d="M20 16c-6 12-8 24-6 35 1 6 8 8 18 8s17-2 18-8c2-11 0-23-6-35z" fill={v("rice")} />
      <path d="M44 16c6 12 8 24 6 35-1 6-8 8-18 8 6-1 11-3 12-8 2-11 1-23-3-35z" fill={v("rice-dark")} opacity={0.45} />
      <path d="M19.5 24c-3 8-4 16-3.4 24" {...hl(2, 0.5)} />
      <path d="M20 16c4 2 20 2 24 0" {...line("rice-dark", 2.4)} />
      <path d="M22 19.6c4 1 16 1 20 0" {...line("rice-dark", 0.9)} strokeDasharray="1.6 1.8" opacity={0.8} />
      {/* round patch with the character */}
      <circle cx="32.4" cy="40.4" r="10" fill={v("rice-dark")} opacity={0.35} />
      <circle cx="32" cy="40" r="10" fill={v("paper")} />
      <text x="32" y="46" textAnchor="middle" fontSize="16" fontWeight="800" fill={v("label")}>
        米
      </text>
      {/* a few spilled grains */}
      <ellipse cx="12" cy="59" rx="1.5" ry="0.8" fill={v("rice-dark")} transform="rotate(-20 12 59)" />
      <ellipse cx="53" cy="59.5" rx="1.5" ry="0.8" fill={v("rice-dark")} transform="rotate(25 53 59.5)" />
    </>
  ),
  water: (
    <>
      {ground(32, 15)}
      {/* ridged cap and neck ring */}
      <rect x="26" y="3" width="12" height="7" rx="1.5" fill={v("navy")} />
      <path d="M28.5 4.5v4M31 4.5v4M33.5 4.5v4M36 4.5v4" {...line("white", 0.7)} opacity={0.35} />
      <rect x="25" y="9.5" width="14" height="2.4" rx="1.2" fill={v("water-dark")} />
      <path d="M27 11.5h10v4c6 3 8 7 8 12v27a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V27c0-5 2-9 8-12z" fill={v("water")} />
      <path d="M38 16c5 3 7 7 7 11v27a5 5 0 0 1-5 5h-3c2-1 3-3 3-5V27c0-4-.6-8-2-11z" fill={v("water-dark")} />
      {/* moulded ribs and a lit streak */}
      <path d="M20 47h24M20 52h24" {...line("water-dark", 1.2)} opacity={0.8} />
      <path d="M23 22c-1.5 2-2 4-2 6v20" {...hl(2, 0.7)} />
      {/* label */}
      <rect x="19" y="30" width="26" height="12" fill={v("paper")} />
      <path d="M38 30h7v12h-7z" {...SHADE} opacity={0.08} />
      <path d="M23 36c2-2 4-2 6 0s4 2 6 0 4-2 6 0" {...line("navy", 1.4)} />
    </>
  ),
  food: (
    <>
      {ground(32, 22)}
      <path d={CRACKER_PACK} fill={v("food")} />
      {/* crimped seals top and bottom, a deeper tone */}
      <path d="M9 17h46v4H9zM9 44h46v3.5H9z" {...SHADE} />
      <path d="M13 19.5v-1M17 19.5v-1M21 19.5v-1M25 19.5v-1M29 19.5v-1M33 19.5v-1M37 19.5v-1M41 19.5v-1M45 19.5v-1M49 19.5v-1M53 19.5v-1" {...line("white", 0.9)} stroke="#ffffff" opacity={0.4} />
      <path d="M50.5 21v23H55V21z" {...SHADE} opacity={0.1} />
      <path d="M12.5 23v18" {...hl(1.6, 0.4)} />
      {/* window onto the crackers */}
      <rect x="17" y="24" width="30" height="18" rx="4" fill={v("paper")} />
      {[20.5, 33.5].map((x) => (
        <g key={x}>
          <rect x={x + 0.6} y="27.6" width="10" height="11.6" rx="2" fill={v("cracker-dot")} opacity={0.45} />
          <rect x={x} y="27" width="10" height="11.6" rx="2" fill={v("cracker")} />
          <path d={`M${x + 1.6} ${28.6}h4`} {...hl(1, 0.6)} />
          {[30.4, 35.4].map((y) =>
            [x + 3, x + 7].map((cx) => <circle key={`${cx}-${y}`} cx={cx} cy={y} r="0.8" fill={v("cracker-dot")} />),
          )}
        </g>
      ))}
    </>
  ),
  mat: (
    <>
      {ground(32, 24)}
      <path d="M12 22h34v22H12a7 11 0 0 1 0-22z" fill={v("mat")} />
      <path d="M8 38.5c1.2 3.4 2.6 5.5 4 5.5h34v-4H12c-1.6 0-3-.6-4-1.5z" {...SHADE} />
      <path d="M13 25.5h30" {...hl(1.6, 0.4)} />
      {/* ribbed weave along the roll */}
      <path d="M12 29.5h33M12 33h33M12 36.5h33" {...line("mat-dark", 0.8)} opacity={0.8} />
      {/* rolled end with its spiral */}
      <ellipse cx="46" cy="33" rx="8" ry="11" fill={v("mat-dark")} />
      <ellipse cx="46" cy="33" rx="8" ry="11" {...SHADE} opacity={0.08} />
      <path d="M46 33c0-3 3-3 3 0s-5 5-6 0 4-8 7-4 1 12-6 10" {...line("mat", 1.4)} />
      <path d="M41.5 25.5c-1.5 2.5-2 5-2 7.5" {...hl(1.1, 0.45)} />
      {/* straps */}
      {[20, 34].map((x) => (
        <g key={x}>
          <path d={`M${x} 21.5v23`} stroke={v("strap")} strokeWidth={3.2} strokeLinecap="round" />
          <rect x={x - 2.2} y="31" width="4.4" height="3.6" rx="1" fill={v("mat-dark")} opacity={0.7} />
        </g>
      ))}
    </>
  ),
  med: (
    <>
      {ground(32, 24)}
      <path d="M24 19v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6" {...line("med-dark", 3.2)} />
      <rect x="8" y="19" width="48" height="36" rx="8" fill={v("med")} />
      <path d="M48 19a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8h-3V19z" {...SHADE} opacity={0.1} />
      {/* lid seam and latches */}
      <path d="M8 29h48" {...line("med-dark", 1.6)} />
      <path d="M8 27a8 8 0 0 1 8-8h32a8 8 0 0 1 8 8v2H8z" fill={v("med-dark")} opacity={0.35} />
      <rect x="15" y="26.6" width="5" height="5" rx="1.2" fill={v("paper")} opacity={0.9} />
      <rect x="44" y="26.6" width="5" height="5" rx="1.2" fill={v("paper")} opacity={0.9} />
      <path d="M12 22.5h22" {...hl(1.6, 0.4)} />
      {/* white cross with a soft lower-right shade */}
      <path d="M28.6 33.6h8v6h6v8h-6v6h-8v-6h-6v-8h6z" {...SHADE} />
      <path d="M28 33h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill={v("white")} />
    </>
  ),
  light: (
    <>
      {ground(28, 20)}
      {/* body with grip rings, and the switch */}
      <rect x="8" y="27" width="32" height="13" rx="4" fill={v("navy")} />
      <path d="M8 36h32v1a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#000000" opacity={0.12} />
      <path d="M11 30h26" {...hl(1.3, 0.3)} />
      <path d="M13 29v9M16 29v9" {...line("white", 0.9)} stroke="#ffffff" opacity={0.25} />
      <rect x="21" y="24" width="7" height="4" rx="1.2" fill={v("gold")} />
      {/* head and lens */}
      <path d="M38 26l5-3v21l-5-3z" fill={v("navy")} />
      <path d="M38 26l5-3v4l-5 2z" fill="#ffffff" opacity={0.25} />
      <path d="M43 22l7-2v27l-7-2z" fill={v("light")} />
      <path d="M50 20v27" {...line("gold", 2.6)} />
      {/* beam */}
      <path d="M55 22l5-3M56 33.5h6M55 45l5 3" {...line("gold", 2.6)} />
    </>
  ),
  coat: (
    <>
      {ground(32, 24)}
      <path d="M24 10c2-4 14-4 16 0l4 8 9 6 5 20-7 2-4-12v22H17V34l-4 12-7-2 5-20 9-6z" fill={v("coat")} />
      {/* right half and right sleeve a shade deeper */}
      <path d="M32 19c4 0 8-3 8-9l4 8 9 6 5 20-7 2-4-12v22H32z" {...SHADE} opacity={0.1} />
      <path d="M58 44l-7 2-1-3.6 7-2z" fill={v("coat-dark")} />
      <path d="M6 44l7 2 1-3.6-7-2z" fill={v("coat-dark")} />
      <path d="M11.5 26l-3.6 14" {...hl(1.6, 0.4)} />
      <path d="M20 27v24" {...hl(1.4, 0.35)} />
      {/* collar */}
      <path d="M24 10c0 6 4 9 8 9s8-3 8-9c-2-4-14-4-16 0z" fill={v("coat-dark")} />
      <path d="M26 11c1 3.5 3.5 5.5 6 5.5" {...hl(1, 0.35)} />
      {/* zip with its pull, and two pocket flaps */}
      <path d="M32 19v37" {...line("coat-dark", 1.8)} />
      <path d="M32 21v33" {...line("white", 0.6)} stroke="#ffffff" strokeDasharray="0.8 1.6" opacity={0.6} />
      <rect x="30.4" y="21" width="3.2" height="5" rx="1.2" fill={v("coat-dark")} />
      <path d="M20 41h8M36 41h8" {...line("coat-dark", 2.2)} />
    </>
  ),
  mask: (
    <>
      {ground(32, 20)}
      <path d="M14 26c-8-2-10 14-1 14M50 26c8-2 10 14 1 14" {...line("mask-dark", 2.4)} />
      <path d="M14 22c10-4 26-4 36 0v18c-4 8-12 10-18 10s-14-2-18-10z" fill={v("mask")} />
      <path d="M14 40c4 8 12 10 18 10s14-2 18-10v-3.6c-4 7-12 9-18 9s-14-2-18-9z" fill={v("mask-dark")} opacity={0.4} />
      {/* pleats: a deeper line with a lit edge just above */}
      <path d="M17 30h30M18 37h28" {...line("mask-dark", 1.8)} />
      <path d="M17 28.4h30M18 35.4h28" {...hl(1, 0.6)} />
      {/* nose wire */}
      <path d="M24 23.4c5-1.2 11-1.2 16 0" {...line("paper", 1.8)} opacity={0.9} />
      <path d="M26 15c4-1 8-1 12 0" {...line("mask-dark", 2)} opacity={0.6} />
    </>
  ),
  flask: (
    <>
      {ground(32, 16)}
      {/* cup-lid with ridges */}
      <rect x="21" y="5" width="22" height="9" rx="3" fill={v("navy")} />
      <path d="M25 7v5M29 7v5M33 7v5M37 7v5" {...line("white", 0.8)} stroke="#ffffff" opacity={0.3} />
      <path d="M20 16h24a2 2 0 0 1 2 2v36a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V18a2 2 0 0 1 2-2z" fill={v("flask")} />
      <path d="M37 16h7a2 2 0 0 1 2 2v36a6 6 0 0 1-6 6h-3z" fill={v("flask-dark")} />
      <rect x="18" y="13" width="28" height="4" rx="2" fill={v("flask-dark")} />
      {/* band near the base */}
      <path d="M18 49h28" {...line("flask-dark", 2.2)} />
      <path d="M18 47.4h19" {...hl(0.9, 0.5)} />
      <path d="M24 23v18" {...hl(2.6, 0.7)} />
      <path d="M28 24v6" {...hl(1.4, 0.45)} />
    </>
  ),
};

/** One relief item, 64×64. Decorative: the caller shows the name. */
export function ItemArt({ id, className }: { id: ReliefItemId; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {ITEM_ART[id]}
    </svg>
  );
}

/** Where each packed item peeks out of the open box (viewBox 120×100). */
function slot(i: number) {
  const row = Math.floor(i / 4);
  const col = i % 4;
  return { x: 17 + col * 19 + (row % 2) * 9, y: 14 + row * 8 };
}

/** The cardboard box: open with what's inside so far, or closed and taped. */
export function BoxArt({
  items,
  closed,
  className,
}: {
  items: ReliefItemId[];
  closed: boolean;
  className?: string;
}) {
  const cardboard = v("card");
  const dark = v("card-dark");
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="62" cy="94" rx="50" ry="4" fill={v("ink")} opacity={0.08} />
      {closed ? (
        <>
          <path d="M16 44h88l-6-11H22z" fill={dark} />
          <path d="M22 33h76l1.2 2.2H20.8z" fill="#ffffff" opacity={0.3} />
          <path d="M60 33v11" {...line("ink", 0.8)} opacity={0.2} />
          <path d="M54 33h12v11H54z" fill={v("tape")} />
        </>
      ) : (
        <>
          {/* back wall seen from inside, deeper at the bottom */}
          <path d="M22 44V31h76v13" fill={dark} />
          <path d="M22 37h76v7H22z" {...SHADE} />
          {/* side flaps folded out, with corrugated cut edges */}
          <path d="M16 44L3 33l12-7 9 6z" fill={dark} />
          <path d="M3 33l12-7 1.6 1z" fill="#ffffff" opacity={0.35} />
          <path d="M104 44l13-11-12-7-9 6z" fill={dark} />
          <path d="M117 33l-12-7-1.6 1z" fill="#ffffff" opacity={0.25} />
          <path d="M96 32l9-6 12 7-13 11z" {...SHADE} opacity={0.08} />
          {items.map((id, i) => {
            const { x, y } = slot(i);
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(0.5)`} className={i === items.length - 1 ? "rf-pop" : undefined}>
                {ITEM_ART[id]}
              </g>
            );
          })}
        </>
      )}
      {/* front: base, a shaded right end, a lit left edge */}
      <path d="M16 44h88v46a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill={cardboard} />
      <path d="M96 44h8v46a3 3 0 0 1-3 3h-5z" {...SHADE} opacity={0.08} />
      <path d="M16 44h88v6H16z" fill={dark} opacity={0.45} />
      <path d="M16 44h88v1.4H16z" fill="#ffffff" opacity={0.35} />
      <path d="M19.5 53v36" {...hl(1.4, 0.35)} />
      {/* hand hole */}
      <rect x="27" y="60" width="20" height="6" rx="3" fill={dark} />
      <path d="M29 65.4h16" {...line("card", 1)} opacity={0.9} />
      {/* this-way-up arrows */}
      <path d="M29 84v-7m-2.4 2.4L29 77l2.4 2.4M37 84v-7m-2.4 2.4L37 77l2.4 2.4" {...line("card-dark", 1.4)} />
      <path d="M26 86.5h14" {...line("card-dark", 1.4)} />
      {/* address label */}
      <rect x="70.6" y="62.6" width="24" height="17" rx="2" fill={dark} opacity={0.35} />
      <rect x="70" y="62" width="24" height="17" rx="2" fill={v("paper")} />
      <path d="M74 67.5h16M74 73h11" {...line("card-dark", 1.4)} />
      {closed && (
        <>
          <path d="M54 44h12v22H54z" fill={v("tape")} />
          <path d="M54 66l2-1.2 2 1.2 2-1.2 2 1.2 2-1.2 2 1.2v1H54z" fill={v("tape")} />
          <path d="M64.5 44v21" {...line("card-dark", 0.8)} opacity={0.3} />
          <path d="M55.4 46v17" {...hl(0.9, 0.6)} />
        </>
      )}
    </svg>
  );
}

/** The truck, with one small box on the flatbed for each box packed (up to 12). */
export function TruckArt({ boxes, className }: { boxes: number; className?: string }) {
  const shown = Math.min(boxes, 12);
  return (
    <svg viewBox="0 0 200 74" className={className} aria-hidden="true">
      {/* road with a soft shadow under the truck */}
      <path d="M4 68.5h192" {...line("road", 2)} opacity={0.7} />
      <ellipse cx="98" cy="67.5" rx="92" ry="2.4" fill={v("ink")} opacity={0.08} />
      {Array.from({ length: shown }, (_, i) => {
        const row = Math.floor(i / 6);
        const col = i % 6;
        return (
          <g key={i} transform={`translate(${14 + col * 19 + row * 6} ${34 - row * 14})`}>
            <rect width="17" height="14" rx="1.5" fill={v("card")} />
            <path d="M0 11h17v1.5a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 0 12.5z" fill={v("card-dark")} />
            <path d="M13.5 0h2A1.5 1.5 0 0 1 17 1.5V11h-3.5z" {...SHADE} opacity={0.1} />
            <path d="M1.5 1h5" {...hl(0.9, 0.5)} />
            <path d="M7 0h3v14H7z" fill={v("tape")} />
          </g>
        );
      })}
      {/* flatbed with a rail and stakes */}
      <rect x="8" y="48" width="124" height="8" rx="2" fill={v("truck-dark")} />
      <path d="M10 49.6h120" {...hl(1, 0.3)} />
      <path d="M10 40v8M130 40v8" {...line("truck-dark", 2.2)} />
      <path d="M8 53h124v3H10a2 2 0 0 1-2-2z" fill="#000000" opacity={0.12} />
      {/* cab */}
      <path d="M134 56V30a6 6 0 0 1 6-6h22c4 0 6 2 8 5l12 15c2 2 3 5 3 8v4z" fill={v("truck")} />
      <path d="M134 50h51v6h-51z" fill="#000000" opacity={0.1} />
      <path d="M137 32v14" {...hl(1.6, 0.35)} />
      <path d="M140 26.6h18" {...hl(1.4, 0.35)} />
      <path d="M156 30h6c2 0 3 1 4 2l9 11h-19z" fill={v("window")} />
      <path d="M160 32l-3 5M165 33.5l-4 6" {...line("white", 1.4)} stroke="#ffffff" opacity={0.7} />
      <path d="M140 30h12v12h-12z" fill={v("window")} opacity={0.9} />
      <path d="M142 32l-1 2M145 32l-3 5" {...line("white", 1.2)} stroke="#ffffff" opacity={0.7} />
      {/* door seam, handle, mirror */}
      <path d="M154 28v22" {...line("truck-dark", 1)} opacity={0.6} />
      <rect x="146" y="45" width="5" height="1.8" rx="0.9" fill={v("truck-dark")} />
      <rect x="152" y="31" width="2.4" height="6" rx="1" fill={v("truck-dark")} />
      {/* bumper, headlight */}
      <path d="M132 52h55v4h-55z" fill={v("truck-dark")} />
      <rect x="180" y="45" width="6" height="4" rx="1.5" fill={v("gold")} />
      <rect x="180.8" y="45.6" width="2.2" height="1.4" rx="0.7" fill="#ffffff" opacity={0.6} />
      {/* wheels: tyre, rim, hub with bolts */}
      {[34, 104, 164].map((cx) => (
        <g key={cx}>
          <path d={`M${cx - 10.5} 56a10.5 10.5 0 0 1 21 0z`} fill={v("truck-dark")} />
          <circle cx={cx} cy="60" r="8" fill={v("wheel")} />
          <circle cx={cx} cy="60" r="4.6" fill={v("hub")} />
          <path d={`M${cx - 3.2} 58a3.6 3.6 0 0 1 3.2-2`} {...hl(1, 0.7)} />
          <circle cx={cx} cy="60" r="1.5" fill={v("wheel")} opacity={0.5} />
          {[0, 90, 180, 270].map((a) => {
            const r = (a * Math.PI) / 180;
            return <circle key={a} cx={+(cx + 3 * Math.cos(r)).toFixed(2)} cy={+(60 + 3 * Math.sin(r)).toFixed(2)} r="0.6" fill={v("wheel")} opacity={0.45} />;
          })}
        </g>
      ))}
    </svg>
  );
}
