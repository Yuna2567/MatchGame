import { memo } from "react";

// Artwork for 慈濟島, drawn in a 360×820 map. Colors come from CSS variables
// so the color-blind modes restyle the whole island.
export const MAP_W = 360;
export const MAP_H = 820;

const INK = "#2f3b4c";
const ink = { stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const v = (name: string) => ({ fill: `var(--isle-${name})` });

export const ISLAND_PATH =
  "M70 150C60 90 150 60 200 78C270 60 332 110 322 190C350 262 342 330 330 400C352 470 342 560 322 620C332 690 292 760 222 772C152 790 82 770 58 712C30 652 42 582 38 522C22 452 42 382 34 322C24 252 42 200 70 150Z";

function Cloud({ x, y, s = 1, delay }: { x: number; y: number; s?: number; delay: number }) {
  return (
    <g className="isle-cloud" style={{ animationDelay: `${delay}s` }}>
      <g transform={`translate(${x} ${y}) scale(${s})`} opacity={0.9}>
        <ellipse cx="0" cy="0" rx="22" ry="9" fill="#ffffff" />
        <ellipse cx="-10" cy="-6" rx="11" ry="9" fill="#ffffff" />
        <ellipse cx="8" cy="-8" rx="13" ry="11" fill="#ffffff" />
      </g>
    </g>
  );
}

export function Tree({ x, y, s = 1, kind = "round" }: { x: number; y: number; s?: number; kind?: "round" | "pine" | "palm" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="isle-tree" data-kind="tree">
        <ellipse cx="0" cy="1" rx="10" ry="3" fill="rgb(0 0 0 / 0.15)" />
        {kind === "palm" ? (
          <>
            <path d="M0 0c-1-10 2-20 5-28" fill="none" stroke="#8b5a2b" strokeWidth={3.5} strokeLinecap="round" />
            {[-60, -20, 20, 60, 100].map((a) => (
              <path
                key={a}
                d="M5 -28c6 -3 14 -2 18 3c-6 -1 -12 0 -18 -3z"
                transform={`rotate(${a} 5 -28)`}
                style={v("tree")}
                stroke={INK}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            ))}
            <circle cx="5" cy="-27" r="2.2" fill="#8b5a2b" />
          </>
        ) : kind === "pine" ? (
          <>
            <rect x="-2" y="-6" width="4" height="7" fill="#8b5a2b" />
            <path d="M0 -34l12 16h-6l9 12h-30l9-12h-6z" style={v("forest")} {...ink} strokeWidth={1.4} />
          </>
        ) : (
          <>
            <rect x="-2.2" y="-8" width="4.4" height="9" rx="1" fill="#8b5a2b" />
            <circle cx="0" cy="-17" r="11" style={v("tree")} {...ink} strokeWidth={1.4} />
            <circle cx="-4" cy="-20" r="3.5" fill="#ffffff" opacity={0.25} />
          </>
        )}
      </g>
    </g>
  );
}

function Flower({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 2.2} cy={Math.sin((a * Math.PI) / 180) * 2.2} r="1.8" fill={c} />
      ))}
      <circle r="1.2" fill="#facc15" />
    </g>
  );
}

