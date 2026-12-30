import type { CSSProperties } from "react";
import type { CoinKind, DropKind } from "../lib/bamboo";

// Flat drawings for 竹筒歲月: soft fills, no dark outlines. Each shape is built
// from two or three tones of its own hue: the base, a darker shade on the
// lower-right, and a soft white highlight on the upper-left (light comes from
// the top-left). Colours come from the --bb-* variables in
// app/bamboo/bamboo.css so the colour-blind modes restyle them.

const fill = (v: string): CSSProperties => ({ fill: `var(--bb-${v})` });
const line = (v: string, w: number): CSSProperties => ({
  fill: "none",
  stroke: `var(--bb-${v})`,
  strokeWidth: w,
  strokeLinecap: "round",
  strokeLinejoin: "round",
});
/** A soft white highlight laid over a base tone. */
const hi = (opacity: number): CSSProperties => ({ fill: "#ffffff", opacity });
const hiLine = (w: number, opacity: number): CSSProperties => ({
  fill: "none",
  stroke: "#ffffff",
  strokeWidth: w,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  opacity,
});

/** A point on a circle, angle in degrees (0 = right, 90 = down). */
const at = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)] as const;
};
const arc = (cx: number, cy: number, r: number, from: number, to: number) => {
  const [x1, y1] = at(cx, cy, r, from);
  const [x2, y2] = at(cx, cy, r, to);
  return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`;
};
/** Small four-point twinkle centred on (x, y). */
const twinkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`;

// The beaded ring just inside a coin's rim.
const BEADS = Array.from({ length: 18 }, (_, i) => at(20, 18.6, 14.1, i * 20));
const RIM_LIGHT = arc(20, 18.6, 15.1, 195, 285);
const RIM_SHADE = arc(20, 18.6, 15.1, 15, 105);

const COIN_LABEL: Record<CoinKind, string> = { coin1: "1", coin5: "5", coin10: "10" };

export function CoinArt({ kind, className }: { kind: CoinKind; className?: string }) {
  const label = COIN_LABEL[kind];
  const text: CSSProperties = {
    fontSize: label.length > 1 ? 12.5 : 15,
    fontWeight: 800,
    fontFamily: "ui-rounded, system-ui, sans-serif",
    letterSpacing: label.length > 1 ? -0.6 : 0,
  };
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <ellipse cx="20.5" cy="37" rx="12.5" ry="2.2" style={{ ...fill("shade"), opacity: 0.1 }} />
      {/* the coin's edge, seen as a thin darker band below the face */}
      <circle cx="20" cy="20.3" r="16.4" style={fill(`${kind}-dark`)} />
      <circle cx="20" cy="18.6" r="16" style={fill(kind)} />
      {/* raised rim: lit on the upper-left, shaded on the lower-right */}
      <path d={RIM_LIGHT} style={hiLine(1.5, 0.55)} />
      <path d={RIM_SHADE} style={{ ...line(`${kind}-dark`, 1.3), opacity: 0.55 }} />
      {BEADS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" style={{ ...fill(`${kind}-dark`), opacity: 0.55 }} />
      ))}
      {/* recessed field: the rim throws a crescent of shade on its upper-left */}
      <circle cx="20" cy="18.6" r="12.3" style={{ ...fill(`${kind}-dark`), opacity: 0.45 }} />
      <circle cx="20.6" cy="19.2" r="11.7" style={fill(kind)} />
      {/* embossed value: soft shade below-right, light edge above-left */}
      <text x="21.2" y="20" textAnchor="middle" dominantBaseline="central" style={{ ...text, ...fill(`${kind}-dark`) }}>
        {label}
      </text>
      <text x="20.2" y="19" textAnchor="middle" dominantBaseline="central" style={{ ...text, ...hi(0.75) }}>
        {label}
      </text>
      <text x="20.6" y="19.4" textAnchor="middle" dominantBaseline="central" style={{ ...text, ...fill("coin-text") }}>
        {label}
      </text>
      <path d={twinkle(9.6, 8.6, 2.6)} style={hi(0.9)} />
    </svg>
  );
}

