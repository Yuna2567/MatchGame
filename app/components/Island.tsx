"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ACCESSORIES,
  Avatar,
  HAIRS,
  HAIR_COLORS,
  OUTFITS,
  SKINS,
  parseLook,
  type Look,
} from "./Avatar";
import ColorModeModal from "./ColorModeModal";
import type { ColorMode } from "./icons";
import { EyeIcon } from "./uiIcons";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";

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

const LOOK_KEY = "island:look";
/** Where the character stood, so coming back from a game lands at its door. */
const POS_KEY = "island:pos";
const START = { x: 180, y: 268 };
/** Map units per second. */
const SPEED = 120;
/** How close to a door counts as "at" it. */
const NEAR = 34;

type Point = { x: number; y: number };

const door = (p: Place): Point => ({ x: p.x, y: p.y + 32 });

function readSession(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {}
}

function parsePoint(text: string): Point {
  try {
    const v = JSON.parse(text);
    if (Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= W && v.y >= 0 && v.y <= H) return { x: v.x, y: v.y };
  } catch {}
  return START;
}

/** Index of the building tapped at map point (x, y), if any. */
function placeAt(x: number, y: number): number | null {
  const i = PLACES.findIndex((p) => Math.abs(x - p.x) < 42 && y > p.y - 42 && y < p.y + 26);
  return i < 0 ? null : i;
}

function OptionButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-sm font-bold transition active:scale-95 ${
        selected ? "border-sky-700 bg-sky-50 text-slate-800" : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      {children}
    </button>
  );
}

const Swatch = ({ color }: { color: string }) => (
  <span className="inline-block h-4 w-4 shrink-0 rounded-full ring-1 ring-slate-400" style={{ background: color }} />
);