/** Everything that never changes: sea, land, river, hills and scenery. */
export const Terrain = memo(function Terrain() {
  return (
    <>
      <defs>
        <linearGradient id="isle-sea-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--isle-sea-top)" />
          <stop offset="1" stopColor="var(--isle-sea)" />
        </linearGradient>
        <radialGradient id="isle-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6c2" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6c2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={MAP_W} height={MAP_H} fill="url(#isle-sea-grad)" data-kind="sea" />
      {[
        [24, 60],
        [300, 40],
        [14, 300],
        [330, 470],
        [20, 640],
        [300, 790],
        [120, 805],
        [330, 250],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y}q6 -5 12 0t12 0`}
          fill="none"
          style={{ stroke: "var(--isle-wave)" }}
          strokeWidth={2.2}
          strokeLinecap="round"
          className="isle-wave"
          pointerEvents="none"
        />
      ))}

      {/* Shallow water, sand, then grass. */}
      <path d={ISLAND_PATH} transform="translate(180 425) scale(1.09) translate(-180 -425)" style={v("shallow")} />
      <path d={ISLAND_PATH} transform="translate(180 425) scale(1.05) translate(-180 -425)" style={v("sand")} />
      <path d={ISLAND_PATH} style={v("grass")} stroke={INK} strokeWidth={2} data-land="" />

      {/* Hills behind the summit. */}
      <path d="M78 250C96 170 150 118 196 128C244 112 300 166 312 250C270 236 230 246 196 236C160 246 118 236 78 250Z" style={v("hill")} stroke={INK} strokeWidth={1.6} />
      <path d="M120 200C140 160 170 146 196 150C226 142 258 168 268 204C240 196 220 202 196 198C170 204 146 196 120 200Z" style={v("hill-top")} />

      {/* River with light banks, crossing the island under the bridge. */}
      <path d="M336 362C282 384 236 414 180 406C128 398 80 424 36 448" fill="none" style={{ stroke: "var(--isle-sand)" }} strokeWidth={22} strokeLinecap="round" />
      <path d="M336 362C282 384 236 414 180 406C128 398 80 424 36 448" fill="none" style={{ stroke: "var(--isle-river)" }} strokeWidth={14} strokeLinecap="round" />
      <path d="M300 380c-8 3-16 6-24 8M120 410c-8 2-14 4-22 8" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} className="isle-wave" />

      {/* Meadow flowers near the plaza and rocks on the beach. */}
      {[
        [60, 560, "#f472b6"],
        [72, 572, "#facc15"],
        [150, 650, "#f472b6"],
        [170, 640, "#ffffff"],
        [58, 650, "#ffffff"],
        [200, 610, "#f472b6"],
        [240, 210, "#ffffff"],
        [130, 230, "#f472b6"],
      ].map(([x, y, c], i) => (
        <Flower key={i} x={x as number} y={y as number} c={c as string} />
      ))}
      <ellipse cx="300" cy="718" rx="9" ry="5" fill="#a8a29e" stroke={INK} strokeWidth={1.4} />
      <ellipse cx="312" cy="724" rx="5" ry="3" fill="#a8a29e" stroke={INK} strokeWidth={1.2} />
      <ellipse cx="62" cy="742" rx="7" ry="4" fill="#a8a29e" stroke={INK} strokeWidth={1.2} />

      {/* Dock. */}
      <g>
        <rect x="226" y="762" width="22" height="50" fill="#c08a52" stroke={INK} strokeWidth={1.6} />
        {[772, 782, 792, 802].map((y) => (
          <path key={y} d={`M226 ${y}h22`} stroke={INK} strokeWidth={1} />
        ))}
        <rect x="223" y="806" width="4" height="10" fill="#8b5a2b" />
        <rect x="247" y="806" width="4" height="10" fill="#8b5a2b" />
      </g>
    </>
  );
});

/** Trees, drawn after the path so they can stand beside it. */
export const Scenery = memo(function Scenery() {
  return (
    <>
      {/* Forest around the workshop. */}
      <Tree x={300} y={430} kind="pine" />
      <Tree x={316} y={455} kind="pine" s={0.85} />
      <Tree x={300} y={520} kind="pine" s={0.9} />
      <Tree x={210} y={505} kind="pine" s={0.8} />
      <Tree x={318} y={560} kind="pine" />
      {/* Meadow and hills. */}
      <Tree x={50} y={600} />
      <Tree x={62} y={520} s={0.8} />
      <Tree x={230} y={330} />
      <Tree x={270} y={300} s={0.85} />
      <Tree x={60} y={300} s={0.9} />
      <Tree x={110} y={250} kind="pine" s={0.8} />
      <Tree x={268} y={246} kind="pine" s={0.85} />
      {/* Beach palms. */}
      <Tree x={90} y={748} kind="palm" />
      <Tree x={300} y={690} kind="palm" s={0.9} />
    </>
  );
});

export const Clouds = memo(function Clouds() {
  return (
    <g pointerEvents="none">
      <Cloud x={40} y={40} delay={0} />
      <Cloud x={220} y={110} s={0.8} delay={-14} />
      <Cloud x={120} y={480} s={0.7} delay={-26} />
    </g>
  );
});

export function Boat({ rocking }: { rocking: boolean }) {
  return (
    <g transform="translate(296 788)">
      <g className={rocking ? "isle-boat-rock" : "isle-boat"} data-kind="boat">
        <path d="M-22 0h44l-8 12h-28z" fill="#b45309" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M-22 0h44" stroke="#fde68a" strokeWidth={2} />
        <path d="M0 0v-30" stroke={INK} strokeWidth={1.8} />
        <path d="M2 -28l16 24h-16z" fill="#ffffff" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <path d="M-2 -26l-12 20h12z" fill="#fca5a5" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      </g>
    </g>
  );
}

export function Plaza() {
  return (
    <g>
      <ellipse cx="0" cy="22" rx="40" ry="6" fill="rgb(0 0 0 / 0.15)" />
      <rect x="-34" y="18" width="68" height="5" rx="1" fill="#e7d3b0" stroke={INK} strokeWidth={1.4} />
      <rect x="-30" y="-6" width="60" height="25" fill="#fff7ed" {...ink} />
      <rect x="-24" y="-1" width="5" height="18" fill="#dc2626" />
      <rect x="19" y="-1" width="5" height="18" fill="#dc2626" />
      <path d="M-9 19v-14a9 9 0 0 1 18 0v14z" fill="#fdba74" {...ink} strokeWidth={1.4} />
      <path d="M-44 -6c10 2 20-16 44-26c24 10 34 28 44 26l-6 4h-76z" style={v("roof")} {...ink} />
      <path d="M-22 -14h44" stroke="#f2b950" strokeWidth={2} />
      <rect x="-9" y="-28" width="18" height="9" rx="2" fill="#fff7ed" stroke={INK} strokeWidth={1.2} />
      <text x="0" y="-21" textAnchor="middle" fontSize="7" fontWeight="800" fill="#b91c1c">
        喜氣
      </text>
      {[-36, 36].map((x) => (
        <g key={x} className="isle-lantern" transform={`translate(${x} -2)`}>
          <path d="M0 -4v3" stroke={INK} strokeWidth={1} />
          <ellipse cx="0" cy="4" rx="4.5" ry="5.5" style={v("roof")} stroke={INK} strokeWidth={1.2} />
          <rect x="-2.5" y="-1.5" width="5" height="1.5" fill="#f2b950" />
          <rect x="-2.5" y="8.5" width="5" height="1.5" fill="#f2b950" />
        </g>
      ))}
    </g>
  );
}

export function Workshop() {
  const block = (x: number, y: number, kind: number) => (
    <rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" rx="2" style={{ fill: `var(--piece-${kind})` }} stroke={INK} strokeWidth={1.1} />
  );
  return (
    <g>
      <ellipse cx="0" cy="22" rx="40" ry="6" fill="rgb(0 0 0 / 0.15)" />
      <rect x="-34" y="-8" width="68" height="30" fill="#fefce8" {...ink} />
      <path d="M-38 -8l8-10h60l8 10z" fill="#7c5a3a" {...ink} />
      <rect x="18" y="-30" width="8" height="14" fill="#a8a29e" {...ink} strokeWidth={1.4} />
      <circle cx="24" cy="-36" r="4" fill="#e5e7eb" className="isle-smoke" />
      <circle cx="29" cy="-44" r="3" fill="#e5e7eb" className="isle-smoke" style={{ animationDelay: "0.8s" }} />
      <rect x="-27" y="0" width="13" height="11" fill="#bae6fd" {...ink} strokeWidth={1.3} />
      <path d="M-20.5 0v11M-27 5.5h13" stroke={INK} strokeWidth={1} />
      <rect x="14" y="0" width="13" height="11" fill="#bae6fd" {...ink} strokeWidth={1.3} />
      <path d="M20.5 0v11M14 5.5h13" stroke={INK} strokeWidth={1} />
      <rect x="-7" y="5" width="14" height="17" fill="#fcd34d" {...ink} strokeWidth={1.3} />
      {[block(-30, -27, 3), block(-21, -27, 3), block(-12, -27, 3), block(-21, -36, 3), block(-3, -27, 1), block(-3, -36, 1), block(-3, -45, 2), block(6, -27, 2)]}
    </g>
  );
}

export function Station() {
  const bins = ["paper", "plastic", "metal", "glass"] as const;
  return (
    <g>
      <ellipse cx="0" cy="22" rx="42" ry="6" fill="rgb(0 0 0 / 0.15)" />
      <rect x="-36" y="-8" width="72" height="30" fill="#ecfdf5" {...ink} />
      <path d="M-42 -8l10-14h64l10 14z" style={v("station-roof")} {...ink} />
      {/* Solar panels on the roof. */}
      <path d="M-24 -18l4-4h14l-4 4zM6 -18l4-4h14l-4 4z" fill="#1e3a8a" stroke={INK} strokeWidth={0.9} />
      <rect x="-22" y="-38" width="44" height="15" rx="3" fill="#ffffff" {...ink} strokeWidth={1.4} />
      <text x="0" y="-27" textAnchor="middle" fontSize="10" fontWeight="800" fill="#14532d">
        環保站
      </text>
      {bins.map((id, i) => (
        <g key={id} transform={`translate(${-30 + i * 15} 4)`}>
          <rect x="0" y="0" width="12" height="17" rx="1.5" style={{ fill: `var(--bin-${id})` }} stroke={INK} strokeWidth={1.2} />
          <rect x="-1" y="-2" width="14" height="3" rx="1" style={{ fill: `var(--bin-${id})` }} stroke={INK} strokeWidth={1} />
        </g>
      ))}
      <rect x="32" y="6" width="10" height="14" rx="1" fill="#c08a52" stroke={INK} strokeWidth={1} />
    </g>
  );
}

/** The summit: a big tree hung with wishes, glowing once it can be reached. */
export function WishTree({ open, done }: { open: boolean; done: boolean }) {
  return (
    <g>
      {open && <circle cx="0" cy="-28" r="62" fill="url(#isle-glow)" className="isle-glow" />}
      <ellipse cx="0" cy="26" rx="34" ry="6" fill="rgb(0 0 0 / 0.15)" />
      <path d="M-7 26c2-14 2-26-2-40h18c-4 14-4 26-2 40z" fill="#8b5a2b" {...ink} />
      <circle cx="-22" cy="-22" r="20" style={v("tree")} {...ink} />
      <circle cx="22" cy="-22" r="20" style={v("tree")} {...ink} />
      <circle cx="0" cy="-40" r="24" style={v("tree")} {...ink} />
      <circle cx="0" cy="-16" r="18" style={v("tree")} />
      {[
        [-26, -12],
        [-10, -30],
        [12, -44],
        [26, -14],
        [8, -10],
        [-18, -42],
      ].map(([x, y], i) => (
        <g key={i} className="isle-wish" style={{ animationDelay: `${i * 0.3}s` }} transform={`translate(${x} ${y})`}>
          <path d="M0 -4v4" stroke={INK} strokeWidth={0.8} />
          <rect x="-2.5" y="0" width="5" height="8" rx="1" fill={i % 2 ? "#fde68a" : "#fca5a5"} stroke={INK} strokeWidth={0.8} />
        </g>
      ))}
      {done && (
        <g transform="translate(0 -70)">
          <path d="M0 -8l2.4 5 5.6.8-4 3.9.9 5.5L0 4.6l-4.9 2.6.9-5.5-4-3.9 5.6-.8z" fill="#facc15" stroke="#a16207" strokeWidth={1} />
        </g>
      )}
    </g>
  );
}

/** A lucky bag waiting to be found. */
export function Bag() {
  return (
    <g className="isle-bag">
      <ellipse cx="0" cy="9" rx="8" ry="2.5" fill="rgb(0 0 0 / 0.15)" />
      <path d="M-8 8c-2-8 2-12 5-14h6c3 2 7 6 5 14z" fill="#dc2626" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M-4 -6l-2-4h12l-2 4" fill="#dc2626" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M-4 -6h8" stroke="#f2b950" strokeWidth={2} />
      <text x="0" y="5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#f2b950">
        福
      </text>
      {/* A larger invisible target, so the small bag is easy to tap. */}
      <circle r="16" fill="transparent" />
    </g>
  );
}