export function LeafArt({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true">
      {/* stalk */}
      <path d="M7.5 31.5 L2.5 37" style={line("leaf", 2.2)} />
      {/* upper (lit) half and lower (shaded) half of a long bamboo leaf */}
      <path d="M6 33 C 10 21, 22 9, 37 4 C 26 14, 17 24, 6 33 Z" style={fill("leaf")} />
      <path d="M6 33 C 17 24, 26 14, 37 4 C 33 16, 21 29, 6 33 Z" style={fill("leaf")} />
      <path d="M6 33 C 17 24, 26 14, 37 4 C 33 16, 21 29, 6 33 Z" style={{ ...fill("shade"), opacity: 0.18 }} />
      <path d="M10 26 C 14 19, 21 12, 29 7.5" style={hiLine(1.6, 0.3)} />
      {/* midrib and fine parallel veins */}
      <path d="M7 32 C 17 24, 26 14, 36 5" style={{ ...line("leaf-vein", 1.2), opacity: 0.9 }} />
      <path d="M11 25.5 C 17 19, 23 13, 30 8.5 M12.5 30 C 19 25.5, 26 18.5, 32 11" style={{ ...line("leaf-vein", 0.6), opacity: 0.55 }} />
    </svg>
  );
}

/** A red envelope, worth more than a coin. Upright, with a round seal. */
export function RedbagArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <ellipse cx="20.5" cy="37.6" rx="11.5" ry="2" style={{ ...fill("shade"), opacity: 0.1 }} />
      {/* back panel peeking below, then the front */}
      <rect x="8" y="4" width="24" height="32" rx="4" style={fill("redbag-dark")} />
      <rect x="8" y="4" width="24" height="30.6" rx="4" style={fill("redbag")} />
      {/* shaded right side and lit left edge */}
      <path d="M27 4h1a4 4 0 0 1 4 4v22.6a4 4 0 0 1-4 4h-1z" style={{ ...fill("redbag-dark"), opacity: 0.45 }} />
      <path d="M11 10v20" style={hiLine(1.6, 0.3)} />
      {/* thin gold frame printed on the front */}
      <rect x="11" y="18.5" width="18" height="13" rx="2.2" style={{ ...line("redbag-seal", 0.8), opacity: 0.6 }} />
      {/* flap, with its fold lit along the top */}
      <path d="M8 12.5 Q20 21 32 12.5 L32 8 Q32 4 28 4 L12 4 Q8 4 8 8 Z" style={fill("redbag-dark")} />
      <path d="M11 6.2 h9" style={hiLine(1.2, 0.3)} />
      {/* round seal with a small flower */}
      <circle cx="20" cy="16.4" r="5" style={fill("redbag-dark")} />
      <circle cx="20" cy="16" r="4.8" style={fill("redbag-seal")} />
      <circle cx="20" cy="16" r="3.4" style={{ ...line("redbag-dark", 0.7), opacity: 0.45 }} />
      <g style={{ ...fill("redbag-dark"), opacity: 0.55 }}>
        <circle cx="20" cy="14.5" r="0.95" />
        <circle cx="21.5" cy="16" r="0.95" />
        <circle cx="20" cy="17.5" r="0.95" />
        <circle cx="18.5" cy="16" r="0.95" />
      </g>
      <circle cx="18.6" cy="14.3" r="0.8" style={hi(0.8)} />
      {/* gold lines and corner dots */}
      <path d="M14.5 25 h11 M16 28.4 h8" style={{ ...line("redbag-seal", 1.5), opacity: 0.9 }} />
      <circle cx="13.2" cy="21" r="0.8" style={{ ...fill("redbag-seal"), opacity: 0.8 }} />
      <circle cx="26.8" cy="21" r="0.8" style={{ ...fill("redbag-seal"), opacity: 0.8 }} />
    </svg>
  );
}

