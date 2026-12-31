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
  // 福慧床: a folded bed, navy top full of round holes, cream sides, a carrying strap.
  bed: (
    <>
      {ground(32, 26)}
      <path d="M8 20h48v7H8z" fill={v("bed-side")} />
      <path d="M8 42h48v15H8z" fill={v("bed-side")} />
      <path d="M13 45h7v9h-7zM24 45h7v9h-7zM34 45h7v9h-7zM45 45h7v9h-7z" fill={v("bed-side-dark")} />
      <path d="M12 8h40a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" fill={v("bed")} />
      <path d="M9 25.4h46v1.8H9z" fill={v("bed-dark")} />
      {[13.6, 19.6, 32.6, 38.2].map((y) =>
        [15, 21.8, 28.6, 35.4, 42.2, 49].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill={v("bed-dark")} />),
      )}
      <path d="M27 26.4q5 6 10 0" {...line("strap", 2.2)} />
    </>
  ),
  // 福慧隔屏: a navy pop-up partition with its doorway.
  screen: (
    <>
      {ground(32, 27)}
      <path d="M5 57V20q0-6 6-7l7-1v45z" fill={v("bed-dark")} />
      <path d="M59 57V20q0-6-6-7l-7-1v45z" fill={v("bed-dark")} />
      <path d="M14 57V15q0-7 7-7h22q7 0 7 7v42z" fill={v("bed")} />
      <path d="M22 57V31q0-6 10-6t10 6v26z" fill={v("bed-dark")} />
      <path d="M22 57V31q0-5 6-5.8Q31 42 24.5 57z" fill={v("screen-flap")} />
      <circle cx="21.5" cy="16.5" r="2.6" fill={v("white")} />
      <path d="M27 15.2h16M27 18.2h11" {...line("white", 1.4)} />
    </>
  ),
  // Washing things: a cup with two brushes, and a folded towel.
  wash: (
    <>
      {ground(32, 25)}
      <path d="M17 34L13 9M25 34l3-23" {...line("wash", 3)} />
      <path d="M11 6h5.5v8H12z" fill={v("white")} />
      <path d="M26 7.5h5.5v8H25z" fill={v("white")} />
      <path d="M10.5 13.5L9.8 6.5M31.8 15l.8-7" {...line("water-dark", 1.6)} />
      <path d="M9 28h24l-2.4 29a2.5 2.5 0 0 1-2.5 2.3H14a2.5 2.5 0 0 1-2.5-2.3z" fill={v("water")} />
      <path d="M9.8 37h22.5l-.5 6H10.3z" fill={v("white")} />
      <rect x="33" y="47" width="25" height="12" rx="5" fill={v("wash-towel")} />
      <rect x="34" y="37" width="23" height="11" rx="5" fill={v("white")} />
      <path d="M52 37.2v10.6M52 47.2v11.6" {...line("wash", 1.6)} />
    </>
  ),
  // The letter of blessing: a cream envelope closed with a red heart.
  letter: (
    <>
      {ground(32, 24)}
      <path d="M13 8h38a2 2 0 0 1 2 2v30H11V10a2 2 0 0 1 2-2z" fill={v("white")} />
      <path d="M18 15h28M18 20.5h28M18 26h18" {...line("card-dark", 1.6)} opacity={0.7} />
      <path d="M7 27l25 18 25-18v28a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z" fill={v("envelope")} />
      <path d="M8 57.5L27 41.4M56 57.5L37 41.4" {...line("card-dark", 1.4)} />
      <path d="M32 52c-5-3.6-8-6.2-8-9.4a4.2 4.2 0 0 1 8-1.8 4.2 4.2 0 0 1 8 1.8c0 3.2-3 5.8-8 9.4z" fill={v("heart")} />
    </>
  ),
  // 香積飯: a white pouch, orange below, with a bowl of rice on the front.
  xiangji: (
    <>
      {ground(32, 20)}
      <path d="M15 8h34l2 47a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill={v("white")} />
      <path d="M13.7 36q18-9 36.5-2l.9 21a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill={v("pouch")} />
      <path d="M15 8h34l.3 5H14.8z" fill={v("pouch")} />
      <text x="32" y="25" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={v("pouch-ink")}>
        香積飯
      </text>
      <path d="M20.5 42a11.5 7 0 0 1 23 0z" fill={v("rice")} />
      <path d="M26 38.8h2M32 37.2h2M37 39.6h2" {...line("heart", 1.8)} />
      <path d="M29 40.6h2M35 37.6h1.6" {...line("med", 1.8)} />
      <path d="M19 42h26q-1 11-9 12h-8q-8-1-9-12z" fill={v("bowl")} />
    </>
  ),
  // 香積麵: a round paper bowl of noodles with its lid peeled back.
  noodle: (
    <>
      {ground(32, 20)}
      <path d="M12 26q20-22 41-13-4 11-13 13z" fill={v("white")} />
      <path d="M20 23q14-11 28-8" {...line("pouch", 2)} />
      <ellipse cx="32" cy="28" rx="22" ry="6" fill={v("noodle")} />
      <path d="M15 28q4-4 8 0t8 0 8 0 9 0M19 31q4-3 8 0t8 0 8 0" {...line("rice-dark", 1.4)} />
      <path d="M10 28q22 11 44 0l-5 27a5 5 0 0 1-5 4H20a5 5 0 0 1-5-4z" fill={v("pouch")} />
      <path d="M12.8 41.5q19 8 38.4 0l-1.5 8q-17.5 7-35.4 0z" fill={v("white")} />
      <text x="32" y="51.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill={v("pouch-ink")}>
        香積麵
      </text>
    </>
  ),
  // 五穀粉: a tin with grains on the label and a scoop's worth beside it.
  grain: (
    <>
      {ground(32, 20)}
      <path d="M15 14h34v41a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z" fill={v("grain")} />
      <rect x="13" y="7" width="38" height="9" rx="3" fill={v("grain-dark")} />
      <path d="M15 22h34v28H15z" fill={v("white")} />
      <text x="32" y="32" textAnchor="middle" fontSize="9" fontWeight="800" fill={v("label")}>
        五穀粉
      </text>
      {[
        [22, 41, "grain-dark"], [28, 43.5, "heart"], [34, 40.5, "noodle"], [40, 43.5, "med"], [26, 38, "noodle"], [42, 38.5, "grain-dark"], [35, 45.5, "grain"],
      ].map(([x, y, c]) => (
        <ellipse key={`${x}`} cx={x} cy={y} rx="2.6" ry="1.8" fill={v(c as string)} transform={`rotate(-25 ${x} ${y})`} />
      ))}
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
          <path d="M31 33h4l-3 11h-4zM81 33h4l3 11h-4z" fill={v("band")} />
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
              <g key={i} transform={`translate(${x} ${y}) scale(0.52)`} className={i === items.length - 1 ? "rf-pop" : undefined}>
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
      {/* the navy oval with a white lotus, as on the foundation's cartons */}
      <ellipse cx="57" cy="66" rx="19" ry="11.5" fill={v("bed")} />
      <ellipse cx="57" cy="66" rx="17.2" ry="9.8" {...line("white", 0.8)} />
      <path d="M57 58.500q3.400 4 0 11.500q-3.400-7.500 0-11.500zM55.500 70q-7-1.500-7.500-8q5 1 7.500 8zM58.500 70q7-1.500 7.500-8q-5 1-7.500 8zM54.500 71q-7 1-10-4q6-1.500 10 4zM59.500 71q7 1 10-4q-6-1.500-10 4z" fill={v("white")} />
      {/* this-way-up arrows and care lines */}
      <path d="M83 86v-6m-2 2l2-2 2 2M90 86v-6m-2 2l2-2 2 2" {...line("card-dark", 1.3)} />
      <path d="M22 83h20M22 87h13" {...line("card-dark", 1.3)} />
      {closed && (
        <>
          <path d="M28 44h4v49h-4zM84 44h4v49h-4z" fill={v("band")} />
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
