"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import ColorModeModal from "./ColorModeModal";
import type { ColorMode } from "./icons";
import { EyeIcon } from "./uiIcons";
import { COLOR_MODE_KEY, readColorMode, writePref } from "../lib/prefs";

// The map is drawn in a 360×540 box; places are positioned in the same units.
const W = 360;
const H = 540;

interface Place {
  x: number;
  y: number;
  place: string;
  game: string;
  href?: string;
}

const PLACES: Place[] = [
  { x: 108, y: 150, place: "喜氣廣場", game: "喜氣對對碰", href: "/match" },
  { x: 258, y: 205, place: "福氣工坊", game: "福氣方塊", href: "/blocks" },
  { x: 110, y: 330, place: "環保站", game: "環保小達人", href: "/recycle" },
  { x: 252, y: 380, place: "建造中", game: "敬請期待" },
];

const line = { stroke: "#334155", strokeWidth: 2, strokeLinejoin: "round" as const };

function Plaza() {
  return (
    <g>
      <rect x="-30" y="-8" width="60" height="28" fill="#fff7ed" {...line} />
      <rect x="-8" y="4" width="16" height="16" fill="#fdba74" {...line} />
      <path d="M-40 -8L0 -34L40 -8Z" style={{ fill: "var(--isle-roof)" }} {...line} />
      <path d="M-30 -8v8M30 -8v8" {...line} />
      <circle cx="-30" cy="4" r="5" style={{ fill: "var(--isle-roof)" }} {...line} strokeWidth={1.5} />
      <circle cx="30" cy="4" r="5" style={{ fill: "var(--isle-roof)" }} {...line} strokeWidth={1.5} />
    </g>
  );
}

function Workshop() {
  const block = (x: number, y: number, kind: number) => (
    <rect key={`${x}-${y}`} x={x} y={y} width="10" height="10" rx="2" style={{ fill: `var(--piece-${kind})` }} stroke="#334155" strokeWidth={1.2} />
  );
  return (
    <g>
      <rect x="-32" y="-6" width="64" height="26" fill="#f8fafc" {...line} />
      <rect x="-24" y="2" width="12" height="10" fill="#bae6fd" {...line} strokeWidth={1.5} />
      <rect x="12" y="2" width="12" height="10" fill="#bae6fd" {...line} strokeWidth={1.5} />
      <rect x="-6" y="6" width="12" height="14" fill="#fcd34d" {...line} strokeWidth={1.5} />
      {[block(-26, -16, 3), block(-16, -16, 3), block(-6, -16, 3), block(-16, -26, 3), block(6, -16, 1), block(16, -16, 1), block(16, -26, 2), block(26 - 10, -36, 2)]}
    </g>
  );
}

function Station() {
  return (
    <g>
      <rect x="-34" y="-8" width="68" height="28" fill="#ecfdf5" {...line} />
      <path d="M-40 -8L-30 -24H30L40 -8Z" style={{ fill: "var(--isle-grass-dark)" }} {...line} />
      <rect x="-20" y="-34" width="40" height="14" rx="3" fill="#ffffff" {...line} strokeWidth={1.5} />
      <text x="0" y="-23.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1e293b">
        環保站
      </text>
      {(["paper", "plastic", "metal", "glass"] as const).map((id, i) => (
        <rect key={id} x={-28 + i * 15} y="6" width="11" height="14" rx="1.5" style={{ fill: `var(--bin-${id})` }} stroke="#1e293b" strokeWidth={1.2} />
      ))}
    </g>
  );
}

function Construction() {
  return (
    <g>
      <rect x="-30" y="-20" width="60" height="40" rx="6" fill="none" stroke="#64748b" strokeWidth={2} strokeDasharray="5 4" />
      <text x="0" y="9" textAnchor="middle" fontSize="26" fontWeight="800" fill="#64748b">
        ?
      </text>
    </g>
  );
}

const ART = [Plaza, Workshop, Station, Construction];

function Tree({ x, y, r = 9 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-1.5" y={r - 2} width="3" height="7" fill="#92400e" />
      <circle r={r} style={{ fill: "var(--isle-tree)" }} stroke="#334155" strokeWidth={1.5} />
    </g>
  );
}

const ISLAND =
  "M64 118C46 62 142 40 200 58C282 46 342 108 322 198C350 282 332 382 282 432C232 492 132 484 82 432C30 382 20 300 42 240C22 190 50 152 64 118Z";

const noSubscribe = () => () => {};