function Closet({ look, onDone, onClose }: { look: Look; onDone: (look: Look) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(look);
  const set = (patch: Partial<Look>) => setDraft((d) => ({ ...d, ...patch }));
  const section = (title: string, children: ReactNode, cols = 3) => (
    <div className="mt-4">
      <p className="mb-2 text-sm font-extrabold text-slate-800">{title}</p>
      <div className={`grid gap-2 ${cols === 4 ? "grid-cols-4" : cols === 2 ? "grid-cols-2 min-[380px]:grid-cols-3" : "grid-cols-3"}`}>{children}</div>
    </div>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="closet-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-t-3xl bg-white p-4 shadow-xl sm:rounded-3xl"
      >
        <h2 id="closet-title" className="text-center text-xl font-extrabold text-slate-800">
          換衣服
        </h2>
        <div className="start-panel mt-3 flex h-36 items-end min-[380px]:h-44 justify-center rounded-2xl pb-2">
          <svg viewBox="-34 -72 68 76" className="h-full" aria-label="現在的樣子" role="img">
            <Avatar look={draft} />
          </svg>
        </div>
        {section(
          "衣服",
          OUTFITS.map((o) => (
            <OptionButton key={o.id} selected={draft.outfit === o.id} onClick={() => set({ outfit: o.id })}>
              <Swatch color={o.vest ?? o.top} />
              {o.name}
            </OptionButton>
          )),
          2
        )}
        {section(
          "髮型",
          HAIRS.map((h) => (
            <OptionButton key={h.id} selected={draft.hair === h.id} onClick={() => set({ hair: h.id })}>
              {h.name}
            </OptionButton>
          )),
          4
        )}
        {section(
          "髮色",
          HAIR_COLORS.map((h) => (
            <OptionButton key={h.color} selected={draft.hairColor === h.color} onClick={() => set({ hairColor: h.color })}>
              <Swatch color={h.color} />
              {h.name}
            </OptionButton>
          ))
        )}
        {section(
          "膚色",
          SKINS.map((s) => (
            <OptionButton key={s.color} selected={draft.skin === s.color} onClick={() => set({ skin: s.color })}>
              <Swatch color={s.color} />
              {s.name}
            </OptionButton>
          ))
        )}
        {section(
          "配件",
          ACCESSORIES.map((a) => (
            <OptionButton key={a.id} selected={draft.accessory === a.id} onClick={() => set({ accessory: a.id })}>
              {a.name}
            </OptionButton>
          )),
          4
        )}
        {/* Kept in view while the options scroll on short phones. */}
        <div className="sticky -bottom-4 -mx-4 mt-5 grid grid-cols-2 gap-3 bg-white px-4 pt-3 pb-4">
          <button onClick={onClose} className="rounded-full bg-slate-100 py-3 font-bold text-slate-700 active:scale-95">
            取消
          </button>
          <button onClick={() => onDone(draft)} className="rounded-full bg-amber-500 py-3 font-extrabold text-slate-900 active:scale-95">
            穿上
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Island() {
  // Saved settings live in this browser only, so the server renders defaults.
  const savedMode = useSyncExternalStore<ColorMode>(noSubscribe, () => readColorMode() ?? "normal", () => "normal");
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;
  const [showColorMode, setShowColorMode] = useState(false);

  const savedLookText = useSyncExternalStore(noSubscribe, () => readPref(LOOK_KEY) ?? "", () => "");
  const [pickedLook, setPickedLook] = useState<Look | null>(null);
  const look = useMemo(() => pickedLook ?? parseLook(savedLookText), [pickedLook, savedLookText]);
  const [showCloset, setShowCloset] = useState(false);

  const savedPosText = useSyncExternalStore(noSubscribe, () => readSession(POS_KEY), () => "");
  const [movedPos, setMovedPos] = useState<Point | null>(null);
  const pos = useMemo(() => movedPos ?? parsePoint(savedPosText), [movedPos, savedPosText]);
  const posRef = useRef(pos);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  const [target, setTarget] = useState<(Point & { place: number | null }) | null>(null);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [prompt, setPrompt] = useState<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const landRef = useRef<SVGPathElement>(null);

  const say = useCallback((text: string) => {
    setBubble(text);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(null), 1800);
  }, []);
  useEffect(
    () => () => {
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    },
    []
  );

  const walkTo = useCallback(
    (point: Point, place: number | null) => {
      setPrompt(null);
      setBubble(null);
      const dx = point.x - posRef.current.x;
      if (Math.abs(dx) > 1) setFacing(dx > 0 ? 1 : -1);
      setTarget({ ...point, place });
    },
    []
  );

  const onLand = useCallback((x: number, y: number) => {
    const land = landRef.current;
    if (!land || typeof land.isPointInFill !== "function") return true;
    return land.isPointInFill(new DOMPoint(x, y));
  }, []);

  // Walk one step a frame toward the target.
  useEffect(() => {
    if (!target) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const cur = posRef.current;
      const dx = target.x - cur.x;
      const dy = target.y - cur.y;
      const dist = Math.hypot(dx, dy);
      const stride = SPEED * dt;
      if (dist <= stride) {
        const end = { x: target.x, y: target.y };
        posRef.current = end;
        setMovedPos(end);
        setTarget(null);
        writeSession(POS_KEY, JSON.stringify(end));
        const near = target.place ?? PLACES.findIndex((p) => Math.hypot(door(p).x - end.x, door(p).y - end.y) < NEAR);
        if (near !== null && near >= 0) {
          if (PLACES[near].href) setPrompt(near);
          else say("這裡還在蓋，敬請期待！");
        }
        return;
      }
      const next = { x: cur.x + (dx / dist) * stride, y: cur.y + (dy / dist) * stride };
      posRef.current = next;
      setMovedPos(next);
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, say]);

  const onMapTap = (e: React.PointerEvent<HTMLDivElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H;
    const place = placeAt(x, y);
    if (place !== null) return walkTo(door(PLACES[place]), place);
    if (!onLand(x, y)) return say("那邊是海，過不去喔！");
    walkTo({ x, y }, null);
  };

  // Arrow keys walk a short way, for players on a computer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showCloset || showColorMode) return;
      const step: Record<string, Point> = {
        ArrowLeft: { x: -36, y: 0 },
        ArrowRight: { x: 36, y: 0 },
        ArrowUp: { x: 0, y: -36 },
        ArrowDown: { x: 0, y: 36 },
      };
      const d = step[e.key];
      if (!d) return;
      e.preventDefault();
      const next = { x: posRef.current.x + d.x, y: posRef.current.y + d.y };
      if (onLand(next.x, next.y)) walkTo(next, null);
      else say("那邊是海，過不去喔！");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onLand, say, showCloset, showColorMode, walkTo]);

  const promptPlace = prompt === null ? null : PLACES[prompt];
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  // Buildings nearer the bottom are drawn over the character, and vice versa.
  const buildings = (front: boolean) =>
    PLACES.map((p, i) => {
      if (p.y + 22 > pos.y !== front) return null;
      const Art = ART[i];
      return (
        <g key={p.place} transform={`translate(${p.x} ${p.y})`} opacity={p.href ? 1 : 0.85}>
          <Art />
        </g>
      );
    });

  return (
    <div data-color-mode={colorMode} className="min-h-dvh w-full touch-manipulation select-none bg-slate-100">
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center p-3">
        <header className="mb-3 text-center">
          <h1 className="text-3xl font-extrabold tracking-wide text-slate-800">慈濟島</h1>
          <p className="mt-1 text-sm text-slate-600">點地圖讓小人走過去，走到門口就能進去玩</p>
        </header>

        <div
          className="relative w-full cursor-pointer overflow-hidden rounded-3xl shadow-xl ring-1 ring-slate-200"
          style={{ aspectRatio: `${W} / ${H}` }}
          onPointerDown={onMapTap}
        >
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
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
            <path ref={landRef} d={ISLAND} style={{ fill: "var(--isle-grass)" }} stroke="#334155" strokeWidth={2} />
            <path
              d="M108 182C150 205 200 205 258 237M108 182C100 240 100 290 110 362M110 362C160 377 200 397 252 412M258 237C262 300 258 345 252 412"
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
            {buildings(false)}
            <g transform={`translate(${pos.x} ${pos.y}) scale(0.95)`}>
              <Avatar look={look} walking={target !== null} facing={facing} />
            </g>
            {buildings(true)}
          </svg>

          {PLACES.map((p, i) => (
            // Only the label itself takes taps; the box around it is just for placing it.
            <div
              key={p.place}
              className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center justify-end"
              style={{ left: pct(p.x, W), top: pct(p.y - 96, H), width: "34%", height: pct(52, H) }}
            >
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => walkTo(door(p), i)}
                aria-label={p.href ? `走去${p.place}，玩${p.game}` : `${p.place}：${p.game}`}
                className={`pointer-events-auto rounded-xl px-2.5 py-1 text-center shadow-md transition active:scale-95 ${p.href ? "bg-white" : "bg-white/80"}`}
              >
                <span className="block text-[11px] leading-tight font-bold text-slate-500">{p.place}</span>
                <span className={`block text-sm leading-tight font-extrabold ${p.href ? "text-slate-800" : "text-slate-500"}`}>{p.game}</span>
              </button>
            </div>
          ))}

          {bubble && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
              style={{ left: pct(pos.x, W), top: pct(pos.y - 58, H) }}
              role="status"
            >
              <span className="block rounded-xl bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap text-slate-800 shadow-lg ring-1 ring-slate-200">
                {bubble}
              </span>
            </div>
          )}

          {promptPlace && (
            <div
              className="absolute inset-x-3 bottom-3 rounded-2xl bg-white p-4 text-center shadow-xl ring-1 ring-slate-200"
              onPointerDown={(e) => e.stopPropagation()}
              role="dialog"
              aria-label={`${promptPlace.place}`}
            >
              <p className="text-xs font-bold text-slate-500">{promptPlace.place}</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-800">要進去玩「{promptPlace.game}」嗎？</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => setPrompt(null)} className="rounded-full bg-slate-100 py-2.5 font-bold text-slate-700 active:scale-95">
                  再逛逛
                </button>
                <Link href={promptPlace.href!} className="rounded-full bg-amber-500 py-2.5 font-extrabold text-slate-900 active:scale-95">
                  進去玩
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowCloset(true)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-extrabold text-slate-800 shadow-md ring-1 ring-slate-200 transition active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
              <path d="M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z" />
            </svg>
            換衣服
          </button>
          <button
            onClick={() => setShowColorMode(true)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-slate-600 shadow-md ring-1 ring-slate-200 transition active:scale-95"
          >
            <EyeIcon className="h-5 w-5" />
            色弱色盲模式
          </button>
        </div>
      </main>
      {showCloset && (
        <Closet
          look={look}
          onClose={() => setShowCloset(false)}
          onDone={(next) => {
            setPickedLook(next);
            writePref(LOOK_KEY, JSON.stringify(next));
            setShowCloset(false);
          }}
        />
      )}
      {showColorMode && (
        <ColorModeModal
          mode={colorMode}
          onChange={(mode) => {
            setPickedMode(mode);
            writePref(COLOR_MODE_KEY, mode);
          }}
          onClose={() => setShowColorMode(false)}
        />
      )}
    </div>
  );
}