/** A soft four-point twinkle; catching it gives a short bonus. */
export function SparkleArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="16" style={{ ...fill("sparkle-glow"), opacity: 0.35 }} />
      <circle cx="20" cy="20" r="11.5" style={{ ...fill("sparkle-glow"), opacity: 0.6 }} />
      <path d="M20 3.5 Q22.6 17.4 36.5 20 Q22.6 22.6 20 36.5 Q17.4 22.6 3.5 20 Q17.4 17.4 20 3.5 Z" style={fill("sparkle")} />
      {/* the lower-right facets a little deeper, the upper-left lit */}
      <path d="M20 20 L36.5 20 Q22.6 22.6 20 36.5 Z" style={{ ...fill("shade"), opacity: 0.12 }} />
      <path d="M20 5.5 Q21.4 17 20 20 Q17 21.4 5.5 20 Q17.4 17.4 20 5.5 Z" style={hi(0.45)} />
      <path d="M31 6.5 Q31.8 10.2 35.5 11 Q31.8 11.8 31 15.5 Q30.2 11.8 26.5 11 Q30.2 10.2 31 6.5 Z" style={fill("sparkle")} />
      <path d={twinkle(9, 30, 2.4)} style={fill("sparkle")} />
      <circle cx="33" cy="28" r="1.1" style={fill("sparkle")} />
      <circle cx="20" cy="20" r="2.6" style={hi(0.9)} />
    </svg>
  );
}

/** A small blossom petal that drifts across the background. */
export function PetalArt({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 20 20" className={className} style={style} aria-hidden="true">
      {/* notched tip like a plum petal; the right half a shade deeper */}
      <path d="M10 18 C4 13, 4 6, 8 2.4 Q9.2 2.9 10 3.8 Q10.8 2.9 12 2.4 C16 6, 16 13, 10 18 Z" style={fill("petal")} />
      <path d="M10 18 C16 13, 16 6, 12 2.4 Q10.8 2.9 10 3.8 Z" style={{ ...fill("petal-dark"), opacity: 0.4 }} />
      <path d="M7 6.5 C6 9, 6.4 12, 8 14" style={hiLine(1, 0.5)} />
      <path d="M10 7 V15" style={{ ...line("petal-dark", 0.8), opacity: 0.55 }} />
    </svg>
  );
}

export function DropArt({ kind, className, style }: { kind: DropKind; className?: string; style?: CSSProperties }) {
  if (kind === "leaf") return <LeafArt className={className} style={style} />;
  if (kind === "redbag") return <RedbagArt className={className} />;
  if (kind === "sparkle") return <SparkleArt className={className} />;
  return <CoinArt kind={kind} className={className} />;
}

/** A raised bamboo node: a darker band with a lit ridge on top. */
function Node({ y }: { y: number }) {
  return (
    <>
      <path d={`M7 ${y} Q30 ${y + 6} 53 ${y} L53 ${y + 5} Q30 ${y + 11} 7 ${y + 5} Z`} style={fill("bamboo-dark")} />
      <path d={`M9 ${y + 0.6} Q30 ${y + 6.2} 51 ${y + 0.6}`} style={{ ...line("bamboo-light", 1.4), opacity: 0.9 }} />
      <path d={`M43 ${y + 3.8} Q48 ${y + 3} 53 ${y + 1.8} L53 ${y + 5} Q48 ${y + 6.4} 43 ${y + 7} Z`} style={{ ...fill("shade"), opacity: 0.1 }} />
    </>
  );
}