export default function Island() {
  // The saved mode lives in this browser only, so the server renders "normal".
  const saved = useSyncExternalStore<ColorMode>(noSubscribe, () => readColorMode() ?? "normal", () => "normal");
  const [picked, setPicked] = useState<ColorMode | null>(null);
  const colorMode = picked ?? saved;
  const [showColorMode, setShowColorMode] = useState(false);

  return (
    <div data-color-mode={colorMode} className="min-h-dvh w-full bg-slate-100">
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center p-3">
        <header className="mb-3 text-center">
          <h1 className="text-3xl font-extrabold tracking-wide text-slate-800">慈濟島</h1>
          <p className="mt-1 text-base text-slate-600">點一個地方，開始玩</p>
        </header>

        <div className="relative w-full overflow-hidden rounded-3xl shadow-xl ring-1 ring-slate-200" style={{ aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <rect width={W} height={H} style={{ fill: "var(--isle-sea)" }} />
            {[
              [30, 40],
              [300, 30],
              [20, 500],
              [310, 495],
              [170, 515],
            ].map(([x, y]) => (
              <path key={`${x}-${y}`} d={`M${x} ${y}q8 -6 16 0t16 0`} fill="none" style={{ stroke: "var(--isle-wave)" }} strokeWidth={2.5} strokeLinecap="round" className="isle-wave" />
            ))}
            <path d={ISLAND} transform="translate(180 262) scale(1.07) translate(-180 -262)" style={{ fill: "var(--isle-sand)" }} />
            <path d={ISLAND} style={{ fill: "var(--isle-grass)" }} stroke="#334155" strokeWidth={2} />
            <path
              d="M108 175C150 200 200 200 258 230M108 175C100 240 100 280 110 355M110 355C160 370 200 390 252 405M258 230C262 300 258 340 252 405"
              fill="none"
              style={{ stroke: "var(--isle-path)" }}
              strokeWidth={9}
              strokeLinecap="round"
            />
            <Tree x={70} y={250} />
            <Tree x={86} y={268} r={7} />
            <Tree x={300} y={300} />
            <Tree x={196} y={110} r={8} />
            <Tree x={214} y={124} r={6} />
            <Tree x={180} y={440} r={8} />
            <Tree x={300} y={150} r={7} />
            {/* A small boat, so it reads as an island at a glance. */}
            <g transform="translate(40 470)">
              <path d="M-16 0h32l-6 9h-20z" fill="#b45309" stroke="#334155" strokeWidth={1.5} strokeLinejoin="round" />
              <path d="M0 0v-22l12 18z" fill="#ffffff" stroke="#334155" strokeWidth={1.5} strokeLinejoin="round" />
            </g>
            {PLACES.map((p, i) => {
              const Art = ART[i];
              return (
                <g key={p.place} transform={`translate(${p.x} ${p.y})`} opacity={p.href ? 1 : 0.85}>
                  <Art />
                </g>
              );
            })}
          </svg>

          {PLACES.map((p) => {
            const label = (
              <span className={`rounded-xl px-2.5 py-1 text-center shadow-md ${p.href ? "bg-white" : "bg-white/80"}`}>
                <span className="block text-[11px] leading-tight font-bold text-slate-500">{p.place}</span>
                <span className={`block text-sm leading-tight font-extrabold ${p.href ? "text-slate-800" : "text-slate-500"}`}>{p.game}</span>
              </span>
            );
            const style = {
              left: `${(p.x / W) * 100}%`,
              top: `${((p.y - 40) / H) * 100}%`,
              width: "34%",
              height: `${(122 / H) * 100}%`,
            };
            const cls = "absolute flex -translate-x-1/2 flex-col items-center justify-end";
            return p.href ? (
              <Link key={p.place} href={p.href} aria-label={`${p.place}：${p.game}`} className={`${cls} rounded-2xl transition active:scale-95`} style={style}>
                {label}
              </Link>
            ) : (
              <div key={p.place} className={cls} style={style}>
                {label}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => setShowColorMode(true)}
          className="mx-auto mt-3 flex items-center gap-2 rounded-xl px-4 py-2 text-slate-600 transition hover:bg-slate-200 active:scale-95"
        >
          <EyeIcon className="h-5 w-5" />
          <span className="text-sm font-bold">色弱色盲模式</span>
        </button>
      </main>
      {showColorMode && (
        <ColorModeModal
          mode={colorMode}
          onChange={(mode) => {
            setPicked(mode);
            writePref(COLOR_MODE_KEY, mode);
          }}
          onClose={() => setShowColorMode(false)}
        />
      )}
    </div>
  );
}
