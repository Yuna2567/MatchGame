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
  type AccessoryId,
  type Look,
  type OutfitId,
} from "./Avatar";
import ColorModeModal from "./ColorModeModal";
import type { ColorMode } from "./icons";
import {
  Bag,
  Boat,
  Clouds,
  Critters,
  Fireworks,
  LanternPost,
  MAP_H,
  MAP_W,
  Plaza,
  Scenery,
  Station,
  SummitGate,
  Target,
  Terrain,
  WelcomeArch,
  WishTree,
  Workshop,
} from "./islandArt";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import {
  BAG_COUNT,
  STAGES,
  collectBag,
  markStampsSeen,
  openStages,
  readBags,
  readCard,
  readStamps,
  receiveCard,
  unseenStamps,
  type StampId,
} from "../lib/island";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import { sound } from "../lib/sound";

type Point = { x: number; y: number };

// The walking route, from the dock up to the summit. Stops are indexes into it.
const ROUTE: Point[] = [
  { x: 238, y: 750 },
  { x: 205, y: 718 },
  { x: 158, y: 694 },
  { x: 105, y: 630 },
  { x: 160, y: 616 },
  { x: 205, y: 578 },
  { x: 248, y: 540 },
  { x: 262, y: 500 },
  { x: 225, y: 490 },
  { x: 200, y: 446 },
  { x: 180, y: 408 },
  { x: 140, y: 386 },
  { x: 92, y: 364 },
  { x: 140, y: 336 },
  { x: 165, y: 292 },
  { x: 182, y: 244 },
  { x: 190, y: 206 },
];
const DOCK = 0;
/** Route index of each stage's door, in STAGES order, then the summit. */
const STOPS = [3, 7, 12, 16];
/** The summit gate: north of it is closed until every stamp is in. */
const GATE: Point = { x: 174, y: 266 };
const SUMMIT_TOP = 262;

// The river, as a line west to east, and the two ends of its bridge.
const RIVER: Point[] = [
  { x: 0, y: 466 },
  { x: 36, y: 448 },
  { x: 80, y: 424 },
  { x: 128, y: 400 },
  { x: 180, y: 406 },
  { x: 236, y: 410 },
  { x: 280, y: 385 },
  { x: 336, y: 362 },
  { x: 360, y: 352 },
];
const BRIDGE_N: Point = { x: 193, y: 394 };
const BRIDGE_S: Point = { x: 175, y: 426 };

function riverY(x: number): number {
  for (let i = 1; i < RIVER.length; i++) {
    const a = RIVER[i - 1];
    const b = RIVER[i];
    if (x <= b.x) return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
  }
  return RIVER[RIVER.length - 1].y;
}
const northOfRiver = (p: Point) => p.y < riverY(p.x);
/** On the water itself, away from the bridge. */
const inRiver = (p: Point) => Math.abs(p.y - riverY(p.x)) < 9 && Math.hypot(p.x - 184, p.y - 410) > 20;

/** Where each building stands (its centre); doors are on the route below. */
const BUILDINGS: Point[] = [
  { x: 105, y: 596 },
  { x: 262, y: 466 },
  { x: 92, y: 330 },
  { x: 190, y: 168 },
];

const BAGS: Point[] = [
  { x: 296, y: 650 },
  { x: 56, y: 470 },
  { x: 306, y: 330 },
  { x: 76, y: 210 },
  { x: 228, y: 644 },
];

const NPC: Point = { x: 182, y: 760 };
const LANTERNS: Point[] = [
  { x: 128, y: 676 },
  { x: 226, y: 600 },
  { x: 236, y: 452 },
  { x: 150, y: 318 },
];
const SPEED = 130;

const LOOK_KEY = "island:look";
const POS_KEY = "island:pos";
const INTRO_KEY = "island:intro";

type Need = StampId | "bags" | "card";

// What unlocks each special item.
const LOCKED_OUTFITS: Partial<Record<OutfitId, Need>> = { tang: "blocks" };
const LOCKED_ACCESSORIES: Partial<Record<AccessoryId, Need>> = {
  lantern: "match",
  ecobag: "recycle",
  balloon: "bags",
  medal: "card",
};
const UNLOCK_TEXT: Record<Need, string> = {
  match: "過第 1 關解鎖",
  blocks: "過第 2 關解鎖",
  recycle: "過第 3 關解鎖",
  bags: `找齊 ${BAG_COUNT} 個福袋`,
  card: "領通關賀卡解鎖",
};

const noSubscribe = () => () => {};

function parsePoint(text: string): Point | null {
  try {
    const v = JSON.parse(text);
    if (Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= MAP_W && v.y >= 0 && v.y <= MAP_H) return { x: v.x, y: v.y };
  } catch {}
  return null;
}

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