/** The bamboo bank, mouth at the very top of the drawing (60 × 130). */
export function TubeArt({ className, wobble = false }: { className?: string; wobble?: boolean }) {
  return (
    <svg viewBox="0 0 60 130" className={className} aria-hidden="true">
      <g className={wobble ? "bb-wobble" : undefined}>
        <ellipse cx="31" cy="127.5" rx="26" ry="2.4" style={{ ...fill("shade"), opacity: 0.1 }} />
        {/* body: base, a broad shaded strip on the right, a lit strip on the left */}
        <path d="M7 9 L7 123 Q7 127.5 11.5 127.5 L48.5 127.5 Q53 127.5 53 123 L53 9 Z" style={fill("bamboo")} />
        <path d="M42 9 L53 9 L53 123 Q53 127.5 48.5 127.5 L42 127.5 Z" style={fill("bamboo-dark")} opacity={0.55} />
        <path d="M47.5 9 L53 9 L53 123 Q53 127.5 48.5 127.5 L47.5 127.5 Z" style={fill("bamboo-dark")} opacity={0.5} />
        <path d="M13.5 16 L13.5 57 M13.5 72 L13.5 121" style={line("bamboo-light", 4)} />
        <path d="M19 20 L19 52 M19 76 L19 92" style={{ ...line("bamboo-light", 1.2), opacity: 0.7 }} />
        {/* faint fibres */}
        <path d="M26 14 V40 M34 24 V54 M38 76 V110 M28 112 V122" style={{ ...line("bamboo-dark", 0.8), opacity: 0.35 }} />
        <Node y={61} />
        {/* small bud scar just above the node, and a sprig of leaves */}
        <ellipse cx="22" cy="57.5" rx="2.2" ry="1.3" style={{ ...fill("bamboo-dark"), opacity: 0.6 }} />
        <path d="M51 64 C 55 60, 58 55, 59.5 50 C 55.5 52, 52.5 56, 51 64 Z" style={fill("leaf")} />
        <path d="M51 64 C 54 58, 57 54, 59.5 50" style={{ ...line("leaf-vein", 0.6), opacity: 0.7 }} />
        {/* paper label, tied on with a string */}
        <path d="M7 84 Q30 88.5 53 84" style={{ ...line("gold-line", 1.2), opacity: 0.8 }} />
        <rect x="21" y="81" width="18" height="31" rx="3" style={{ ...fill("shade"), opacity: 0.1 }} />
        <rect x="20.5" y="80" width="18" height="31" rx="3" style={fill("gold")} />
        <path d="M34.5 80 h1 a3 3 0 0 1 3 3 v25 a3 3 0 0 1 -3 3 h-1 z" style={{ ...fill("shade"), opacity: 0.12 }} />
        <path d="M22.5 84 v22" style={hiLine(1, 0.35)} />
        <circle cx="29.5" cy="84.5" r="1.4" style={fill("gold-line")} />
        <path d="M25 91 h9 M25 96.5 h9 M25 102 h6" style={{ ...line("gold-line", 1.4), opacity: 0.9 }} />
        {/* rim and slot: the cut edge is lit, the inside wall is deeper */}
        <ellipse cx="30" cy="9" rx="23" ry="6.5" style={fill("bamboo-light")} />
        <ellipse cx="30.6" cy="9.6" rx="19.8" ry="4.8" style={{ ...fill("bamboo"), opacity: 0.6 }} />
        <ellipse cx="30" cy="9" rx="19.8" ry="4.8" style={fill("bamboo-light")} />
        <path d={`M12 7 Q20 3.4 30 3.2`} style={hiLine(1.2, 0.6)} />
        <rect x="19" y="6.6" width="22" height="4.6" rx="2.3" style={fill("hole")} />
        <path d="M21.5 11 h17" style={{ ...line("bamboo-light", 1), opacity: 0.8 }} />
      </g>
    </svg>
  );
}

