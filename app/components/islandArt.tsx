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
        <linearGradient id="isle-sun" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.08" />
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

      {/* Sparkles on the water. */}
      {[
        [40, 110],
        [320, 150],
        [18, 420],
        [344, 600],
        [70, 800],
        [180, 30],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 4}l1 3 3 1-3 1-1 3-1-3-3-1 3-1z`}
          fill="#ffffff"
          className="isle-twinkle"
          style={{ animationDelay: `${i * 0.6}s` }}
          pointerEvents="none"
        />
      ))}

      {/* Shallow water, a foam line, sand, then grass lit from the top left. */}
      <path d={ISLAND_PATH} transform="translate(180 425) scale(1.11) translate(-180 -425)" style={v("shallow")} opacity={0.7} />
      <path d={ISLAND_PATH} transform="translate(180 425) scale(1.085) translate(-180 -425)" style={v("shallow")} />
      <path
        d={ISLAND_PATH}
        transform="translate(180 425) scale(1.07) translate(-180 -425)"
        fill="none"
        stroke="#ffffff"
        strokeWidth={2.4}
        strokeDasharray="10 7"
        strokeLinecap="round"
        className="isle-foam"
        pointerEvents="none"
      />
      <path d={ISLAND_PATH} transform="translate(180 425) scale(1.05) translate(-180 -425)" style={v("sand")} stroke={INK} strokeOpacity={0.25} strokeWidth={1} />
      <path d={ISLAND_PATH} transform="translate(182 429) scale(1.005) translate(-180 -425)" fill="rgb(0 0 0 / 0.12)" />
      <path d={ISLAND_PATH} style={v("grass")} stroke={INK} strokeWidth={2} data-land="" />
      <path d={ISLAND_PATH} fill="url(#isle-sun)" pointerEvents="none" />
      {/* Darker patches and tufts give the grass some texture. */}
      <g pointerEvents="none" fill="rgb(0 70 20 / 0.07)">
        <ellipse cx="120" cy="700" rx="40" ry="16" />
        <ellipse cx="260" cy="610" rx="34" ry="14" />
        <ellipse cx="80" cy="470" rx="30" ry="12" />
        <ellipse cx="240" cy="560" rx="22" ry="9" />
        <ellipse cx="290" cy="290" rx="26" ry="11" />
      </g>
      <g pointerEvents="none" fill="none" stroke="rgb(0 70 20 / 0.28)" strokeWidth={1.2} strokeLinecap="round">
        {[
          [70, 690],
          [180, 670],
          [270, 640],
          [130, 560],
          [300, 600],
          [60, 420],
          [250, 330],
          [130, 470],
          [320, 420],
          [210, 720],
          [100, 280],
          [150, 520],
        ].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y}l-2-5M${x} ${y}v-6M${x} ${y}l2-5`} />
        ))}
      </g>
      {/* Sand speckles, shells and a starfish. */}
      <g pointerEvents="none">
        <path d="M150 784l1.6 3.4 3.7.3-2.8 2.4.9 3.6-3.4-1.9-3.4 1.9.9-3.6-2.8-2.4 3.7-.3z" fill="#fb923c" stroke={INK} strokeWidth={0.6} />
        <path d="M44 690a3 3 0 0 1 6 0z" fill="#fecdd3" stroke={INK} strokeWidth={0.6} />
        <path d="M338 470a3 3 0 0 1 6 0z" fill="#fde68a" stroke={INK} strokeWidth={0.6} />
        {[
          [110, 786],
          [190, 788],
          [36, 600],
          [330, 640],
          [340, 330],
          [70, 140],
          [300, 120],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="0.9" fill="#b08850" opacity={0.6} />
        ))}
      </g>

      {/* Hills behind the summit. */}
      <path d="M78 250C96 170 150 118 196 128C244 112 300 166 312 250C270 236 230 246 196 236C160 246 118 236 78 250Z" style={v("hill")} stroke={INK} strokeWidth={1.6} />
      <path d="M120 200C140 160 170 146 196 150C226 142 258 168 268 204C240 196 220 202 196 198C170 204 146 196 120 200Z" style={v("hill-top")} />
      <path d="M250 236c20-30 30-50 40-62c10 20 18 46 22 76c-20-8-40-12-62-14z" fill="rgb(0 0 0 / 0.07)" pointerEvents="none" />
      <path d="M140 170c10-12 24-18 36-18" fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" pointerEvents="none" />

      {/* River with light banks, crossing the island under the bridge. */}
      <path d="M336 362C282 384 236 414 180 406C128 398 80 424 36 448" fill="none" style={{ stroke: "var(--isle-sand)" }} strokeWidth={22} strokeLinecap="round" />
      <path d="M336 362C282 384 236 414 180 406C128 398 80 424 36 448" fill="none" style={{ stroke: "var(--isle-river)" }} strokeWidth={14} strokeLinecap="round" />
      <path d="M336 362C282 384 236 414 180 406C128 398 80 424 36 448" fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="0" transform="translate(0 7)" />
      <path d="M300 380c-8 3-16 6-24 8M120 410c-8 2-14 4-22 8M250 404c-6 2-10 3-16 4" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} className="isle-wave" />
      {/* Lily pads and reeds. */}
      <g pointerEvents="none">
        <path d="M96 418a4 3 0 1 0 6 0l-3 -1z" fill="#4ade80" stroke={INK} strokeWidth={0.6} />
        <circle cx="100" cy="416" r="1.3" fill="#f9a8d4" />
        <path d="M292 380a4 3 0 1 0 6 0l-3 -1z" fill="#4ade80" stroke={INK} strokeWidth={0.6} />
        <path d="M60 445v-9M63 446v-12M66 445v-8M310 362v-9M313 363v-12" stroke="#3f6212" strokeWidth={1.2} strokeLinecap="round" />
        <ellipse cx="63" cy="434" rx="1.2" ry="2.6" fill="#92400e" />
        <ellipse cx="313" cy="351" rx="1.2" ry="2.6" fill="#92400e" />
      </g>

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
        <path d="M226 812q11 4 22 0" fill="none" stroke="#ffffff" strokeWidth={1.4} strokeLinecap="round" className="isle-wave" />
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
      <ellipse cx="0" cy="24" rx="48" ry="7" fill="rgb(0 0 0 / 0.16)" />
      {/* Stone platform with steps. */}
      <rect x="-40" y="16" width="80" height="7" rx="1.5" fill="#e7d3b0" stroke={INK} strokeWidth={1.4} />
      <rect x="-12" y="22" width="24" height="3" fill="#d6c19a" stroke={INK} strokeWidth={1} />
      <rect x="-34" y="-8" width="68" height="25" fill="#fff7ed" {...ink} />
      {/* Red pillars and couplets beside the door. */}
      {[-30, 24].map((x) => (
        <rect key={x} x={x} y="-8" width="6" height="25" fill="#c2410c" stroke={INK} strokeWidth={1.2} />
      ))}
      {[-18, 13].map((x) => (
        <rect key={x} x={x} y="-3" width="5" height="16" rx="0.8" fill="#dc2626" stroke={INK} strokeWidth={0.8} />
      ))}
      {[-15.5, 15.5].map((x) =>
        [0, 5, 10].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="0.9" fill="#fcd34d" />)
      )}
      <path d="M-10 17v-14a10 10 0 0 1 20 0v14z" fill="#fdba74" {...ink} strokeWidth={1.4} />
      <path d="M0 3v14" stroke={INK} strokeWidth={0.9} />
      <path d="M-4.5 6.5l4.5 -4.5 4.5 4.5 -4.5 4.5z" fill="#dc2626" stroke="#fcd34d" strokeWidth={0.8} transform="translate(0 -12) scale(0.7)" />
      {/* Lower eave, then the upper roof with upturned ends. */}
      <path d="M-46 -8c8 0 12-6 16-8h60c4 2 8 8 16 8l-4 4h-84z" style={v("roof")} {...ink} />
      <path d="M-30 -16h60" stroke="#f2b950" strokeWidth={2} />
      <rect x="-22" y="-24" width="44" height="9" fill="#fff7ed" stroke={INK} strokeWidth={1.2} />
      <path d="M-34 -22c8 0 12-6 16-10h36c4 4 8 10 16 10l-3 3h-62z" style={v("roof")} {...ink} />
      <path d="M-4 -32h8l-4 -5z" fill="#f2b950" stroke={INK} strokeWidth={0.8} />
      <rect x="-10" y="-23" width="20" height="8" rx="1.5" fill="#fef3c7" stroke={INK} strokeWidth={0.9} />
      <text x="0" y="-16.8" textAnchor="middle" fontSize="6.6" fontWeight="900" fill="#b91c1c">
        喜氣
      </text>
      {[-42, 42].map((x) => (
        <g key={x} className="isle-lantern" transform={`translate(${x} -4)`}>
          <path d="M0 -4v3" stroke={INK} strokeWidth={1} />
          <ellipse cx="0" cy="4" rx="4.5" ry="5.5" style={v("roof")} stroke={INK} strokeWidth={1.2} />
          <rect x="-2.5" y="-1.5" width="5" height="1.5" fill="#f2b950" />
          <rect x="-2.5" y="8.5" width="5" height="1.5" fill="#f2b950" />
          <path d="M0 10v3" stroke="#f2b950" strokeWidth={1} />
        </g>
      ))}
      {/* Flower pots by the steps. */}
      {[-24, 24].map((x) => (
        <g key={x} transform={`translate(${x} 21)`}>
          <path d="M-3.5 -4h7l-1 5h-5z" fill="#c2410c" stroke={INK} strokeWidth={0.8} />
          <circle cx="-1.6" cy="-5.5" r="1.8" fill="#f472b6" />
          <circle cx="1.6" cy="-5.8" r="1.8" fill="#facc15" />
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
      {/* Brick lines. */}
      <path d="M-34 14h68M-34 6h20M14 6h20M-30 6v8M30 6v8M-22 14v8M26 14v8" stroke="#d6c7a1" strokeWidth={0.8} />
      <path d="M-38 -8l8-10h60l8 10z" fill="#7c5a3a" {...ink} />
      <path d="M-34 -12h68" stroke="#a47148" strokeWidth={1} />
      <rect x="18" y="-30" width="8" height="14" fill="#a8a29e" {...ink} strokeWidth={1.4} />
      <circle cx="24" cy="-36" r="4" fill="#e5e7eb" className="isle-smoke" />
      <circle cx="29" cy="-44" r="3" fill="#e5e7eb" className="isle-smoke" style={{ animationDelay: "0.8s" }} />
      <rect x="-27" y="0" width="13" height="11" fill="#bae6fd" {...ink} strokeWidth={1.3} />
      <path d="M-20.5 0v11M-27 5.5h13" stroke={INK} strokeWidth={1} />
      <rect x="14" y="0" width="13" height="11" fill="#bae6fd" {...ink} strokeWidth={1.3} />
      <path d="M20.5 0v11M14 5.5h13" stroke={INK} strokeWidth={1} />
      <rect x="-7" y="5" width="14" height="17" fill="#fcd34d" {...ink} strokeWidth={1.3} />
      <circle cx="4" cy="14" r="1" fill={INK} />
      {/* Hanging sign and flower boxes. */}
      <rect x="-14" y="-17" width="28" height="8.5" rx="1.5" fill="#fff7ed" stroke={INK} strokeWidth={1} />
      <text x="0" y="-10.6" textAnchor="middle" fontSize="6.2" fontWeight="900" fill="#7c2d12">
        福氣工坊
      </text>
      {[-20.5, 20.5].map((x) => (
        <g key={x} transform={`translate(${x} 12)`}>
          <rect x="-7" y="0" width="14" height="3.5" fill="#a16207" stroke={INK} strokeWidth={0.8} />
          <circle cx="-4" cy="-0.5" r="1.6" fill="#f472b6" />
          <circle cx="0" cy="-1" r="1.6" fill="#fb923c" />
          <circle cx="4" cy="-0.5" r="1.6" fill="#f472b6" />
        </g>
      ))}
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
      <path d="M33 9h8M33 13h8M33 17h8" stroke="#8b5a2b" strokeWidth={0.7} />
      {/* Recycling arrows on the wall and a little vegetable bed. */}
      <g transform="translate(-2 -3) scale(0.55)" fill="none" stroke="#15803d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="M-6 4l-3-5 3-5M-9 -1h7M6 4h-6M3 1l3 3-3 3M0 -8l4 6M3 -8l1 4-4 0" />
      </g>
      <g transform="translate(-50 14)">
        <rect x="-8" y="0" width="16" height="6" rx="1.5" fill="#92400e" stroke={INK} strokeWidth={0.8} />
        {[-5, 0, 5].map((x) => (
          <path key={x} d={`M${x} 0c-2-3-1-5 0-6c1 1 2 3 0 6z`} fill="#22c55e" stroke={INK} strokeWidth={0.5} />
        ))}
      </g>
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

/** Small moving life: gulls over the sea, butterflies, and a jumping fish. */
export const Critters = memo(function Critters() {
  return (
    <g pointerEvents="none">
      {[
        [290, 96, 0],
        [30, 380, -6],
        [330, 700, -12],
      ].map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path
            d="M-7 0q3.5-4 7 0q3.5-4 7 0"
            fill="none"
            stroke={INK}
            strokeWidth={1.4}
            strokeLinecap="round"
            className="isle-gull"
            style={{ animationDelay: `${d}s` }}
          />
        </g>
      ))}
      {[
        [170, 650, "#f9a8d4", 0],
        [270, 300, "#fde047", -2],
        [60, 560, "#93c5fd", -4],
      ].map(([x, y, c, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="isle-fly" style={{ animationDelay: `${d}s` }}>
            <g className="isle-flap" style={{ animationDelay: `${d}s` }}>
              <path d="M0 0c-4-5-7-3-6 0c-1 3 3 4 6 0zM0 0c4-5 7-3 6 0c1 3-3 4-6 0z" fill={c as string} stroke={INK} strokeWidth={0.6} />
            </g>
          </g>
        </g>
      ))}
      <g transform="translate(120 808)">
        <g className="isle-fish">
          <path d="M-5 0c3-4 8-4 10 0c-2 4-7 4-10 0zM-5 0l-4-3v6z" fill="#fb923c" stroke={INK} strokeWidth={0.7} />
          <circle cx="2.5" cy="-0.6" r="0.7" fill={INK} />
        </g>
      </g>
    </g>
  );
});

/** A red lantern on a little wooden post, lining the path. */
export function LanternPost({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx="0" cy="1" rx="5" ry="1.6" fill="rgb(0 0 0 / 0.15)" />
      <path d="M0 0v-22h7" fill="none" stroke="#7c5a3a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(7 -22)" className="isle-lantern">
        <path d="M0 0v2" stroke={INK} strokeWidth={0.8} />
        <ellipse cx="0" cy="6" rx="3.6" ry="4.4" style={v("roof")} stroke={INK} strokeWidth={0.9} />
        <rect x="-2" y="1.4" width="4" height="1.1" fill="#f2b950" />
        <rect x="-2" y="9.6" width="4" height="1.1" fill="#f2b950" />
        <path d="M0 10.7v2.6" stroke="#f2b950" strokeWidth={0.9} />
      </g>
    </g>
  );
}

/** Welcome arch at the top of the dock, hung with a banner. */
export function WelcomeArch() {
  return (
    <g transform="translate(237 794)" pointerEvents="none">
      <rect x="-24" y="-36" width="4" height="38" fill="#b91c1c" stroke={INK} strokeWidth={1.2} />
      <rect x="20" y="-36" width="4" height="38" fill="#b91c1c" stroke={INK} strokeWidth={1.2} />
      <path d="M-30 -38q30 -8 60 0v5q-30 -8 -60 0z" style={v("roof")} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <rect x="-19" y="-32" width="38" height="11" rx="2" fill="#fff7ed" stroke={INK} strokeWidth={1} />
      <text x="0" y="-23.6" textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#b91c1c">
        歡迎光臨
      </text>
      {[-22, 22].map((x) => (
        <g key={x} transform={`translate(${x} -20)`} className="isle-lantern">
          <ellipse cx="0" cy="4" rx="3.4" ry="4" style={v("roof")} stroke={INK} strokeWidth={0.9} />
          <rect x="-1.8" y="-0.4" width="3.6" height="1" fill="#f2b950" />
        </g>
      ))}
    </g>
  );
}

/** The gate to the summit path: roped off until every stamp is in. */
export function SummitGate({ open }: { open: boolean }) {
  return (
    <g pointerEvents="none">
      <rect x="-20" y="-30" width="5" height="32" fill="#8b5a2b" stroke={INK} strokeWidth={1.2} />
      <rect x="15" y="-30" width="5" height="32" fill="#8b5a2b" stroke={INK} strokeWidth={1.2} />
      <path d="M-26 -32h52l-4 -6h-44z" fill="#7c5a3a" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <rect x="-13" y="-29" width="26" height="9" rx="1.5" fill="#fef3c7" stroke={INK} strokeWidth={0.9} />
      <text x="0" y="-22" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#7c2d12">
        往山頂
      </text>
      {open ? (
        <>
          <path d="M-15 -18l-6 4v8l6-3zM15 -18l6 4v8l-6-3z" fill="#facc15" stroke={INK} strokeWidth={0.8} />
          <path d="M-15 -14q15 6 30 0" fill="none" style={{ stroke: "var(--isle-roof)" }} strokeWidth={1.8} />
        </>
      ) : (
        <>
          <path d="M-15 -10q15 8 30 0" fill="none" style={{ stroke: "var(--isle-roof)" }} strokeWidth={2.4} strokeLinecap="round" />
          <g transform="translate(0 -5)">
            <rect x="-5" y="0" width="10" height="8" rx="1.5" fill="#fbbf24" stroke={INK} strokeWidth={1} />
            <path d="M-3 0v-2.5a3 3 0 0 1 6 0v2.5" fill="none" stroke={INK} strokeWidth={1.2} />
            <circle cx="0" cy="4" r="1.2" fill={INK} />
          </g>
        </>
      )}
    </g>
  );
}

/** A pulsing ring and small flag where the character is heading. */
export function Target({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse rx="9" ry="4" fill="none" stroke="#ffffff" strokeWidth={2} className="isle-target" />
      <ellipse rx="5" ry="2.2" fill="#f59e0b" opacity={0.8} />
      <g className="isle-flag">
        <path d="M0 0v-16" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        <path d="M0 -16l9 3.5-9 3.5z" fill="#ef4444" stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
      </g>
    </g>
  );
}

/** Fireworks over the summit once the island is cleared. */
export function Fireworks() {
  return (
    <g pointerEvents="none">
      {[
        [-50, -90, "#f43f5e", 0],
        [46, -100, "#facc15", -1.1],
        [0, -120, "#38bdf8", -2.2],
      ].map(([x, y, c, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="isle-burst" style={{ animationDelay: `${d}s` }}>
            {Array.from({ length: 8 }, (_, k) => {
              const a = (k * Math.PI) / 4;
              return (
                <path
                  key={k}
                  d={`M${Math.cos(a) * 4} ${Math.sin(a) * 4}L${Math.cos(a) * 11} ${Math.sin(a) * 11}`}
                  stroke={c as string}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        </g>
      ))}
    </g>
  );
}