/** Reads a snapshot on the client; the server (and first paint) sees `fallback`. */
function useStored(read: () => string, fallback = ""): string {
  return useSyncExternalStore(noSubscribe, read, () => fallback);
}

function Stamp({ place, size = 64, faded = false }: { place: string; size?: number; faded?: boolean }) {
  return (
    <span
      className={`flex shrink-0 rotate-[-8deg] items-center justify-center rounded-full border-[3px] text-center leading-tight font-extrabold ${
        faded ? "border-dashed border-slate-300 text-slate-400" : "border-red-600 bg-red-50 text-red-600"
      }`}
      style={{ width: size, height: size, fontSize: size / 6 }}
    >
      {place}
      <br />
      {faded ? "未蓋章" : "過關"}
    </span>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-t-3xl bg-white p-4 shadow-xl sm:rounded-3xl"
      >
        <h2 className="text-center text-xl font-extrabold text-slate-800">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function OptionButton({
  selected,
  locked,
  onClick,
  children,
}: {
  selected: boolean;
  locked?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={!!locked}
      onClick={onClick}
      className={`flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-1.5 py-1.5 text-sm font-bold transition active:scale-95 ${
        locked
          ? "border-dashed border-slate-200 bg-slate-50 text-slate-400"
          : selected
            ? "border-sky-700 bg-sky-50 text-slate-800"
            : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      <span className="flex items-center gap-1.5">
        {locked && <span aria-hidden="true">🔒</span>}
        {children}
      </span>
      {locked && <span className="text-[10px] leading-tight font-bold">{locked}</span>}
    </button>
  );
}

const Swatch = ({ color }: { color: string }) => (
  <span className="inline-block h-4 w-4 shrink-0 rounded-full ring-1 ring-slate-400" style={{ background: color }} />
);

function Closet({
  look,
  isUnlocked,
  onDone,
  onClose,
}: {
  look: Look;
  isUnlocked: (need: Need | undefined) => boolean;
  onDone: (look: Look) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(look);
  const set = (patch: Partial<Look>) => setDraft((d) => ({ ...d, ...patch }));
  const lockText = (need: Need | undefined) => (need && !isUnlocked(need) ? UNLOCK_TEXT[need] : undefined);
  const section = (title: string, children: ReactNode, cols: 2 | 3 | 4 = 3) => (
    <div className="mt-4">
      <p className="mb-2 text-sm font-extrabold text-slate-800">{title}</p>
      <div className={`grid gap-2 ${cols === 4 ? "grid-cols-4" : cols === 2 ? "grid-cols-2 min-[380px]:grid-cols-3" : "grid-cols-3"}`}>{children}</div>
    </div>
  );
  return (
    <Sheet title="換衣服" onClose={onClose}>
      <div className="start-panel sticky -top-4 z-10 -mx-4 mt-3 flex h-36 items-end justify-center pb-2 min-[380px]:h-44">
        <svg viewBox="-36 -78 72 82" className="h-full" aria-label="現在的樣子" role="img">
          <Avatar look={draft} />
        </svg>
      </div>
      {section(
        "衣服",
        OUTFITS.map((o) => (
          <OptionButton key={o.id} selected={draft.outfit === o.id} locked={lockText(LOCKED_OUTFITS[o.id])} onClick={() => set({ outfit: o.id })}>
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
          <OptionButton key={a.id} selected={draft.accessory === a.id} locked={lockText(LOCKED_ACCESSORIES[a.id])} onClick={() => set({ accessory: a.id })}>
            {a.name}
          </OptionButton>
        ))
      )}
      <div className="sticky -bottom-4 -mx-4 mt-5 grid grid-cols-2 gap-3 bg-white px-4 pt-3 pb-4">
        <button onClick={onClose} className="rounded-full bg-slate-100 py-3 font-bold text-slate-700 active:scale-95">
          取消
        </button>
        <button onClick={() => onDone(draft)} className="rounded-full bg-amber-500 py-3 font-extrabold text-slate-900 active:scale-95">
          穿上
        </button>
      </div>
    </Sheet>
  );
}

const GUIDE_LOOK: Look = { outfit: "volunteer", hair: "short", hairColor: "#2b2118", skin: "#f2c39b", accessory: "none" };

/** The guide's lines, depending on how far the player has got. */
function guideLines(stamps: StampId[], card: boolean, first: boolean): string[] {
  const intro = [
    "歡迎來到慈濟島！我是導覽員阿福。",
    `島上有 ${STAGES.length} 個關卡，想先玩哪一個都可以。每過一關，就能在集章冊蓋一個印章。`,
    "集滿印章，就能登上山頂的心願大樹，領取通關賀卡！",
    `島上還藏著 ${BAG_COUNT} 個福袋，看到就點點看。過關和找齊福袋，都能解鎖新衣服喔。`,
    "點島上任何地方，就能走過去；點關卡的招牌，會直接走到門口。",
  ];
  const left = STAGES.filter((s) => !stamps.includes(s.id));
  if (left.length === 0) {
    return card
      ? ["恭喜你完成慈濟島闖關！", "隨時可以回山頂看看你的通關賀卡。島上之後還會有新關卡，敬請期待！"]
      : [...(first ? intro : []), "你已經集滿印章了！", "山頂的大門打開了，快去心願大樹領取通關賀卡吧！"];
  }
  if (first) return [...intro, "先去最近的「喜氣廣場」玩玩看吧！"];
  return [
    `還差 ${left.length} 個印章，就能上山頂囉！`,
    ...left.map((s) => `「${s.place}」：在${s.game}${s.goal}，就能蓋章。`),
  ];
}

function Dialogue({ lines, onDone }: { lines: string[]; onDone: () => void }) {
  const [line, setLine] = useState(0);
  const [shown, setShown] = useState(0);
  const text = lines[line];
  useEffect(() => {
    if (shown >= text.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), 28);
    return () => clearTimeout(id);
  }, [shown, text]);
  const advance = () => {
    if (shown < text.length) return setShown(text.length);
    if (line + 1 < lines.length) {
      setLine(line + 1);
      setShown(0);
    } else onDone();
  };
  const last = line + 1 === lines.length;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={advance}
        className="sheet-in flex w-full max-w-sm items-start gap-3 rounded-3xl bg-white p-4 text-left shadow-2xl ring-2 ring-amber-300"
      >
        <svg viewBox="-20 -62 40 36" className="h-14 w-14 shrink-0 rounded-full bg-amber-100" aria-hidden="true">
          <Avatar look={GUIDE_LOOK} />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-extrabold text-amber-700">導覽員 阿福</span>
          <span className="mt-1 block min-h-[3em] text-base leading-relaxed font-bold text-slate-800" aria-live="polite">
            {text.slice(0, shown)}
          </span>
          <span className="mt-1 block text-right text-sm font-bold text-sky-800">
            {shown < text.length ? "" : last ? "知道了 ✓" : "下一句 ▼"}
          </span>
        </span>
      </button>
    </div>
  );
}

export default function Island() {
  const savedMode = useStored(() => readColorMode() ?? "normal", "normal") as ColorMode;
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;

  const savedLook = useStored(() => readPref(LOOK_KEY) ?? "");
  const [pickedLook, setPickedLook] = useState<Look | null>(null);
  const look = useMemo(() => pickedLook ?? parseLook(savedLook), [pickedLook, savedLook]);

  // Progress, read from storage; changes made on this page are kept in state.
  const savedStamps = useStored(() => readStamps().join(","));
  const stamps = useMemo(() => (savedStamps ? (savedStamps.split(",") as StampId[]) : []), [savedStamps]);
  const savedBags = useStored(() => readBags().join(","));
  const [bags, setBags] = useState<number[] | null>(null);
  const foundBags = useMemo(() => bags ?? (savedBags ? savedBags.split(",").map(Number) : []), [bags, savedBags]);
  const savedCard = useStored(() => (readCard() ? "1" : ""));
  const [cardNow, setCardNow] = useState(false);
  const card = cardNow || savedCard === "1";
  const savedUnseen = useStored(() => unseenStamps().join(","));
  const [celebrated, setCelebrated] = useState(false);
  const toCelebrate = celebrated || !savedUnseen ? [] : (savedUnseen.split(",") as StampId[]);
  const introSeen = useStored(() => readPref(INTRO_KEY) ?? "", "1") === "1";
  const [guide, setGuide] = useState<string[] | null>(null);

  const open = openStages(stamps);
  /** Route index where the locked part of the path starts. */
  const reach = STOPS[Math.min(open, STOPS.length) - 1];
  /** Land north of this line is still locked. */
  const northLimit = open > STAGES.length ? 0 : SUMMIT_TOP;

  const savedSpot = useStored(() => readSession(POS_KEY));
  const start = useMemo(() => {
    const p = parsePoint(savedSpot);
    return p && p.y >= northLimit ? p : ROUTE[DOCK];
  }, [savedSpot, northLimit]);
  const [pos, setPos] = useState<Point | null>(null);
  const where = pos ?? start;
  const posRef = useRef(where);
  useEffect(() => {
    posRef.current = where;
  }, [where]);
  /** Points still to walk through, and the building to enter at the end. */
  const [walk, setWalk] = useState<{ points: Point[]; stop: number | null } | null>(null);
  const [facing, setFacing] = useState<1 | -1>(-1);

  const [muted, setMuted] = useState(false);
  const [prompt, setPrompt] = useState<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ripples, setRipples] = useState<(Point & { id: number })[]>([]);
  const [sheet, setSheet] = useState<"closet" | "book" | "color" | "card" | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const play = useCallback(
    (fn: () => void) => {
      if (!muted) fn();
    },
    [muted]
  );

  const say = useCallback(
    (text: string) => {
      setBubble(text);
      later(() => setBubble((b) => (b === text ? null : b)), 2000);
    },
    [later]
  );
  const showToast = useCallback(
    (text: string) => {
      setToast(text);
      later(() => setToast((t) => (t === text ? null : t)), 2400);
    },
    [later]
  );

  // First visit: the guide introduces the island.
  const showIntro = !introSeen && guide === null && toCelebrate.length === 0;
  const guideNow = guide ?? (showIntro ? guideLines(stamps, card, true) : null);

  const isUnlocked = useCallback(
    (need: Need | undefined) => {
      if (!need) return true;
      if (need === "bags") return foundBags.length >= BAG_COUNT;
      if (need === "card") return card;
      return stamps.includes(need);
    },
    [foundBags.length, card, stamps]
  );

  // Keep the character in view: jump there on arrival, follow while walking.
  const follow = useCallback((p: Point, smooth: boolean) => {
    const map = mapRef.current;
    if (!map) return;
    const box = map.getBoundingClientRect();
    const top = Math.max(0, window.scrollY + box.top + (p.y / MAP_H) * box.height - window.innerHeight * 0.5);
    window.scrollTo({ top: smooth ? window.scrollY + (top - window.scrollY) * 0.08 : top });
  }, []);
  // Runs again once the saved spot is read on the client.
  useEffect(() => {
    if (pos === null) follow(start, false);
  }, [follow, start, pos]);

  const arrive = useCallback(
    (end: Point, stop: number | null) => {
      writeSession(POS_KEY, JSON.stringify(end));
      if (stop === null) return;
      if (stop === STAGES.length) {
        if (!card) {
          receiveCard();
          setCardNow(true);
          play(sound.win);
        }
        setSheet("card");
      } else setPrompt(stop);
    },
    [card, play]
  );

  // Walk through the queued points one after another.
  useEffect(() => {
    if (!walk || walk.points.length === 0) return;
    let last = performance.now();
    let queue = walk.points;
    let raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const cur = posRef.current;
      const goal = queue[0];
      const dx = goal.x - cur.x;
      const dy = goal.y - cur.y;
      const dist = Math.hypot(dx, dy);
      const stride = SPEED * dt;
      if (Math.abs(dx) > 0.5) setFacing(dx > 0 ? 1 : -1);
      let next: Point;
      if (dist <= stride) {
        next = goal;
        queue = queue.slice(1);
        if (queue.length === 0) {
          posRef.current = next;
          setPos(next);
          setWalk(null);
          arrive(next, walk.stop);
          return;
        }
      } else {
        next = { x: cur.x + (dx / dist) * stride, y: cur.y + (dy / dist) * stride };
      }
      posRef.current = next;
      setPos(next);
      follow(next, true);
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [walk, arrive, follow]);

  const onLand = useCallback((p: Point) => {
    const land = mapRef.current?.querySelector<SVGPathElement>("[data-land]");
    if (!land || typeof land.isPointInFill !== "function") return true;
    return land.isPointInFill(new DOMPoint(p.x, p.y));
  }, []);

  /** Walks to a point, crossing the river by the bridge. */
  const walkTo = useCallback(
    (target: Point, stop: number | null = null) => {
      setPrompt(null);
      setBubble(null);
      if (target.y < northLimit) return say(`集滿 ${STAGES.length} 個印章，才能上山頂喔！`);
      if (inRiver(target)) return say("那是小河，要從橋上過喔！");
      const from = posRef.current;
      const points: Point[] = [];
      const fromNorth = northOfRiver(from);
      if (fromNorth !== northOfRiver(target)) points.push(...(fromNorth ? [BRIDGE_N, BRIDGE_S] : [BRIDGE_S, BRIDGE_N]));
      points.push(target);
      setWalk({ points, stop });
    },
    [northLimit, say]
  );

  const goToStop = (i: number) => {
    if (i >= open) return say(`集滿 ${STAGES.length} 個印章，才能上山頂喔！`);
    const door = ROUTE[STOPS[i]];
    if (Math.hypot(door.x - where.x, door.y - where.y) < 2 && !walk) return arrive(door, i);
    walkTo(door, i);
  };

  // Arrow keys walk a short way, for players on a computer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheet || prompt !== null) return;
      const step: Record<string, Point> = {
        ArrowLeft: { x: -28, y: 0 },
        ArrowRight: { x: 28, y: 0 },
        ArrowUp: { x: 0, y: -28 },
        ArrowDown: { x: 0, y: 28 },
      };
      const d = step[e.key];
      if (!d) return;
      e.preventDefault();
      const next = { x: posRef.current.x + d.x, y: posRef.current.y + d.y };
      if (!onLand(next)) return say("那邊是海，過不去喔！");
      walkTo(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onLand, prompt, say, sheet, walkTo]);

  const mapPoint = (e: React.PointerEvent): Point | null => {
    const map = mapRef.current;
    if (!map) return null;
    const box = map.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * MAP_W, y: ((e.clientY - box.top) / box.height) * MAP_H };
  };

  const poke = (el: Element, cls: string) => {
    el.classList.remove(cls);
    // Reading layout restarts the animation even if it is still running.
    void el.getBoundingClientRect();
    el.classList.add(cls);
    later(() => el.classList.remove(cls), 800);
  };

  const onMapTap = (e: React.PointerEvent) => {
    const p = mapPoint(e);
    if (!p) return;
    const hit = (e.target as Element).closest("[data-kind]");
    const kind = hit?.getAttribute("data-kind");
    if (kind === "bag") {
      const next = collectBag(Number(hit!.getAttribute("data-bag")));
      setBags(next);
      play(sound.match);
      showToast(next.length >= BAG_COUNT ? `找齊 ${BAG_COUNT} 個福袋！解鎖「彩虹氣球」` : `撿到福袋！（${next.length}/${BAG_COUNT}）`);
      return;
    }
    if (kind === "tree") {
      play(sound.click);
      return poke(hit!, "isle-shake");
    }
    if (kind === "boat") return poke(hit!, "isle-boat-rock");
    if (kind === "npc") return setGuide(guideLines(stamps, card, false));
    if (kind === "building") return goToStop(Number(hit!.getAttribute("data-stop")));
    if (kind === "sea" || !onLand(p)) {
      const id = Date.now();
      setRipples((r) => [...r, { ...p, id }]);
      later(() => setRipples((r) => r.filter((x) => x.id !== id)), 900);
      if (kind !== "sea") say("那邊是海，過不去喔！");
      return;
    }
    // Anywhere on open land: walk straight there.
    walkTo(p);
  };

  const closeGuide = () => {
    if (!introSeen) writePref(INTRO_KEY, "1");
    setGuide([]);
  };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const walking = walk !== null;
  const stagePlace = prompt === null ? null : STAGES[prompt];

  // Buildings below the character are drawn in front of it.
  const building = (i: number) => {
    const b = BUILDINGS[i];
    const locked = i >= open;
    const art = i === 0 ? <Plaza /> : i === 1 ? <Workshop /> : i === 2 ? <Station /> : <WishTree open={!locked} done={card} />;
    return (
      <g key={i} transform={`translate(${b.x} ${b.y})`}>
        <g data-kind="building" data-stop={i} className={locked ? "isle-locked" : ""}>
          {art}
        </g>
      </g>
    );
  };
  const order = [0, 1, 2, 3];
  const behind = order.filter((i) => BUILDINGS[i].y + 22 <= where.y);
  const front = order.filter((i) => BUILDINGS[i].y + 22 > where.y);

  const routeD = (from: number, to: number) =>
    ROUTE.slice(from, to + 1)
      .map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`)
      .join("");

  const celebrateStage = toCelebrate.length ? STAGES.findIndex((s) => s.id === toCelebrate[toCelebrate.length - 1]) : -1;
  const finishCelebration = () => {
    markStampsSeen();
    setCelebrated(true);
  };

  return (
    <div data-color-mode={colorMode} className="min-h-dvh w-full touch-manipulation bg-[var(--isle-sea)] select-none">
      {/* Top bar: progress at a glance. */}
      <header className="sticky top-0 z-30 bg-white/95 shadow-md backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-3 py-2">
          <h1 className="text-xl font-extrabold tracking-wide text-slate-800">慈濟島</h1>
          <button
            onClick={() => setSheet("book")}
            className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 active:scale-95"
            aria-label={`集章冊，已蓋 ${stamps.length} 個印章`}
          >
            {STAGES.map((s) => (
              <span
                key={s.id}
                className={`h-4 w-4 rounded-full border-2 ${stamps.includes(s.id) ? "border-red-600 bg-red-500" : "border-dashed border-slate-400"}`}
              />
            ))}
            <span className="ml-0.5 text-sm font-extrabold text-slate-700 tabular-nums">
              {stamps.length}/{STAGES.length}
            </span>
          </button>
          <span
            className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1.5 text-sm font-extrabold text-red-700 tabular-nums"
            aria-label={`福袋 ${foundBags.length} 個`}
          >
            <svg viewBox="-10 -12 20 22" className="h-4 w-4" aria-hidden="true">
              <Bag />
            </svg>
            {foundBags.length}/{BAG_COUNT}
          </span>
          <button
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
          >
            {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md pb-20">
        <div ref={mapRef} className="relative w-full" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }} onPointerDown={onMapTap}>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <Terrain />
            {/* The route: soft dirt with a darker edge, under stepping stones; the locked part is faded. */}
            <path
              d={routeD(0, reach)}
              fill="none"
              stroke="rgb(90 60 20 / 0.22)"
              strokeWidth={19}
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0 1.5)"
            />
            <path d={routeD(0, reach)} fill="none" style={{ stroke: "var(--isle-path)" }} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
            <path
              d={routeD(0, reach)}
              fill="none"
              style={{ stroke: "var(--isle-stone)" }}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="0.1 13"
            />
            {reach < ROUTE.length - 1 && (
              <path
                d={routeD(reach, ROUTE.length - 1)}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.6}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2 10"
              />
            )}
            {/* Bridge over the river. */}
            <g transform="translate(184 410) rotate(-62)">
              <rect x="-17" y="-9" width="34" height="18" rx="2" fill="#c08a52" stroke="#2f3b4c" strokeWidth={1.6} />
              {[-11, -4, 3, 10].map((x) => (
                <path key={x} d={`M${x} -9v18`} stroke="#2f3b4c" strokeWidth={0.9} />
              ))}
              <path d="M-17 -9h34M-17 9h34" stroke="#7c5a3a" strokeWidth={3} />
            </g>
            <Scenery />
            {LANTERNS.map((l, i) => (
              <LanternPost key={i} x={l.x} y={l.y} />
            ))}
            <WelcomeArch />
            <g transform={`translate(${GATE.x} ${GATE.y})`}>
              <SummitGate open={open > STAGES.length} />
            </g>
            {card && (
              <g transform={`translate(${BUILDINGS[3].x} ${BUILDINGS[3].y})`}>
                <Fireworks />
              </g>
            )}
            {BAGS.map((b, i) =>
              foundBags.includes(i) ? null : (
                <g key={i} transform={`translate(${b.x} ${b.y})`}>
                  <g data-kind="bag" data-bag={i}>
                    <Bag />
                  </g>
                </g>
              )
            )}
            <Boat rocking={false} />
            <Critters />
            {walk && walk.points.length > 0 && (
              <Target key={`${walk.points[walk.points.length - 1].x},${walk.points[walk.points.length - 1].y}`} {...walk.points[walk.points.length - 1]} />
            )}
            {behind.map(building)}
            {/* The guide at the dock. */}
            <g transform={`translate(${NPC.x} ${NPC.y}) scale(0.95)`}>
              <g data-kind="npc">
                <Avatar look={GUIDE_LOOK} facing={1} />
                <circle cx="0" cy="-30" r="34" fill="transparent" />
                <g transform="translate(8 -80)">
                  <g className="isle-bounce">
                    <circle r="8" fill="#facc15" stroke="#2f3b4c" strokeWidth={1.4} />
                    <text y="4.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#2f3b4c">
                      !
                    </text>
                  </g>
                </g>
              </g>
            </g>
            <g transform={`translate(${where.x} ${where.y})`}>
              <Avatar look={look} walking={walking} facing={facing} />
            </g>
            {front.map(building)}
            {ripples.map((r) => (
              <circle key={r.id} cx={r.x} cy={r.y} r="4" fill="none" stroke="#ffffff" strokeWidth={2} className="isle-ripple" />
            ))}
            <Clouds />
          </svg>

          {/* Stage signs: the main way to pick where to go. */}
          {STOPS.map((stop, i) => {
            const b = BUILDINGS[i];
            const locked = i >= open;
            const summit = i === STAGES.length;
            const done = summit ? card : stamps.includes(STAGES[i].id);
            return (
              <div
                key={stop}
                className="pointer-events-none absolute flex -translate-x-1/2 justify-center"
                style={{ left: pct(b.x, MAP_W), top: pct(b.y - (summit ? 136 : 100), MAP_H), width: "52%" }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => goToStop(i)}
                  className={`group pointer-events-auto relative flex flex-col items-center transition active:translate-y-0.5 ${locked ? "" : "isle-sign"}`}
                  style={{ animationDelay: `${i * 0.4}s` }}
                  aria-label={
                    summit
                      ? `山頂心願大樹${locked ? "，集滿印章才能上去" : ""}`
                      : `${STAGES[i].place}，${STAGES[i].game}${done ? "，已蓋章" : ""}`
                  }
                >
                  <span
                    className={`relative flex items-center gap-2 rounded-xl border-2 px-2.5 py-1 text-left ${
                      locked
                        ? "border-slate-300 bg-slate-100/90 shadow-[0_3px_0_#94a3b8]"
                        : "border-amber-700/70 bg-gradient-to-b from-amber-50 to-amber-100 shadow-[0_3px_0_#b45309,0_6px_12px_rgb(0_0_0/0.18)]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ring-2 ring-white ${
                        done ? "bg-red-600 text-white" : locked ? "bg-slate-300 text-slate-600" : "bg-amber-500 text-slate-900"
                      }`}
                      aria-hidden="true"
                    >
                      {done ? "✓" : locked ? "🔒" : summit ? "★" : "▶"}
                    </span>
                    <span>
                      <span className={`block text-[11px] leading-tight font-bold ${locked ? "text-slate-400" : "text-amber-800"}`}>
                        {summit ? (locked ? `集滿 ${STAGES.length} 個印章開放` : "山頂") : STAGES[i].place}
                      </span>
                      <span className={`block text-sm leading-tight font-extrabold ${locked ? "text-slate-500" : "text-slate-800"}`}>
                        {summit ? "心願大樹" : STAGES[i].game}
                      </span>
                    </span>
                    {done && !summit && (
                      <span
                        className="absolute -top-2.5 -right-3 flex h-8 w-8 rotate-12 items-center justify-center rounded-full border-2 border-red-600 bg-white/90 text-[9px] leading-none font-extrabold text-red-600"
                        aria-hidden="true"
                      >
                        已蓋章
                      </span>
                    )}
                  </span>
                  <span
                    className={`-mt-px h-2 w-3 [clip-path:polygon(0_0,100%_0,50%_100%)] ${locked ? "bg-slate-300" : "bg-amber-700/70"}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}

          {bubble && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
              style={{ left: pct(Math.min(Math.max(where.x, 100), MAP_W - 100), MAP_W), top: pct(where.y - 68, MAP_H) }}
              role="status"
            >
              <span className="bubble-pop block rounded-xl bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap text-slate-800 shadow-lg ring-1 ring-slate-200">
                {bubble}
              </span>
            </div>
          )}
        </div>
      </main>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4" role="status">
          <span className="bubble-pop rounded-full bg-red-600 px-4 py-2 text-sm font-extrabold text-white shadow-lg">{toast}</span>
        </div>
      )}

      {/* Bottom bar. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 bg-white/95 shadow-[0_-4px_12px_rgb(0_0_0/0.08)] backdrop-blur" aria-label="島上功能">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
          {[
            { label: "集章冊", icon: "📖", onClick: () => setSheet("book") },
            { label: "換衣服", icon: "👕", onClick: () => setSheet("closet") },
            { label: "問阿福", icon: "💬", onClick: () => setGuide(guideLines(stamps, card, false)) },
            { label: "色彩模式", icon: null, onClick: () => setSheet("color") },
          ].map((b) => (
            <button
              key={b.label}
              onClick={b.onClick}
              className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-slate-700 active:scale-95 active:bg-slate-100"
            >
              <span className="flex h-6 items-center text-xl leading-none" aria-hidden="true">
                {b.icon ?? <EyeIcon className="h-6 w-6" />}
              </span>
              <span className="text-xs font-bold">{b.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {stagePlace && prompt !== null && (
        <Sheet title={stagePlace.place} onClose={() => setPrompt(null)}>
          <div className="mt-3 flex items-center gap-4 rounded-2xl bg-amber-50 p-4">
            <Stamp place={stagePlace.place} faded={!stamps.includes(stagePlace.id)} />
            <div className="text-sm leading-relaxed text-slate-700">
              <p className="text-lg font-extrabold text-slate-800">{stagePlace.game}</p>
              <p>
                過關條件：<b>{stagePlace.goal}</b>
              </p>
              <p>
                過關獎勵：<b>{stagePlace.reward}</b>
              </p>
            </div>
          </div>
          {stamps.includes(stagePlace.id) && <p className="mt-2 text-center text-sm font-bold text-red-600">已經過關囉！還可以再玩</p>}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => setPrompt(null)} className="rounded-full bg-slate-100 py-3 font-bold text-slate-700 active:scale-95">
              再逛逛
            </button>
            <Link href={stagePlace.href} className="rounded-full bg-amber-500 py-3 text-center font-extrabold text-slate-900 active:scale-95">
              進去挑戰
            </Link>
          </div>
        </Sheet>
      )}

      {sheet === "book" && (
        <Sheet title="集章冊" onClose={() => setSheet(null)}>
          <ul className="mt-3 space-y-3">
            {STAGES.map((s) => {
              const done = stamps.includes(s.id);
              return (
                <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <Stamp place={s.place} faded={!done} size={56} />
                  <div className="min-w-0 flex-1 text-sm leading-snug text-slate-700">
                    <p className="font-extrabold text-slate-800">
                      {s.place}・{s.game}
                    </p>
                    <p>過關條件：{s.goal}</p>
                    <p>獎勵：{s.reward}</p>
                    <p className={`mt-0.5 font-bold ${done ? "text-red-600" : "text-amber-700"}`}>
                      {done ? "✓ 已過關" : "還沒蓋章"}
                    </p>
                  </div>
                </li>
              );
            })}
            <li className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center">
                <svg viewBox="-12 -14 24 26" className="h-12 w-12" aria-hidden="true">
                  <Bag />
                </svg>
              </span>
              <div className="text-sm leading-snug text-slate-700">
                <p className="font-extrabold text-slate-800">
                  找福袋 {foundBags.length}/{BAG_COUNT}
                </p>
                <p>找齊獎勵：彩虹氣球</p>
              </div>
            </li>
          </ul>
          <div className="mt-4 rounded-2xl border-2 border-dashed border-amber-300 p-3 text-center text-sm text-slate-700">
            {card ? (
              <button onClick={() => setSheet("card")} className="font-extrabold text-sky-800 underline underline-offset-4">
                看我的通關賀卡
              </button>
            ) : (
              <>
                集滿 {STAGES.length} 個印章，走到山頂心願大樹，就能領取<b>通關賀卡</b>
              </>
            )}
          </div>
          <button onClick={() => setSheet(null)} className="mt-4 w-full rounded-full bg-amber-500 py-3 font-extrabold text-slate-900 active:scale-95">
            關閉
          </button>
        </Sheet>
      )}

      {sheet === "card" && (
        <Sheet title="通關賀卡" onClose={() => setSheet(null)}>
          <div className="relative mt-3 overflow-hidden rounded-2xl border-4 border-double border-amber-400 bg-gradient-to-b from-amber-50 to-white p-4 text-center">
            <p className="text-sm font-bold tracking-[0.3em] text-amber-700">慈濟島</p>
            <p className="mt-1 text-2xl font-extrabold text-red-700">闖關成功</p>
            <svg viewBox="-36 -80 72 84" className="mx-auto mt-2 h-32" aria-hidden="true">
              <Avatar look={{ ...look, accessory: "medal" }} />
            </svg>
            <div className="mt-2 flex justify-center gap-2">
              {STAGES.map((s) => (
                <Stamp key={s.id} place={s.place} size={52} />
              ))}
            </div>
            <p className="mt-3 text-sm leading-relaxed font-bold text-slate-700">恭喜你走完慈濟島三個關卡，把滿滿的福氣帶回家！</p>
            <p className="mt-2 text-xs text-slate-500">{new Date().toLocaleDateString("zh-TW")}</p>
          </div>
          <p className="mt-3 text-center text-sm text-slate-600">可以截圖留念喔！也解鎖了配件「通關金牌」。</p>
          <button onClick={() => setSheet(null)} className="mt-4 w-full rounded-full bg-amber-500 py-3 font-extrabold text-slate-900 active:scale-95">
            太好了
          </button>
        </Sheet>
      )}

      {sheet === "closet" && (
        <Closet
          look={look}
          isUnlocked={isUnlocked}
          onClose={() => setSheet(null)}
          onDone={(next) => {
            setPickedLook(next);
            writePref(LOOK_KEY, JSON.stringify(next));
            setSheet(null);
          }}
        />
      )}

      {sheet === "color" && (
        <ColorModeModal
          mode={colorMode}
          onChange={(mode) => {
            setPickedMode(mode);
            writePref(COLOR_MODE_KEY, mode);
          }}
          onClose={() => setSheet(null)}
        />
      )}

      {celebrateStage >= 0 && (
        <Sheet title="過關囉！" onClose={finishCelebration}>
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="stamp-slam">
              <Stamp place={STAGES[celebrateStage].place} size={110} />
            </div>
            <p className="mt-4 text-lg font-extrabold text-slate-800">得到「{STAGES[celebrateStage].place}」印章！</p>
            <p className="mt-1 text-sm text-slate-600">
              解鎖：<b>{STAGES[celebrateStage].reward}</b>（到「換衣服」試穿）
            </p>
            <p className="mt-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-700">
              {open > STAGES.length
                ? "印章集滿了！山頂大門打開了，快去心願大樹領通關賀卡！"
                : `再 ${STAGES.length - stamps.length} 個印章，就能上山頂！`}
            </p>
          </div>
          <button
            onClick={() => {
              finishCelebration();
              play(sound.click);
            }}
            className="mt-5 w-full rounded-full bg-amber-500 py-3 font-extrabold text-slate-900 active:scale-95"
          >
            太好了
          </button>
        </Sheet>
      )}

      {guideNow && guideNow.length > 0 && !sheet && prompt === null && celebrateStage < 0 && (
        <Dialogue key={guideNow.join("|")} lines={guideNow} onDone={closeGuide} />
      )}
    </div>
  );
}