/** Faint bamboo stalks behind the play area; stretches to fill its box. */
export function StalksArt({ className, flip = false }: { className?: string; flip?: boolean }) {
  const stalk = (x: number, w: number, nodes: number[], k: number) => (
    <g key={x}>
      <rect x={x} y="-5" width={w} height="410" style={fill(k % 2 ? "bamboo" : "bamboo-light")} />
      <rect x={x + w * 0.68} y="-5" width={w * 0.32} height="410" style={{ ...fill("bamboo-dark"), opacity: k % 2 ? 0.45 : 0.25 }} />
      <rect x={x + w * 0.16} y="-5" width={w * 0.14} height="410" style={hi(k % 2 ? 0.3 : 0.45)} />
      {nodes.map((y) => (
        <g key={y}>
          <rect x={x - 0.4} y={y - 1.6} width={w + 0.8} height="3.2" rx="1.2" style={fill("bamboo-dark")} />
          <path d={`M${x + 0.6} ${y - 2.2} h${w - 1.2}`} style={{ ...line("bamboo-light", 0.9), opacity: 0.9 }} />
        </g>
      ))}
    </g>
  );
  // A thin twig with two leaves, growing out of a node.
  const sprig = (x: number, y: number, dir: 1 | -1) => (
    <g key={`s${x}-${y}`}>
      <path d={`M${x} ${y} q${dir * 5} -3 ${dir * 9} -9`} style={line("bamboo-dark", 0.9)} />
      <path d={`M${x + dir * 9} ${y - 9} c${dir * 3} -1 ${dir * 8} 0 ${dir * 13} 5 c${dir * -5} 1 ${dir * -10} 0 ${dir * -13} -5 z`} style={fill("leaf")} />
      <path d={`M${x + dir * 6} ${y - 6} c${dir * 1} -4 ${dir * 2} -10 ${dir * 1} -16 c${dir * -2} 5 ${dir * -2} 11 ${dir * -1} 16 z`} style={fill("leaf")} />
      <path d={`M${x + dir * 6} ${y - 6} c${dir * 1} -4 ${dir * 2} -10 ${dir * 1} -16 c${dir * -2} 5 ${dir * -2} 11 ${dir * -1} 16 z`} style={{ ...fill("shade"), opacity: 0.15 }} />
    </g>
  );
  return (
    <svg
      viewBox="0 0 60 400"
      preserveAspectRatio="none"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden="true"
    >
      {stalk(28, 9, [40, 135, 230, 320], 0)}
      {sprig(37, 135, 1)}
      {stalk(6, 12, [70, 170, 265, 355], 1)}
      {sprig(18, 70, 1)}
      {sprig(18, 265, 1)}
      {sprig(6, 170, -1)}
    </svg>
  );
}

/** Grass along the bottom of the play area. */
export function GroundArt({ className }: { className?: string }) {
  const tufts = [14, 46, 83, 121, 152, 186];
  return (
    <svg viewBox="0 0 200 40" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0 10 Q12 4 24 9 T50 8 T78 10 T104 7 T130 10 T158 7 T182 9 T200 8 L200 40 L0 40 Z" style={fill("ground")} />
      {/* lit crest along the top of the grass */}
      <path d="M0 11.5 Q12 5.5 24 10.5 T50 9.5 T78 11.5 T104 8.5 T130 11.5 T158 8.5 T182 10.5 T200 9.5" style={hiLine(1.4, 0.4)} />
      {tufts.map((x) => (
        <path key={x} d={`M${x - 5} 15 Q${x - 5} 11 ${x - 7} 8 Q${x - 3} 10 ${x - 2} 15 Z M${x - 2.5} 15 Q${x - 1} 9 ${x} 5 Q${x + 1.5} 10 ${x + 2.5} 15 Z M${x + 1.5} 15 Q${x + 4} 10 ${x + 7} 9 Q${x + 5} 12 ${x + 5} 15 Z`} style={{ ...fill("ground-dark"), opacity: 0.9 }} />
      ))}
      <path d="M0 24 Q30 19 60 23 T120 22 T200 23 L200 40 L0 40 Z" style={fill("ground-dark")} opacity={0.5} />
      <path d="M0 32 Q40 28 80 31 T160 30 T200 31 L200 40 L0 40 Z" style={fill("ground-dark")} opacity={0.45} />
      {[30, 98, 140, 172].map((x, i) => (
        <circle key={x} cx={x} cy={18 + (i % 2) * 3} r="1.3" style={fill(i % 2 ? "petal" : "paper")} />
      ))}
    </svg>
  );
}
