"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import {
  ACCESSORIES,
  Avatar,
  BOY_HAIRS,
  GIRL_HAIRS,
  HAIRS,
  HAIR_COLORS,
  OUTFITS,
  SKINS,
  SLOTS,
  parseLook,
  toggleAccessory,
  type AccessoryId,
  type Look,
  type OutfitId,
} from "./Avatar";
import ColorModeModal from "./ColorModeModal";
import { FriendsBar, OtherPlayersLayer, usePresence } from "./OtherPlayers";
import type { ColorMode } from "./icons";
import {
  AbodeLights,
  BRIDGE,
  GIVING,
  GivingBox,
  Bag,
  Boat,
  Clouds,
  Critters,
  DayLight,
  Fx,
  GUIDE_TAG,
  HOSPITAL,
  ISLAND_MID,
  ISLAND_PATH,
  IslandBackground,
  LAND_TURN,
  LanternFlare,
  MAP_CHAR_H,
  MAP_CHAR_SCALE,
  MAP_H,
  MAP_W,
  PLACES,
  Petals,
  QuestArt,
  QuestItem,
  RIVER,
  RoleTag,
  TRUNK,
  Target,
  VILLAGERS,
  Villagers,
  at,
  buildingView,
  dayPhase,
  footprints,
  fromView,
  nudge,
  roadLines,
  toView,
  viewBoxOf,
  viewSize,
  type DayPhase,
  type FxKind,
  type Point,
  type QuestThing,
  type Box,
  type RoleTagStyle,
  type VillagerTopic,
} from "./islandArt";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon, TrophyIcon } from "./uiIcons";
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
  resetIsland,
  unseenStamps,
  type StampId,
} from "../lib/island";
import { syncBoard, type IslandBoard } from "../lib/board";
import { NAME_MAX, isGoodName, nameProblem, tidyName } from "../lib/names";
import { randomNick } from "../lib/presence";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import {
  CANE_AT,
  GLASSES_AT,
  KITE_DOWN,
  KITE_IN_TREE,
  KITE_SHAKES,
  KITE_TREE,
  LITTER_AT,
  LITTER_GOAL,
  QUESTS,
  VISITS,
  finishQuest,
  litterCount,
  parseActive,
  questById,
  questStep,
  readActiveText,
  readDone,
  readyToHand,
  saveActive,
  type ActiveQuest,
  type QuestId,
} from "../lib/quests";
import {
  BAG_POINTS,
  QUEST_POINTS,
  STAMP_POINTS,
  buyItem,
  givePoints,
  readEarned,
  readGiven,
  readOwned,
  readPoints,
  subscribePoints,
  type ItemKey,
} from "../lib/points";
import { sound } from "../lib/sound";

const START = TRUNK[0];
/** Where to stand to go in: just in front of each building's door. */
const DOORS: Point[] = PLACES.map((p) => ({ x: p.at.x, y: p.at.y + 12 }));
const SUMMIT = STAGES.length;
const HOSPITAL_DOOR: Point = { x: HOSPITAL.x, y: HOSPITAL.y + 12 };
/** North of this line is closed until every stamp is in. */

/** Where to stand to use the 功德箱. */
const GIVING_SPOT: Point = { x: GIVING.x + 2, y: GIVING.y + 10 };
const GIVE_AMOUNTS = [10, 30, 50, 100];

const BRIDGE_N: Point = { x: 250, y: 566 };
const BRIDGE_S: Point = { x: 250, y: 614 };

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
const inRiver = (p: Point) => Math.abs(p.y - riverY(p.x)) < 10 && Math.hypot(p.x - BRIDGE.x, p.y - BRIDGE.y) > 22;
/** For keyboard walking: keeps the feet off the water's edge too. */
const byRiver = (p: Point) => Math.abs(p.y - riverY(p.x)) < 15 && Math.hypot(p.x - BRIDGE.x, p.y - BRIDGE.y) > 22;

const BAGS: Point[] = [
  { x: 74, y: 530 },
  { x: 444, y: 612 },
  { x: 110, y: 262 },
  { x: 330, y: 196 },
  { x: 160, y: 938 },
];

const NPC: Point = { x: 196, y: 912 };
/** The tag under the player's own feet, with the name they picked. */
const youTag = (nick: string): RoleTagStyle => ({ text: nick || "你", bg: "var(--tc-coral)", fg: "#ffffff" });
const GIVING_TAG: RoleTagStyle = { text: "功德箱", bg: "var(--tc-coral)", fg: "#ffffff" };
const SPEED = 130;

const LOOK_KEY = "island:look";
/** Where the player stood, this visit. ("2": the compact island; older spots are on another map.) */
const POS_KEY = "island:pos2";
const INTRO_KEY = "island:intro";
const NICK_KEY = "island:nick";
/** Set once the player has been through 設定角色 (or skipped it). */
const SETUP_KEY = "island:setup";

// Colours for the 懶人包-style UI; they follow the colour mode (see app/theme.css).
const NAVY = "var(--tc-blue)";
const CORAL = "var(--tc-coral)";
const INK = "var(--tc-line)";
/** Board and writing colours of a place sign (.hd-sign). */
const signColor = (bg: string, fg: string) => ({ "--sign-bg": bg, "--sign-fg": fg }) as CSSProperties;
const SIGN_PINK = signColor("var(--tc-pink-card)", "var(--tc-blue)");
const SIGN_CREAM = signColor("var(--tc-cream-card)", "var(--tc-blue)");
const SIGN_BLUE = signColor("var(--tc-blue)", "#ffffff");
/** The 懶人包's pink / cream / blue boards, one per place sign in STAGES order, then 靜思精舍. */
const SIGN_STYLES = [SIGN_PINK, SIGN_CREAM, SIGN_BLUE, SIGN_CREAM, SIGN_PINK, SIGN_BLUE, signColor("var(--tc-coral)", "#ffffff")];

/** True on the computer layout (Tailwind lg), where the map is a full-screen stage with a camera. */
const DESK_QUERY = "(min-width: 1024px)";
const isDesk = () => typeof window !== "undefined" && window.matchMedia(DESK_QUERY).matches;
function subscribeDesk(cb: () => void) {
  const mq = window.matchMedia(DESK_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
/** The time-of-day wash, as DayLight lays it on the map; repeated on the open sea around it. */
const SEA_TINT: Record<DayPhase, { fill: string; opacity: number } | null> = {
  morning: { fill: "#ffe2c2", opacity: 0.14 },
  day: null,
  dusk: { fill: "#f0a184", opacity: 0.16 },
  night: { fill: "#2f4b6e", opacity: 0.24 },
};
/** How wide the side panel is on a computer, with its margins; the map centres in what is left. */
const PANEL_OPEN = "384px";
const PANEL_SHUT = "76px";
/** The same, in pixels, for the camera: it centres the character in the room left of the panel. */
const PANEL_OPEN_PX = 384;
const PANEL_SHUT_PX = 76;
/** The camera lets a little open sea show past either end of the island, in pixels. */
const CAM_PAD = 48;
/**
 * On a phone the map is drawn a little wider than the screen, showing this
 * many map units across, so signs and people stay readable; it slides
 * sideways to follow the player.
 */
const PHONE_VIEW_W = 420;

/** Keyboard walking: arrow keys or WASD. */
const MOVE_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};
/** How close counts as "at the door" or "next to someone" for Enter and E. */
const DOOR_REACH = 26;
const TALK_REACH = 56;

type Need = StampId | "bags" | "card" | `quest:${QuestId}`;
/** Where a walk ends: a stage door, the hospital, the 功德箱, an errand item to pick up, or a villager to hand something to. */
type Stop = number | "hospital" | "giving" | { pick: string } | { give: number } | null;
const LITTER_KINDS: QuestThing[] = ["can", "paper", "bottle"];
/** The 環保站 stop, where collected litter goes. */
const RECYCLE_STOP = STAGES.findIndex((s) => s.id === "recycle");
const accessoryName = (id: AccessoryId) => ACCESSORIES.find((a) => a.id === id)?.name ?? "";

// What unlocks each special item.
const LOCKED_OUTFITS: Partial<Record<OutfitId, Need>> = { tang: "blocks", apron: "kitchen" };
const LOCKED_ACCESSORIES: Partial<Record<AccessoryId, Need>> = {
  lantern: "match",
  ecobag: "recycle",
  bamboo: "bamboo",
  backpack: "relief",
  balloon: "bags",
  medal: "card",
  ...(Object.fromEntries(QUESTS.map((q) => [q.reward, `quest:${q.id}`])) as Partial<Record<AccessoryId, Need>>),
};
const UNLOCK_TEXT: Record<Need, string> = {
  ...(Object.fromEntries(STAGES.map((s) => [s.id, `${s.place}過關`])) as Record<StampId, string>),
  bags: `找齊 ${BAG_COUNT} 個福袋`,
  card: "領到通關賀卡",
  ...(Object.fromEntries(QUESTS.map((q) => [`quest:${q.id}`, q.title])) as Record<`quest:${QuestId}`, string>),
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

// ---------------------------------------------------------------- small UI

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M5.2 7.2V5.3c.1-1.7 1.2-2.8 2.8-2.8s2.7 1.2 2.8 2.9v1.8" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M3.2 7.4c3.2-.4 6.4-.3 9.6 0 .3 2.3.3 4.6 0 6.9-3.2.4-6.4.3-9.6 0-.3-2.3-.3-4.6 0-6.9z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx="8" cy="10.8" r="1.1" fill="#ffffff" />
    </svg>
  );
}

function Stamp({ place, size = 64, faded = false }: { place: string; size?: number; faded?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center text-center leading-tight font-bold ${faded ? "hd-stamp-empty" : "hd-stamp rotate-[-8deg]"}`}
      style={{ width: size, height: size, fontSize: Math.max(10, size / 5.6) }}
    >
      {place}
      <br />
      {faded ? "未蓋章" : "過關"}
    </span>
  );
}

// Buttons: a solid royal-blue pill, or a cream pill with blue writing.
const primaryBtn = "hd-btn block min-h-12 py-3 text-center text-[18px]";
const secondaryBtn = "hd-btn-2 block min-h-12 py-3 text-center text-[18px]";
/** A cream 懶人包 card inside a sheet. */
const cardBox = "hd-card";
/** A pink 懶人包 card inside a sheet. */
const noteBox = "hd-note";

/** A small coral title pill with a wavy line after it, for sections in a sheet. */
function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2.5">
      <span className="hd-pill text-[15px]">{children}</span>
      <span className="hd-rule flex-1 translate-y-0.5" aria-hidden="true" />
    </p>
  );
}

/** A drawn asterisk sparkle, as on the 懶人包 sheets. */
function Sparkle({ className, color = CORAL }: { className?: string; color?: string }) {
  return (
    <svg viewBox="-10 -10 20 20" className={className} aria-hidden="true">
      <path
        d="M0.4 -8.8L-0.3 8.6M-8.6 0.6L8.8 -0.4M-6.2 -5.9L6.4 6.1M-5.8 6.3L6.1 -6"
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** A loose coral hand line with a little loop, as under the 懶人包 titles. */
function TitleRule({ className = "mx-auto mt-1 w-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 12" className={`block h-3 ${className}`} aria-hidden="true">
      <path
        d="M4 8.5C30 6.5 58 5.2 80 4.6c-10 2.4-14 4.6-7 5.2 9 .5 30-2.6 50-3.8 12-.7 22-1.2 33-1.4"
        fill="none"
        stroke={INK}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The 懶人包's loose coral hand line that wanders down a card's right edge and
 * along its bottom. Put it in a `relative` card; it stretches to fit.
 */
function EdgeLine() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <path
        d="M95.5 6c-2.5 9 2.6 15-.4 24s2.8 17 .2 27-2.9 16 .4 24c1.5 4-.4 9.5-4.8 10.2-5 .8-9-2.6-14-1.6s-8.5 3.4-14 2.8-9-3.5-15-3.1-10 3.6-16 3.4-9.5-2.6-14-2"
        fill="none"
        stroke={INK}
        strokeWidth={1.7}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The little point under a speech bubble, aimed at whoever is talking; it covers the bubble's edge there. */
function BubbleTail({ left, top }: { left: string; top: string }) {
  return (
    <svg
      viewBox="0 0 16 12"
      className="ui-tail pointer-events-none absolute z-10 h-3 w-4 -translate-x-1/2 -translate-y-[7px]"
      style={{ left, top }}
      aria-hidden="true"
    >
      <path d="M0.5 0.5H15.5L8.6 11.2Z" fill="#ffffff" />
    </svg>
  );
}

/** Sheets open right now, newest last; Esc closes only the top one. */
const openSheets: object[] = [];
const isTyping = (t: EventTarget | null) => t instanceof Element && !!t.closest('input,textarea,select,[contenteditable="true"]');

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  // Take focus when opening (so keys go to the sheet), give it back on close.
  useEffect(() => {
    const me = {};
    openSheets.push(me);
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    box.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openSheets[openSheets.length - 1] !== me) return;
      e.preventDefault();
      closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openSheets.splice(openSheets.indexOf(me), 1);
      if (before && before !== document.body && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="hd-font ui-fade fixed inset-0 z-50 flex items-end justify-center bg-[#303c44]/30 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="hd-sheet hd-sheet-bottom sheet-in relative max-h-[92dvh] w-full max-w-sm overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-(--hd-text) outline-none sm:pb-5 lg:max-h-[88dvh] lg:max-w-[480px]"
      >
        {/* The 懶人包 title: a tilted coral pill with a tail, an asterisk on the right. */}
        <div className="flex items-start justify-between gap-2 pl-0.5">
          <h2 className="hd-pill text-[22px]">{title}</h2>
          <Sparkle className="mt-0.5 mr-1 h-4 w-4 shrink-0" />
        </div>
        {children}
      </div>
    </div>
  );
}

function OptionButton({
  selected,
  locked,
  note,
  onClick,
  children,
}: {
  selected: boolean;
  locked?: string;
  /** A small line under the name, e.g. the price of something not bought yet. */
  note?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={!!locked}
      onClick={onClick}
      className={`relative flex min-h-11 flex-col items-center justify-center px-1.5 py-1.5 text-[15px] ${
        locked ? "hd-dashed text-(--hd-text)/55" : selected ? "hd-picked hd-press" : "hd-option hd-press text-(--hd-navy)"
      }`}
    >
      {locked && <LockIcon className="absolute top-1.5 left-2 h-3 w-3" />}
      <span className="flex items-center gap-1.5">{children}</span>
      {locked && <span className="text-[10.5px] leading-tight">{locked}</span>}
      {!locked && note && <span className={`text-[11.5px] leading-tight ${selected ? "text-white/90" : "text-(--hd-coral-text)"}`}>{note}</span>}
    </button>
  );
}

const Swatch = ({ color }: { color: string }) => (
  <span className="hd-swatch inline-block h-4 w-4 shrink-0" style={{ background: color }} />
);

/** Something in the closet that costs 福氣點. */
interface ShopItem {
  key: ItemKey;
  name: string;
  price: number;
}

/** A small 福 coin: a coral disc with white writing. */
function FuCoin({ className = "h-5 w-5 text-[10px]" }: { className?: string }) {
  return (
    <span
      className={`hd-coin flex shrink-0 items-center justify-center leading-none font-bold ${className}`}
      aria-hidden="true"
    >
      福
    </span>
  );
}

function PointsPill({ points, className = "" }: { points: number; className?: string }) {
  return (
    <span
      className={`hd-chip flex h-8 items-center gap-1.5 pr-3 pl-1.5 text-[14px] tabular-nums ${className}`}
      style={{ color: NAVY }}
    >
      <FuCoin />
      {points} 點
    </span>
  );
}

const CLOSET_TABS = ["衣服", "髮型", "帽子", "配件", "膚色"] as const;
type ClosetTab = (typeof CLOSET_TABS)[number];

function Closet({
  look,
  isUnlocked,
  points,
  owned,
  nick,
  first,
  onBuy,
  onDone,
  onClose,
}: {
  look: Look;
  nick: string;
  /** Shown on the first visit, before anything else. */
  first: boolean;
  isUnlocked: (need: Need | undefined) => boolean;
  points: number;
  owned: ItemKey[];
  onBuy: (item: ShopItem) => void;
  onDone: (look: Look, nick: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(look);
  const [name, setName] = useState(nick);
  const [nameError, setNameError] = useState<string | null>(null);
  const [tab, setTab] = useState<ClosetTab>("衣服");
  const nameBox = useRef<HTMLInputElement>(null);
  const done = () => {
    const problem = nameProblem(name);
    if (problem) {
      setNameError(problem);
      nameBox.current?.focus();
      return;
    }
    onDone(draft, tidyName(name));
  };
  const set = (patch: Partial<Look>) => setDraft((d) => ({ ...d, ...patch }));
  const lockText = (need: Need | undefined) => (need && !isUnlocked(need) ? UNLOCK_TEXT[need] : undefined);
  /** The price line for an item not bought yet; tapping it still tries it on. */
  const priceNote = (key: ItemKey, price: number | undefined) => {
    if (!price || owned.includes(key)) return undefined;
    return points >= price ? `${price} 點` : `${price} 點・還差 ${price - points}`;
  };
  const outfitNow = OUTFITS.find((o) => o.id === draft.outfit);
  const toBuy: ShopItem[] = [
    outfitNow?.price ? { key: `outfit:${outfitNow.id}` as ItemKey, name: outfitNow.name, price: outfitNow.price } : null,
    ...draft.accessories.map((id) => {
      const a = ACCESSORIES.find((x) => x.id === id);
      return a?.price ? { key: `accessory:${a.id}` as ItemKey, name: a.name, price: a.price } : null;
    }),
  ].filter((x): x is ShopItem => x !== null && !owned.includes(x.key));
  const section = (title: string, children: ReactNode, cols: 2 | 3 = 3) => (
    <div className="mt-4">
      <SectionLabel>{title}</SectionLabel>
      <div className={`grid gap-2 ${cols === 2 ? "grid-cols-2 min-[380px]:grid-cols-3" : "grid-cols-3"}`}>{children}</div>
    </div>
  );
  return (
    <Sheet title={first ? "設定我的角色" : "換衣服"} onClose={onClose}>
      <div className="mt-3">
        <label htmlFor="island-name" className="text-[15px] text-(--hd-navy)">我的名字</label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="island-name"
            ref={nameBox}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(null);
            }}
            onBlur={() => setNameError(nameProblem(name))}
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={!!nameError}
            aria-describedby="island-name-note"
            className="hd-option min-h-11 min-w-0 flex-1 px-4 text-[17px] text-(--hd-navy) select-text"
          />
          <button
            type="button"
            onClick={() => {
              setName(randomNick());
              setNameError(null);
            }}
            className="hd-btn-2 min-h-11 shrink-0 px-4 text-[15px]"
          >
            幫我取
          </button>
        </div>
        <p id="island-name-note" role={nameError ? "alert" : undefined} className={`mt-1.5 text-xs leading-relaxed ${nameError ? "text-(--hd-coral-text)" : "text-(--hd-text)/75"}`}>
          {nameError ?? `最多 ${NAME_MAX} 個字。島上的朋友和排行榜都看得到，請用暱稱，不要放真實姓名或電話。`}
        </p>
      </div>
      <div className="sticky -top-5 z-10 -mx-1 mt-3 bg-white pt-1 pb-1.5">
      <div className="hd-note relative flex h-36 items-end justify-center overflow-hidden pb-2 min-[380px]:h-44">
        <Sparkle className="absolute top-4 left-5 h-3.5 w-3.5" />
        <Sparkle className="absolute top-9 left-10 h-2.5 w-2.5" />
        <span className="absolute bottom-2 left-1/2 h-3 w-28 -translate-x-1/2 rounded-[50%] bg-(--tc-pink)/45" aria-hidden="true" />
        <svg viewBox="-36 -78 72 82" className="relative h-full" aria-label="現在的樣子" role="img">
          <Avatar look={draft} />
        </svg>
        <PointsPill points={points} className="absolute top-2 right-3" />
      </div>
        <div className="mt-2 grid grid-cols-5 gap-1" role="group" aria-label="要換哪裡">
          {CLOSET_TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-11 text-[15px] ${tab === t ? "hd-picked" : "hd-option text-(--hd-navy)"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      {tab === "衣服" && <p className="mt-2 text-center text-xs leading-relaxed text-(--hd-text)/75">標著點數的衣服，用福氣點換了就一直可以穿。玩遊戲、蓋章、幫忙、撿福袋都會拿到福氣點。</p>}
      {tab === "衣服" && section(
        "衣服",
        OUTFITS.map((o) => (
          <OptionButton
            key={o.id}
            selected={draft.outfit === o.id}
            locked={lockText(LOCKED_OUTFITS[o.id])}
            note={priceNote(`outfit:${o.id}`, o.price)}
            onClick={() => set({ outfit: o.id })}
          >
            <Swatch color={o.vest ?? o.top} />
            {o.name}
          </OptionButton>
        )),
        2
      )}
      {tab === "髮型" &&
        [
          { title: "短髮系列", ids: BOY_HAIRS },
          { title: "長髮系列", ids: GIRL_HAIRS },
        ].map((group) => (
          <div key={group.title}>
            {section(
              group.title,
              HAIRS.filter((h) => group.ids.includes(h.id)).map((h) => (
                <OptionButton key={h.id} selected={draft.hair === h.id} onClick={() => set({ hair: h.id })}>
                  {h.name}
                </OptionButton>
              ))
            )}
          </div>
        ))}
      {tab === "髮型" && section(
        "髮色",
        HAIR_COLORS.map((h) => (
          <OptionButton key={h.color} selected={draft.hairColor === h.color} onClick={() => set({ hairColor: h.color })}>
            <Swatch color={h.color} />
            {h.name}
          </OptionButton>
        ))
      )}
      {tab === "膚色" && section(
        "膚色",
        SKINS.map((s) => (
          <OptionButton key={s.color} selected={draft.skin === s.color} onClick={() => set({ skin: s.color })}>
            <Swatch color={s.color} />
            {s.name}
          </OptionButton>
        ))
      )}
      {(tab === "帽子" || tab === "配件") && <p className="mt-3 text-center text-xs leading-relaxed text-(--hd-text)/75">配件可以一起戴：帽子、眼鏡、圍巾、背包都能同時穿，兩隻手各拿一樣。再點一下就拿下來。</p>}
      {SLOTS.filter((slot) => tab === (slot.id === "head" ? "帽子" : "配件")).map((slot) => (
        <div key={slot.id}>{section(
          slot.max > 1 ? `${slot.name}（最多 ${slot.max} 樣）` : slot.name,
          slot.items.map((id) => {
            const a = ACCESSORIES.find((x) => x.id === id)!;
            return (
              <OptionButton
                key={id}
                selected={draft.accessories.includes(id)}
                locked={lockText(LOCKED_ACCESSORIES[id])}
                note={priceNote(`accessory:${id}`, a.price)}
                onClick={() => set({ accessories: toggleAccessory(draft.accessories, id) })}
              >
                {a.name}
              </OptionButton>
            );
          })
        )}</div>
      ))}
      {(tab === "帽子" || tab === "配件") && draft.accessories.length > 0 && (
        <button type="button" onClick={() => set({ accessories: [] })} className={`${secondaryBtn} mt-3 w-full`}>
          配件全部拿下來
        </button>
      )}
      <div className="sticky bottom-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] -mx-1 mt-5 bg-white px-1 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:-bottom-5 sm:pb-5">

        {toBuy.map((item) => (
          <div key={item.key} className={`mb-2 flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-4 text-[15px] ${noteBox}`}>
            <span className="min-w-0 leading-tight text-(--hd-navy)">
              {item.name}
              <span className="ml-1.5 whitespace-nowrap text-(--hd-coral-text) tabular-nums">{item.price} 點</span>
            </span>
            {points >= item.price ? (
              <button
                type="button"
                onClick={() => onBuy(item)}
                className="hd-btn min-h-10 shrink-0 px-5 py-2 text-[15px]"
              >
                換取
              </button>
            ) : (
              <span className="shrink-0 px-2 text-xs text-(--hd-coral-text) tabular-nums">還差 {item.price - points} 點</span>
            )}
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onClose} className={secondaryBtn}>
            {first ? "先逛逛" : "取消"}
          </button>
          <button
            onClick={done}
            disabled={toBuy.length > 0}
            className={primaryBtn}
          >
            {toBuy.length > 0 ? "換取後才能穿" : first ? "出發" : "完成"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

/** 島上排行榜, by 福氣點 earned. Saves the player's own row as it opens. */
function BoardSheet({ nick, look, earned, onRename, onClose }: { nick: string; look: Look; earned: number; onRename: () => void; onClose: () => void }) {
  const [board, setBoard] = useState<IslandBoard | "error" | null>(null);
  useEffect(() => {
    let gone = false;
    syncBoard(nick, look, earned)
      .then((b) => !gone && setBoard(b))
      .catch(() => !gone && setBoard("error"));
    return () => {
      gone = true;
    };
  }, [nick, look, earned]);
  return (
    <Sheet title="排行榜" onClose={onClose}>
      <div className={`mt-4 flex items-center gap-3 p-3.5 ${noteBox}`}>
        <svg viewBox="-22 -72 44 46" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
          <Avatar look={look} />
        </svg>
        <div className="min-w-0 flex-1 leading-snug">
          <p className="truncate text-[17px] text-(--hd-navy)">{nick}</p>
          <p className="text-sm text-(--hd-text)/75 tabular-nums">
            {board && board !== "error" && board.mine ? `第 ${board.mine.place} 名，` : ""}累積 {earned} 福氣點
          </p>
        </div>
        <button type="button" onClick={onRename} className="hd-btn-2 min-h-10 shrink-0 px-3.5 text-sm">改名字</button>
      </div>
      {board === null ? (
        <p className="py-8 text-center text-sm text-(--hd-text)/75" role="status">讀取中</p>
      ) : board === "error" ? (
        <p className="py-8 text-center text-sm text-(--hd-text)/75" role="alert">現在連不上排行榜，等一下再打開看看。</p>
      ) : board.rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-(--hd-text)/75">還沒有人上榜。去玩一局、撿個福袋，就是第一名。</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {board.rows.map((r) => (
            <li key={r.place} className={`flex items-center gap-2.5 py-1.5 pr-4 pl-2.5 ${r.mine ? "hd-note" : "hd-card"}`}>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] tabular-nums ${r.place <= 3 ? "bg-(--tc-coral) text-white" : "text-(--hd-navy)"}`}
              >
                {r.place}
              </span>
              <svg viewBox="-22 -72 44 46" className="h-10 w-10 shrink-0" aria-hidden="true">
                <Avatar look={r.look} />
              </svg>
              <span className="min-w-0 flex-1 truncate text-[16px] text-(--hd-navy)">
                {r.nick}
                {r.mine && <span className="ml-1 text-xs text-(--hd-coral-text)">你</span>}
              </span>
              <span className="shrink-0 text-[15px] text-(--hd-navy) tabular-nums">{r.points} 點</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-center text-xs leading-relaxed text-(--hd-text)/75">依照累積拿到的福氣點排名，換衣服或放進功德箱都不會扣名次。</p>
      <button onClick={onClose} className={`mt-4 w-full ${primaryBtn}`}>關閉</button>
    </Sheet>
  );
}

/** The 功德箱: gives 福氣點, never money. */
function GivingSheet({ points, given, onGive, onClose }: { points: number; given: number; onGive: (n: number) => void; onClose: () => void }) {
  const [thanked, setThanked] = useState(0);
  return (
    <Sheet title="功德箱" onClose={onClose}>
      <div className={`mt-4 flex flex-col items-center p-4 text-center ${noteBox}`}>
        <svg viewBox="-22 -34 44 38" className="h-28" aria-hidden="true">
          <GivingBox />
        </svg>
        <p className="hd-hand mt-2 text-[20px] text-(--hd-navy)" role="status">
          {thanked ? `感恩你，放進了 ${thanked} 點` : "把福氣點分享出去"}
        </p>
        <p className="mt-1 text-sm text-(--hd-text)/75 tabular-nums">你一共放了 {given} 點，手上還有 {points} 點</p>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {GIVE_AMOUNTS.map((n) => (
          <button
            key={n}
            type="button"
            disabled={points < n}
            onClick={() => {
              onGive(n);
              setThanked(n);
            }}
            className="hd-btn min-h-12 text-[16px] tabular-nums disabled:opacity-40"
          >
            {n} 點
          </button>
        ))}
      </div>
      {points < GIVE_AMOUNTS[0] && <p className="mt-2 text-center text-sm text-(--hd-coral-text)">福氣點還不夠，去玩一局或幫個忙再來。</p>}
      <p className="mt-3 text-center text-xs leading-relaxed text-(--hd-text)/75">這是遊戲裡的福氣點，不是真的捐款，也不會收錢。</p>
      <button onClick={onClose} className={`mt-4 w-full ${secondaryBtn}`}>關閉</button>
    </Sheet>
  );
}

const GUIDE_LOOK: Look = { outfit: "volunteer", hair: "short", hairColor: "#303c44", skin: "#eec29d", accessories: ["lantern"] };

/** Everyday clothes a new player may start in: free, not locked, and not a uniform the island's volunteers wear. */
const STARTER_OUTFITS: OutfitId[] = ["festive", "tee", "sport", "sweater", "overalls", "raincoat", "puffer"];
/** A random free look for a first visit. Only call from effects and events. */
function starterLook(): Look {
  const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
  return {
    outfit: any(STARTER_OUTFITS.filter((id) => OUTFITS.some((o) => o.id === id && !o.price))),
    // About half boys, half girls.
    hair: any(Math.random() < 0.5 ? BOY_HAIRS : GIRL_HAIRS),
    hairColor: any(HAIR_COLORS).color,
    skin: any(SKINS).color,
    accessories: [],
  };
}

/** A role tag as a small chip in a sheet or bubble, with where they help out. */
function RoleChip({ tag, place }: { tag: RoleTagStyle; place?: string }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="isle-role-chip" style={{ background: tag.bg, color: tag.fg }}>
        {tag.text}
      </span>
      {place && <span className="text-xs text-(--hd-text)/70">{place}</span>}
    </span>
  );
}

/** Picks one at random; only call from events, timers and effects. */
function pick<T>(list: T[], not?: T): T {
  const pool = list.length > 1 && not !== undefined ? list.filter((x) => x !== not) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Re-reads the clock every minute, so the island follows the time of day. */
function subscribeMinute(cb: () => void) {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
}
const readPhase = () => dayPhase(new Date().getHours());

const GREETINGS: Record<DayPhase, string[]> = {
  morning: ["早安！一早就來島上走走啦。", "早上空氣好好，慢慢逛。"],
  day: ["你好呀，今天也來玩啦。", "太陽很大，記得多喝水。"],
  dusk: ["太陽快下山了，海邊很漂亮。", "傍晚的風涼涼的，很舒服。"],
  night: ["這麼晚還來，路上的燈都亮著，慢慢走。", "晚上的島很安靜，可以聽到海浪聲。"],
};

const GUIDE_TIPS = [
  "點點看樹、花、海和小船，常常會有小驚喜。",
  "路上散步的志工，點一下可以跟他們聊兩句。",
  "過關拿到的新衣服和配件，在「換衣服」裡可以穿上。",
  "玩遊戲、蓋章、幫忙、撿福袋都會拿到福氣點，可以在「換衣服」換新衣服。",
  "功德箱在物資倉庫旁的路口，可以把福氣點分享出去。",
  "想看誰的福氣點最多，可以打開「排行榜」。",
  "看不清楚顏色的話，可以到「色彩模式」換一換。",
  "不知道要去哪裡，點地上的招牌就會走到門口。",
  "頭上有小對話框的人，可能需要幫忙，點點看。",
];

const GUIDE_CHAT = [
  "我最喜歡站在這裡看船進港。",
  "剛剛有隻蝴蝶停在我肩膀上，好可愛。",
  "島上的人都很熱心，有事可以問問大家。",
  "新年快樂！今年也一起加油。",
  "走累了就停一下，不用趕。",
];

// ---------------------------------------------------------------- finding the way
// Tap-walking plans a route on a coarse grid over the land: around houses,
// over the river only on the bridge, and along the paths where it can. The
// grid is worked out once per view; a route only when someone taps.

/** Grid cell size, in map units. */
const CELL = 6;
/** Walking on grass costs this much more than walking on a path. */
const GRASS_COST = 2.4;

interface WalkGrid {
  land: boolean;
  cols: number;
  rows: number;
  /** 1 where someone may stand. */
  free: Uint8Array;
  /** Cost of crossing each cell. */
  cost: Float32Array;
}

const insideBox = (p: Point, b: Box, pad = 0) => p.x > b.x0 - pad && p.x < b.x1 + pad && p.y > b.y0 - pad && p.y < b.y1 + pad;

function segDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

function buildGrid(land: boolean, onLand: (p: Point) => boolean): WalkGrid {
  const cols = Math.ceil(MAP_W / CELL);
  const rows = Math.ceil(MAP_H / CELL);
  const free = new Uint8Array(cols * rows);
  const cost = new Float32Array(cols * rows);
  const boxes = footprints(land);
  const roads = roadLines(land);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = { x: (c + 0.5) * CELL, y: (r + 0.5) * CELL };
      const ok =
        p.x >= 6 && p.x <= MAP_W - 6 && p.y >= 6 && p.y <= MAP_H - 6 && !byRiver(p) && !boxes.some((b) => insideBox(p, b, 2)) && onLand(p);
      if (!ok) continue;
      free[r * cols + c] = 1;
      let road = false;
      for (const line of roads) {
        for (let i = 1; i < line.length && !road; i++) road = segDist(p, line[i - 1], line[i]) < 6.5;
        if (road) break;
      }
      cost[r * cols + c] = road ? 1 : GRASS_COST;
    }
  }
  return { land, cols, rows, free, cost };
}

const cellOf = (g: WalkGrid, p: Point) => {
  const c = Math.min(g.cols - 1, Math.max(0, Math.floor(p.x / CELL)));
  const r = Math.min(g.rows - 1, Math.max(0, Math.floor(p.y / CELL)));
  return r * g.cols + c;
};
const centreOf = (g: WalkGrid, i: number): Point => ({ x: ((i % g.cols) + 0.5) * CELL, y: (Math.floor(i / g.cols) + 0.5) * CELL });

/** The free cell nearest p, searching outward up to `reach` cells; -1 if none. */
function nearestFree(g: WalkGrid, p: Point, reach = 40): number {
  const c0 = Math.floor(p.x / CELL);
  const r0 = Math.floor(p.y / CELL);
  let best = -1;
  let bestD = Infinity;
  for (let k = 0; k <= reach && best < 0; k++) {
    for (let r = r0 - k; r <= r0 + k; r++) {
      for (let c = c0 - k; c <= c0 + k; c++) {
        if (Math.max(Math.abs(r - r0), Math.abs(c - c0)) !== k || r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
        const i = r * g.cols + c;
        if (!g.free[i]) continue;
        const q = centreOf(g, i);
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < bestD) [best, bestD] = [i, d];
      }
    }
  }
  return best;
}

/** What a straight walk from a to b costs on the grid; Infinity if it crosses anything. */
function lineCost(g: WalkGrid, a: Point, b: Point): number {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / (CELL / 3)));
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const i = cellOf(g, { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    if (!g.free[i]) return Infinity;
    if (k) sum += g.cost[i] * (len / n);
  }
  return sum;
}

/**
 * A walk from `from` to `to` around houses and over the bridge, as a few
 * straight legs. Ends at `to` if one can stand there, else at the nearest
 * spot one can reach. Null if there is no grid to plan on.
 */
function findRoute(g: WalkGrid, from: Point, to: Point, canStand: (p: Point) => boolean): Point[] | null {
  const start = g.free[cellOf(g, from)] ? cellOf(g, from) : nearestFree(g, from, 6);
  const wantEnd = canStand(to);
  const goal = g.free[cellOf(g, to)] ? cellOf(g, to) : nearestFree(g, to);
  if (start < 0 || goal < 0) return null;
  const goalP = centreOf(g, goal);
  const h = (i: number) => {
    const q = centreOf(g, i);
    const dx = Math.abs(q.x - goalP.x);
    const dy = Math.abs(q.y - goalP.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const n = g.cols * g.rows;
  const gs = new Float32Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const shut = new Uint8Array(n);
  // A small binary heap of [f, cell].
  const heap: [number, number][] = [];
  const push = (f: number, i: number) => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (heap[up][0] <= heap[k][0]) break;
      [heap[up], heap[k]] = [heap[k], heap[up]];
      k = up;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  gs[start] = 0;
  push(h(start), start);
  // If the goal can't be reached (cut off by water), stop at the closest cell that can.
  let closest = start;
  let closestH = h(start);
  while (heap.length) {
    const [, i] = pop();
    if (shut[i]) continue;
    shut[i] = 1;
    const hi = h(i);
    if (hi < closestH) [closest, closestH] = [i, hi];
    if (i === goal) break;
    const c = i % g.cols;
    const r = (i - c) / g.cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= g.rows || cc >= g.cols) continue;
        const j = rr * g.cols + cc;
        if (!g.free[j] || shut[j]) continue;
        // No cutting corners past a wall.
        if (dr && dc && (!g.free[r * g.cols + cc] || !g.free[rr * g.cols + c])) continue;
        const step = (dr && dc ? Math.SQRT2 : 1) * CELL * (g.cost[i] + g.cost[j]) * 0.5;
        const t = gs[i] + step;
        if (t < gs[j]) {
          gs[j] = t;
          prev[j] = i;
          push(t + h(j), j);
        }
      }
    }
  }
  const end = shut[goal] ? goal : closest;
  const cells: number[] = [];
  for (let i = end; i >= 0; i = prev[i]) cells.push(i);
  cells.reverse();
  const pts = cells.map((i) => centreOf(g, i));
  pts[0] = from;
  if (end === goal && wantEnd) pts.push(to);
  // Straighten: skip ahead wherever a straight leg costs no more than the steps it replaces.
  const cum = [0];
  for (let k = 1; k < pts.length; k++) {
    const leg = lineCost(g, pts[k - 1], pts[k]);
    cum.push(cum[k - 1] + (Number.isFinite(leg) ? leg : Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y) * GRASS_COST));
  }
  const out: Point[] = [];
  let a = 0;
  while (a < pts.length - 1) {
    let b = pts.length - 1;
    for (; b > a + 1; b--) if (lineCost(g, pts[a], pts[b]) <= cum[b] - cum[a] + 0.5) break;
    out.push(pts[b]);
    a = b;
  }
  return out;
}

function bagArea(p: Point): string {
  if (p.y < 300) return "上山的路邊";
  if (p.y < 440) return "山腳下";
  if (p.y < 600) return "河的北邊";
  if (p.y < 880) return "河的南邊";
  return "碼頭附近";
}

/**
 * The guide's lines, depending on how far the player has got. The first visit
 * is always the same intro; later chats mix a greeting, progress and a tip in
 * a different order each time.
 */
function guideLines(
  stamps: StampId[],
  card: boolean,
  first: boolean,
  extra?: { phase: DayPhase; missingBags: Point[] }
): string[] {
  const intro = [
    "歡迎來慈濟島！我是導覽的阿福。",
    `島上有 ${STAGES.length} 個地方可以玩，想先去哪裡都行。玩過關，就能在集章冊蓋一個章。`,
    "山上是靜思精舍，隨時都可以上去走走。每蓋一個章，上山路旁就會亮一盞燈；六盞燈都亮了，到精舍可以領通關賀卡。",
    `另外島上藏了 ${BAG_COUNT} 個福袋，看到就點一下。過關、找福袋，都能換到新衣服。`,
    "點地上就會走過去，點招牌會直接走到門口。",
  ];
  const left = STAGES.filter((s) => !stamps.includes(s.id));
  if (first) {
    if (left.length === 0) return [...intro, "章都蓋滿了！", "上山的六盞燈都亮了，去靜思精舍領賀卡吧。"];
    return [...intro, "旁邊就是物資倉庫和靜思堂，先去看看吧！"];
  }
  const phase = extra?.phase ?? "day";
  const missing = extra?.missingBags ?? [];
  let progress: string[];
  if (left.length === 0) {
    progress = card
      ? [pick(["六個地方都玩過了，真厲害！", "賀卡領到了吧？恭喜恭喜。", "全部過關了，再去哪裡玩都可以。"]), "想再看賀卡，隨時上山到精舍就好。"]
      : ["章都蓋滿了！", "上山的六盞燈都亮了，去靜思精舍領賀卡吧。"];
  } else {
    const next = pick(left);
    const count =
      stamps.length === 0
        ? "還沒蓋到章嗎？不急，先挑一個喜歡的玩。"
        : pick([`還差 ${left.length} 個章。`, `已經亮了 ${stamps.length} 盞燈，還有 ${left.length} 盞。`, `蓋了 ${stamps.length} 個章囉，繼續加油。`]);
    progress = [count, pick([`要不要去「${next.place}」看看？${next.game}${next.goal}就過關。`, `「${next.place}」的${next.game}，${next.goal}就能蓋章。`])];
  }
  const side = [pick(GUIDE_TIPS), pick(GUIDE_CHAT)];
  if (missing.length) {
    side.push(
      missing.length === 1
        ? `最後一個福袋，好像在${bagArea(missing[0])}。`
        : `福袋還有 ${missing.length} 個沒找到，聽說${bagArea(pick(missing))}有一個。`
    );
  }
  const extras = shuffle(side).slice(0, Math.random() < 0.5 ? 1 : 2);
  return [pick(GREETINGS[phase]), ...progress, ...extras];
}

/** What the strolling villagers say, by what they are busy with. */
const VILLAGER_LINES: Record<VillagerTopic, string[]> = {
  recycle: [
    "寶特瓶倒乾淨、壓扁，再拿來回收。",
    "紙箱攤平綁好，搬起來輕鬆多了。",
    "便當盒洗一洗再拿來就好。",
    "分類做好，後面整理的人就輕鬆了。",
    "要去環保站嗎？我剛從那邊過來。",
  ],
  kitchen: [
    "今天煮了一大鍋湯，等一下來喝。",
    "菜都是早上剛送來的，好新鮮。",
    "便當要趁熱送出去。",
    "切了一早上的菜，手好痠，哈哈。",
    "香積廚房很香吧？快開飯了。",
  ],
  relief: [
    "我剛剛幫忙搬了一箱物資！",
    "打包要把重的放下面，我學會了。",
    "新年快樂！我有拿到紅包喔。",
    "我的竹筒快存滿了。",
    "福袋好像藏在很遠的地方耶。",
  ],
  youth: [
    "功德箱就在旁邊，放一點福氣點也很好。",
    "我的辮子是早上自己編的。",
    "有空的時候，多陪長輩聊聊天。",
    "今天也一起加油。",
  ],
  care: [
    "等一下要去看看阿公有沒有好好吃飯。",
    "陪長輩散步，走慢一點就好。",
    "阿嬤很會講以前的故事喔。",
    "天氣涼，記得提醒長輩加件外套。",
  ],
  grandpa: [
    "每天走一走，精神比較好。",
    "竹林這邊很涼快。",
    "有空來陪我泡茶。",
    "我以前走路也很快喔。",
  ],
  bridge: [
    "過橋慢慢走，小心腳下。",
    "新年快樂，平安健康。",
    "河邊風大，記得多穿一件。",
    "年輕人走路好快喔。",
    "好久沒這麼熱鬧了。",
  ],
};
const VILLAGER_TIME: Record<DayPhase, string> = {
  morning: "早安，今天天氣不錯。",
  day: "中午了，吃飽了嗎？",
  dusk: "天快暗了，早點回家喔。",
  night: "天暗了，路上的燈都亮了。",
};

/** Small reactions for tapping things on the map. */
const TAP_LINES = {
  round: ["樹蔭下好涼。", "樹上好像有小鳥。", "葉子沙沙響。", "這棵樹長得真好。"],
  pine: ["松樹香香的。", "好高的樹。", "風吹過來，樹在點頭。"],
  palm: ["椰子樹好高。", "葉子像大扇子。", "在樹下乘涼正好。"],
  bamboo: ["竹子長得好直。", "風一吹，竹葉沙沙響。", "竹林裡好涼快。"],
  flower: ["好香。", "小花開得正好。", "不要摘，留給大家看。", "有蜜蜂來過嗎？"],
  sea: ["浪花好涼。", "海水好清。", "遠遠的有海鷗。", "聽，海浪的聲音。"],
  boat: ["小船在碼頭邊晃呀晃。", "今天海很平靜。", "船上綁著好多繩子。"],
  butterfly: ["蝴蝶飛走了。", "蝴蝶繞了一圈。", "輕輕的，別嚇到牠。"],
  gull: ["海鷗飛過去了。", "海鷗在找魚吧。"],
};

/** Plain, gentle lines at 靜思精舍, one per visit. */
const ABODE_LINES = [
  "風很舒服，坐一下再走。",
  "這裡很安靜，可以聽到鳥叫。",
  "從這裡看得到整座島。",
  "走上來辛苦了，歇歇腳吧。",
  "慢慢走，不用急。",
  "山上的樹好綠。",
];

/** Spots on the sea where a fish may jump now and then. */
const FISH_SPOTS: Point[] = [
  { x: 160, y: 984 },
  { x: 14, y: 760 },
  { x: 490, y: 640 },
  { x: 12, y: 420 },
  { x: 470, y: 120 },
  { x: 60, y: 60 },
];

/** The six path lanterns, small, for sheets; `fresh` ones pulse. */
function LanternRow({ lit, fresh = [] }: { lit: number; fresh?: number[] }) {
  return (
    <div className="flex justify-center gap-2" aria-label={`上山的燈亮了 ${lit} 盞，共 ${STAGES.length} 盞`}>
      {STAGES.map((s, i) => (
        <svg key={s.id} viewBox="-8 -24 16 26" className="h-10 w-6" aria-hidden="true">
          {i < lit && <circle cx="0" cy="-15" r="7" fill="var(--tc-yellow)" opacity={0.55} className={fresh.includes(i) ? "isle-lamp-new" : undefined} />}
          <rect x="-0.8" y="-11" width="1.6" height="11.5" rx="0.8" fill={i < lit ? "var(--tc-blue)" : INK} />
          <rect x="-3.6" y="-19" width="7.2" height="8" rx="2.6" fill={i < lit ? CORAL : "var(--tc-pink-card)"} />
          <rect x="-1.8" y="-21" width="3.6" height="1.8" rx="0.9" fill={i < lit ? "var(--tc-blue)" : INK} />
        </svg>
      ))}
    </div>
  );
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
  // On a computer: Enter or Space for the next line, Esc to close.
  const advanceRef = useRef(advance);
  const doneRef = useRef(onDone);
  useEffect(() => {
    advanceRef.current = advance;
    doneRef.current = onDone;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "Escape") {
        e.preventDefault();
        return doneRef.current();
      }
      if (e.code !== "Enter" && e.code !== "NumpadEnter" && e.code !== "Space") return;
      // A focused button handles its own Enter/Space.
      if (e.target instanceof Element && e.target.closest("button,a")) return;
      e.preventDefault();
      if (!e.repeat) advanceRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="hd-font pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pr-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] lg:right-(--isle-panel) lg:pb-6">
      <button
        type="button"
        onClick={advance}
        className="hd-note sheet-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[26px]! p-4 pt-5 text-left text-(--hd-text) lg:max-w-[460px]"
      >
        <svg viewBox="-22 -68 44 42" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
          <Avatar look={GUIDE_LOOK} />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="hd-pill text-[14px]">阿福</span>
            <span className="isle-role-chip" style={{ background: GUIDE_TAG.bg, color: GUIDE_TAG.fg }}>導覽志工</span>
          </span>
          <span className="mt-2 block min-h-[3em] text-[17px] leading-relaxed text-(--hd-navy)" aria-live="polite">
            {text.slice(0, shown)}
          </span>
          <span className="mt-1 flex min-h-5 items-center justify-end gap-1 text-sm text-(--hd-coral-text)">
            {shown < text.length ? "" : last ? "知道了" : "下一句"}
            {shown >= text.length && (
              <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
                <path d="M2 3.2h6L5 7.4z" fill="currentColor" />
              </svg>
            )}
          </span>
        </span>
      </button>
    </div>
  );
}

// Line icons for the bottom bar; drawn white inside blue circles.
const navIcon = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M3.5 5.5c3-1 6-1 8.5 1v13c-2.5-2-5.5-2-8.5-1z" {...navIcon} />
      <path d="M20.5 5.5c-3-1-6-1-8.5 1v13c2.5-2 5.5-2 8.5-1z" {...navIcon} />
    </svg>
  );
}
function ShirtIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M8.5 4l-5 3 2 4 2-1v10h9V10l2 1 2-4-5-3c-.5 1.5-2 2.5-3.5 2.5S9 5.5 8.5 4z" {...navIcon} />
    </svg>
  );
}
function TalkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M4 6.5c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5H11l-4.5 4v-4c-1.4 0-2.5-1.1-2.5-2.5z" {...navIcon} />
      <path d="M8.5 10h0M12 10h0M15.5 10h0" {...navIcon} strokeWidth={2.4} />
    </svg>
  );
}

/** A few calm wave marks, scattered over one tile of open sea. */
const SEA_WAVES = [
  [40, 46, 1],
  [214, 98, 0.8],
  [118, 210, 0.9],
  [296, 262, 1],
  [58, 336, 0.8],
]
  .map(([x, y, k]) => `M${x - 6 * k} ${y}q${3 * k} ${-3 * k} ${6 * k} 0q${3 * k} ${-3 * k} ${6 * k} 0`)
  .join("");
/** The island scaled about its middle, as the sea bands around it are drawn. */
const aroundIsland = (sx: number, sy: number) =>
  `translate(${ISLAND_MID.x} ${ISLAND_MID.y}) scale(${sx} ${sy}) translate(${-ISLAND_MID.x} ${-ISLAND_MID.y})`;
/** The river's line, drawn the way the map draws it, run on a little past both map edges. */
const RIVER_D = (() => {
  const [a, b] = [RIVER[0], RIVER[1]];
  const [y, z] = [RIVER[RIVER.length - 2], RIVER[RIVER.length - 1]];
  const past = (p: Point, q: Point) => `${q.x + (q.x - p.x)} ${q.y + (q.y - p.y)}`;
  return (
    RIVER.slice(1).reduce((d, q, i) => {
      const p = RIVER[i];
      return d + `Q${p.x} ${p.y} ${(p.x + q.x) / 2} ${(p.y + q.y) / 2}`;
    }, `M${past(b, a)}L${a.x} ${a.y}`) + `L${z.x} ${z.y}L${past(y, z)}`
  );
})();

/**
 * On a computer the sea goes on past the map's sides, where the river used to
 * run off the screen. This hides the river where it reaches out into open
 * water, so it ends at the shore instead of at a straight cut. Phone: unused.
 */
function RiverMouths({ land }: { land: boolean }) {
  return (
    <svg viewBox={viewBoxOf(land)} className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block" aria-hidden="true">
      <g transform={land ? LAND_TURN : undefined}>
      <defs>
        <mask id="isle-open-sea" maskUnits="userSpaceOnUse" x={-60} y={0} width={MAP_W + 120} height={MAP_H}>
          <rect x={-60} width={MAP_W + 120} height={MAP_H} fill="#fff" />
          <path d={ISLAND_PATH} transform={aroundIsland(1.17, 1.1)} fill="#000" />
        </mask>
        <mask id="isle-sea-band" maskUnits="userSpaceOnUse" x={-60} y={0} width={MAP_W + 120} height={MAP_H}>
          <path d={ISLAND_PATH} transform={aroundIsland(1.17, 1.1)} fill="#fff" />
          <path d={ISLAND_PATH} transform={aroundIsland(1.09, 1.058)} fill="#000" />
        </mask>
      </defs>
      <path d={RIVER_D} fill="none" stroke="var(--isle-sea-deep)" strokeWidth={40} mask="url(#isle-open-sea)" />
      <path d={RIVER_D} fill="none" stroke="var(--isle-sea)" strokeWidth={40} mask="url(#isle-sea-band)" />
      </g>
    </svg>
  );
}

/**
 * The open sea around the map on a computer: the same deep blue, the lighter
 * band hugging the island (so it runs on past the map's edges) and a few calm
 * wave marks. Drawn in view units, one map out on every side, so it fills the
 * screen wherever the camera looks.
 */
const SeaAround = memo(function SeaAround({ tint, land }: { tint: { fill: string; opacity: number } | null; land: boolean }) {
  const { w, h } = viewSize(land);
  const box = { x: -w, y: -h, width: 3 * w, height: 3 * h };
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute -top-full -left-full hidden h-[300%] w-[300%] lg:block"
      aria-hidden="true"
    >
      <defs>
        <pattern id="isle-sea-waves" width="360" height="380" patternUnits="userSpaceOnUse">
          <path d={SEA_WAVES} fill="none" stroke="var(--isle-wave)" strokeWidth={1.5} strokeOpacity={0.9} strokeLinecap="round" />
        </pattern>
      </defs>
      <rect {...box} fill="var(--isle-sea-deep)" />
      <path d={ISLAND_PATH} transform={`${land ? LAND_TURN : ""} ${aroundIsland(1.17, 1.1)}`} fill="var(--isle-sea)" />
      <rect {...box} fill="url(#isle-sea-waves)" />
      {tint && <rect {...box} fill={tint.fill} opacity={tint.opacity} />}
    </svg>
  );
});

// ---------------------------------------------------------------- the island

export default function Island() {
  const savedMode = useStored(() => readColorMode() ?? "normal", "normal") as ColorMode;
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;

  const savedLook = useStored(() => readPref(LOOK_KEY) ?? "");
  const [pickedLook, setPickedLook] = useState<Look | null>(null);
  const look = useMemo(() => pickedLook ?? parseLook(savedLook), [pickedLook, savedLook]);
  // First visit: a random starter look (saved, so it stays theirs), so not everyone on the island looks the same.
  useEffect(() => {
    if (readPref(LOOK_KEY) !== null) return;
    const starter = starterLook();
    writePref(LOOK_KEY, JSON.stringify(starter));
    setPickedLook(starter);
  }, []);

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
  // 福氣點 and what they bought; points.ts announces every change.
  const points = useSyncExternalStore(subscribePoints, readPoints, () => 0);
  const earned = useSyncExternalStore(subscribePoints, readEarned, () => 0);
  const given = useSyncExternalStore(subscribePoints, readGiven, () => 0);
  const ownedText = useSyncExternalStore(subscribePoints, () => readOwned().join(","), () => "");
  const owned = useMemo(() => (ownedText ? (ownedText.split(",") as ItemKey[]) : []), [ownedText]);
  // Stamps already shown this visit; the page can stay alive between games.
  const [celebrated, setCelebrated] = useState<string[]>([]);
  const toCelebrate = (savedUnseen ? (savedUnseen.split(",") as StampId[]) : []).filter((id) => !celebrated.includes(id));
  const introSeen = useStored(() => readPref(INTRO_KEY) ?? "", "1") === "1";
  const [guide, setGuide] = useState<string[] | null>(null);

  const summitOpen = openStages(stamps) > STAGES.length;
  const northLimit = 0;

  const savedSpot = useStored(() => readSession(POS_KEY));
  const start = useMemo(() => {
    const p = parsePoint(savedSpot);
    return p && p.y >= northLimit ? p : START;
  }, [savedSpot, northLimit]);
  const [pos, setPos] = useState<Point | null>(null);
  const where = pos ?? start;
  /**
   * The computer view: the island lies on its side, dock on the left and
   * 靜思精舍 on the right. Positions stay in the tall map's units throughout;
   * only drawing, taps and arrow keys go through the turned view.
   */
  const land = useSyncExternalStore(subscribeDesk, isDesk, () => false);
  const landRef = useRef(land);
  useEffect(() => {
    landRef.current = land;
  }, [land]);
  /** Where a map point is drawn, and a transform to stand something there. */
  const seen = (p: Point) => toView(p, land);
  const place = (p: Point) => at(p, land);
  const posRef = useRef(where);
  const getPos = useCallback(() => posRef.current, []);
  // The player's name: a made-up one until they pick their own.
  const savedNick = useStored(() => readPref(NICK_KEY) ?? "");
  const [pickedNick, setPickedNick] = useState<string | null>(null);
  const nick = pickedNick ?? (isGoodName(savedNick) ? savedNick : "");
  useEffect(() => {
    if (isGoodName(readPref(NICK_KEY))) return;
    const made = randomNick();
    writePref(NICK_KEY, made);
    setPickedNick(made);
  }, []);
  const setupSeen = useStored(() => readPref(SETUP_KEY) ?? "", "1") === "1";
  const [setupDone, setSetupDone] = useState(false);
  const friends = usePresence(look, getPos, nick);
  useEffect(() => {
    posRef.current = where;
  }, [where]);
  /** Points still to walk through, and what to open at the end. */
  const [walk, setWalk] = useState<{ points: Point[]; stop: Stop } | null>(null);
  const [facing, setFacing] = useState<1 | -1>(-1);

  const [muted, setMuted] = useState(false);
  /** The computer side panel can fold to a slim tab, to see more of the map. */
  const [panelOpen, setPanelOpen] = useState(true);
  const [prompt, setPrompt] = useState<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ripples, setRipples] = useState<(Point & { id: number })[]>([]);
  const [fx, setFx] = useState<(Point & { id: number; kind: FxKind })[]>([]);
  const fxId = useRef(0);
  const phase = useSyncExternalStore(subscribeMinute, readPhase, () => "day" as DayPhase);
  /** Where each villager is now, and which one stopped to talk. */
  const villagerAt = useRef<Point[]>(VILLAGERS.map((vl) => vl.route[0]));
  const villagerHold = useRef<number | null>(null);
  const [chat, setChat] = useState<{ i: number; text: string; at: Point; id: number } | null>(null);
  const [abodeLine, setAbodeLine] = useState(ABODE_LINES[0]);
  /** Path lanterns that just lit up, to flare once on the map and in the sheet. */
  const [freshLamps, setFreshLamps] = useState<number[]>([]);
  const lastLine = useRef<string | undefined>(undefined);
  const [sheet, setSheet] = useState<"closet" | "book" | "color" | "card" | "abode" | "board" | "giving" | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // Errands: the one under way, and those done. Changes on this page live in state.
  const savedQuest = useStored(readActiveText);
  const [questNow, setQuestNow] = useState<ActiveQuest | null | undefined>(undefined);
  const quest = useMemo(() => (questNow !== undefined ? questNow : parseActive(savedQuest)), [questNow, savedQuest]);
  const savedDone = useStored(() => readDone().join(","));
  const [doneNow, setDoneNow] = useState<QuestId[] | null>(null);
  const questsDone = useMemo(() => doneNow ?? (savedDone ? (savedDone.split(",") as QuestId[]) : []), [doneNow, savedDone]);
  /** An errand being offered, and one just finished (for the thank-you sheet). */
  const [offer, setOffer] = useState<QuestId | null>(null);
  const [thanks, setThanks] = useState<QuestId | null>(null);
  const kiteShakes = useRef(0);
  /** True while a villager stands still waiting for the player to walk over. */
  const questHold = useRef(false);
  /** Villagers with an errand to offer: only while nothing else is under way. */
  const asking = useMemo(
    () => (quest ? [] : QUESTS.filter((q) => !questsDone.includes(q.id)).map((q) => q.giver)),
    [quest, questsDone]
  );
  const setQuest = useCallback((q: ActiveQuest | null) => {
    saveActive(q);
    setQuestNow(q);
  }, []);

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
      later(() => setBubble((b) => (b === text ? null : b)), 2200);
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

  const spawn = useCallback(
    (kind: FxKind, at: Point, ms: number) => {
      const id = ++fxId.current;
      setFx((list) => [...list, { ...at, id, kind }]);
      later(() => setFx((list) => list.filter((f) => f.id !== id)), ms);
    },
    [later]
  );

  /** A line from a pool, not the same as the last one shown. */
  const sayFrom = useCallback(
    (lines: string[]) => {
      const text = pick(lines, lastLine.current);
      lastLine.current = text;
      say(text);
    },
    [say]
  );

  // Now and then a fish jumps, a gull flies past or a butterfly loops.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (!document.hidden) {
        const r = Math.random();
        if (r < 0.45) spawn("fish", pick(FISH_SPOTS), 1200);
        // A gull comes in from the right-hand side of the screen.
        else if (r < 0.7)
          spawn(
            "gull",
            landRef.current
              ? fromView({ x: 360 + Math.random() * 620, y: 14 + Math.random() * 50 }, true)
              : { x: MAP_W + 20, y: 60 + Math.random() * (MAP_H - 200) },
            6100
          );
        else {
          const flies = document.querySelectorAll('[data-critter="butterfly"]');
          const el = flies[Math.floor(Math.random() * flies.length)];
          if (el) {
            el.classList.remove("isle-loop");
            void el.getBoundingClientRect();
            el.classList.add("isle-loop");
            setTimeout(() => el.classList.remove("isle-loop"), 900);
          }
        }
      }
      id = setTimeout(tick, 5000 + Math.random() * 6000);
    };
    id = setTimeout(tick, 3000);
    return () => clearTimeout(id);
  }, [spawn]);

  const askGuide = () =>
    setGuide(
      guideLines(stamps, card, false, {
        phase,
        missingBags: BAGS.filter((_, i) => !foundBags.includes(i)),
      })
    );

  // First visit: the guide introduces the island.
  const showIntro = !introSeen && guide === null && toCelebrate.length === 0;
  // Before that: pick a name and clothes, once.
  const setup = !setupSeen && !setupDone && toCelebrate.length === 0;
  const closeSetup = () => {
    writePref(SETUP_KEY, "1");
    setSetupDone(true);
  };
  const saveCharacter = (next: Look, name: string) => {
    setPickedLook(next);
    writePref(LOOK_KEY, JSON.stringify(next));
    setPickedNick(name);
    writePref(NICK_KEY, name);
  };
  // Keep the player's row on the 排行榜 up to date, a moment after things change.
  const canRank = (setupSeen || setupDone) && !!nick && earned > 0;
  useEffect(() => {
    if (!canRank) return;
    const id = setTimeout(() => void syncBoard(nick, look, earned).catch(() => {}), 1500);
    return () => clearTimeout(id);
  }, [canRank, nick, look, earned]);
  const guideNow = guide ?? (showIntro ? guideLines(stamps, card, true) : null);

  const isUnlocked = useCallback(
    (need: Need | undefined) => {
      if (!need) return true;
      if (need === "bags") return foundBags.length >= BAG_COUNT;
      if (need === "card") return card;
      if (need.startsWith("quest:")) return questsDone.includes(need.slice(6) as QuestId);
      return stamps.includes(need as StampId);
    },
    [foundBags.length, card, stamps, questsDone]
  );

  // On a computer the page doesn't scroll: a camera slides the island left and
  // right under a fixed stage. It is moved straight on the element, outside React.
  const camRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const cam = useRef({ y: 0, target: 0, raf: 0, last: 0 });
  const panelOpenRef = useRef(panelOpen);
  useEffect(() => {
    panelOpenRef.current = panelOpen;
  }, [panelOpen]);
  /** How much of the window the map shows in: all of it but the side panel. */
  const camRoom = useCallback(() => window.innerWidth - (panelOpenRef.current ? PANEL_OPEN_PX : PANEL_SHUT_PX), []);
  /** How far left and right the camera may go, in pixels from the map's left end. */
  const camRange = useCallback((): [number, number] => {
    const map = mapRef.current;
    if (!map) return [0, 0];
    const room = camRoom();
    const over = map.offsetWidth - room;
    // A window wider than the island: keep it in the middle.
    if (over < -2 * CAM_PAD) return [over / 2, over / 2];
    return [-CAM_PAD, Math.max(-CAM_PAD, over + CAM_PAD)];
  }, [camRoom]);
  const camApply = useCallback(() => {
    const el = camRef.current;
    if (!el) return;
    const dpr = window.devicePixelRatio || 1;
    el.style.transform = `translate3d(${-Math.round(cam.current.y * dpr) / dpr}px, 0, 0)`;
  }, []);
  /** Points the camera at x (pixels from the map's left end), gliding there or jumping. */
  const camTo = useCallback(
    (x: number, jump: boolean) => {
      const c = cam.current;
      const [lo, hi] = camRange();
      c.target = Math.min(Math.max(x, lo), hi);
      if (jump) {
        cancelAnimationFrame(c.raf);
        c.raf = 0;
        c.y = c.target;
        return camApply();
      }
      if (c.raf) return;
      c.last = performance.now();
      c.raf = requestAnimationFrame(function glide(now) {
        const dt = Math.min(now - c.last, 50) / 1000;
        c.last = now;
        const gap = c.target - c.y;
        c.y = Math.abs(gap) < 0.4 ? c.target : c.y + gap * (1 - Math.exp(-dt * 7));
        camApply();
        c.raf = c.y === c.target ? 0 : requestAnimationFrame(glide);
      });
    },
    [camApply, camRange]
  );

  // Keep the character in view: jump there on arrival, follow while walking.
  const follow = useCallback(
    (p: Point, smooth: boolean) => {
      const map = mapRef.current;
      if (!map) return;
      if (isDesk()) return camTo((toView(p, true).x / MAP_H) * map.offsetWidth - camRoom() * 0.5, !smooth);
      // Phone: slide sideways inside the stage, scroll the page up and down.
      const room = stageRef.current?.clientWidth ?? window.innerWidth;
      const c = cam.current;
      const aim = Math.min(Math.max((p.x / MAP_W) * map.offsetWidth - room / 2, 0), Math.max(0, map.offsetWidth - room));
      c.y = smooth ? c.y + (aim - c.y) * 0.08 : aim;
      c.target = c.y;
      camApply();
      const box = map.getBoundingClientRect();
      const top = Math.max(0, window.scrollY + box.top + (p.y / MAP_H) * box.height - window.innerHeight * 0.5);
      window.scrollTo({ top: smooth ? window.scrollY + (top - window.scrollY) * 0.08 : top });
    },
    [camTo, camRoom, camApply]
  );
  // A computer window resized (or crossing to the phone layout): re-aim, or drop the camera.
  useEffect(() => {
    const onResize = () => {
      cancelAnimationFrame(cam.current.raf);
      cam.current.raf = 0;
      follow(posRef.current, false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [follow]);
  // Folding the side panel resizes the map: aim again.
  useEffect(() => {
    if (isDesk()) follow(posRef.current, false);
  }, [panelOpen, follow]);
  // The mouse wheel or trackpad looks around; walking brings the camera back.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      if (!isDesk() || e.ctrlKey) return;
      // Either wheel direction (or a sideways trackpad swipe) looks along the island.
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const dx = e.deltaMode === 1 ? d * 18 : e.deltaMode === 2 ? d * window.innerWidth : d;
      camTo(cam.current.target + dx, false);
    };
    stage.addEventListener("wheel", onWheel, { passive: true });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [camTo]);
  // Runs again once the saved spot is read on the client.
  useEffect(() => {
    if (pos === null) follow(start, false);
  }, [follow, start, pos]);

  const completeQuest = useCallback(
    (id: QuestId) => {
      setDoneNow(finishQuest(id));
      setQuestNow(null);
      setThanks(id);
      play(sound.win);
    },
    [play]
  );

  /** Picks up an errand item, if it still belongs to the errand under way. */
  const pickUp = useCallback(
    (item: string) => {
      if (!quest || quest.got.includes(item)) return;
      const valid =
        (quest.id === "glasses" && item === "glasses") ||
        (quest.id === "kite" && item === "kite" && quest.got.includes("kite-down")) ||
        (quest.id === "cane" && item === "cane") ||
        (quest.id === "litter" && /^litter\d$/.test(item));
      if (!valid) return;
      const next = { ...quest, got: [...quest.got, item] };
      setQuest(next);
      play(sound.match);
      if (item === "glasses") say("找到了！拿去給阿嬤吧。");
      else if (item === "kite") say("拿到風箏了，還給小朋友吧。");
      else if (item === "cane") say("找到拐杖了，拿去給阿公吧。");
      else {
        const n = litterCount(next);
        say(n >= LITTER_GOAL ? "撿齊了，拿去環保站吧。" : `撿起來了（${n}/${LITTER_GOAL}）`);
      }
    },
    [play, quest, say, setQuest]
  );

  /** Reach this close to a bag or errand item and it counts as touched. */
  const TOUCH = 16;
  const grabBag = useCallback(
    (i: number) => {
      const next = collectBag(i);
      setBags(next);
      play(sound.match);
      showToast(
        next.length >= BAG_COUNT
          ? `${BAG_COUNT} 個福袋都找到了！可以換上彩虹氣球，+${BAG_POINTS} 福氣點`
          : `撿到福袋（${next.length}/${BAG_COUNT}）+${BAG_POINTS} 福氣點`
      );
    },
    [play, showToast]
  );
  /** Picks up whatever the feet are touching. Runs on every walking step. */
  const touch = useCallback(
    (p: Point) => {
      const near = (a: Point) => Math.hypot(a.x - p.x, a.y - p.y) < TOUCH;
      // One pick per thing, even if the next frame runs before the re-render.
      const once = (key: string) => !touched.current.has(key) && touched.current.add(key) !== undefined;
      const bag = BAGS.findIndex((b, i) => !foundBags.includes(i) && near(b));
      if (bag >= 0 && once(`bag${bag}`)) grabBag(bag);
      if (!quest) return;
      const item =
        quest.id === "glasses" && !quest.got.includes("glasses") && near(GLASSES_AT)
          ? "glasses"
          : quest.id === "kite" && quest.got.includes("kite-down") && !quest.got.includes("kite") && near(KITE_DOWN)
            ? "kite"
            : quest.id === "litter"
              ? LITTER_AT.map((_, i) => `litter${i}`).find((k, i) => !quest.got.includes(k) && near(LITTER_AT[i]))
              : quest.id === "cane" && !quest.got.includes("cane") && near(CANE_AT)
                ? "cane"
                : undefined;
      if (item && once(`${quest.id}:${item}`)) pickUp(item);
    },
    [foundBags, grabBag, pickUp, quest]
  );
  const touched = useRef(new Set<string>());
  const touchRef = useRef(touch);
  useEffect(() => {
    touchRef.current = touch;
  }, [touch]);

  const arrive = useCallback(
    (end: Point, stop: Stop) => {
      writeSession(POS_KEY, JSON.stringify(end));
      if (stop === null) return;
      if (stop === "hospital") return say("這裡是慈濟醫院。");
      if (stop === "giving") return setSheet("giving");
      if (typeof stop === "object") {
        if ("pick" in stop) return pickUp(stop.pick);
        if (questHold.current) {
          questHold.current = false;
          villagerHold.current = null;
        }
        if (quest && readyToHand(quest) && questById(quest.id).thanker === stop.give) completeQuest(quest.id);
        else if (quest?.id === "visit") talkRef.current(stop.give);
        return;
      }
      if (stop === RECYCLE_STOP && quest?.id === "litter" && readyToHand(quest)) return completeQuest("litter");
      if (stop === SUMMIT) {
        if (summitOpen && !card) {
          receiveCard();
          setCardNow(true);
          play(sound.win);
          return setSheet("card");
        }
        // A different gentle line each visit.
        setAbodeLine((prev) => pick(ABODE_LINES, prev));
        setSheet("abode");
      } else setPrompt(stop);
    },
    [card, completeQuest, pickUp, play, quest, say, summitOpen]
  );

  /** The latest talkTo(), for a visit that starts once the player has walked over. */
  const talkRef = useRef<(i: number) => void>(() => {});

  // The walk loop reads the latest arrive() through a ref, so progress changes
  // mid-walk (an errand step, say) don't restart the walk from its first point.
  const arriveRef = useRef(arrive);
  useEffect(() => {
    arriveRef.current = arrive;
  }, [arrive]);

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
      // Face the way the walk goes on screen (on a computer the map's up is screen right).
      const across = landRef.current ? -dy : dx;
      if (Math.abs(across) > 0.5) setFacing(across > 0 ? 1 : -1);
      let next: Point;
      if (dist <= stride) {
        next = goal;
        queue = queue.slice(1);
        if (queue.length === 0) {
          posRef.current = next;
          setPos(next);
          setWalk(null);
          touchRef.current(next);
          arriveRef.current(next, walk.stop);
          return;
        }
      } else {
        next = { x: cur.x + (dx / dist) * stride, y: cur.y + (dy / dist) * stride };
      }
      posRef.current = next;
      setPos(next);
      touchRef.current(next);
      follow(next, true);
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [walk, follow]);

  const onLand = useCallback((p: Point) => {
    const land = mapRef.current?.querySelector<SVGPathElement>("[data-land]");
    if (!land || typeof land.isPointInFill !== "function") return true;
    return land.isPointInFill(new DOMPoint(p.x, p.y));
  }, []);

  /** The ground the houses cover where they are drawn in this view; nobody stands there. */
  const houses = useMemo(() => footprints(land), [land]);
  /** Where feet may be: on land, off the water's edge, not on a house. */
  const canStand = useCallback(
    (p: Point) =>
      p.x >= 6 && p.x <= MAP_W - 6 && p.y >= 6 && p.y <= MAP_H - 6 && !byRiver(p) && !houses.some((b) => insideBox(p, b)) && onLand(p),
    [onLand, houses]
  );
  /** The route-planning grid for this view, made on first use. */
  const gridRef = useRef<WalkGrid | null>(null);
  const getGrid = useCallback(() => {
    const land = landRef.current;
    if (gridRef.current?.land !== land && mapRef.current?.querySelector("[data-land]")) gridRef.current = buildGrid(land, onLand);
    return gridRef.current?.land === land ? gridRef.current : null;
  }, [onLand]);

  // A spot saved on an older map, or one off the land or on a house: move to the nearest good spot.
  useEffect(() => {
    if (pos !== null || canStand(start)) return;
    const g = getGrid();
    const near = g ? nearestFree(g, start, 8) : -1;
    const spot = near >= 0 ? centreOf(g!, near) : START;
    posRef.current = spot;
    setPos(spot);
    writeSession(POS_KEY, JSON.stringify(spot));
    follow(spot, false);
  }, [start, pos, canStand, getGrid, follow]);

  /** Map units per screen pixel, so tags on the map stay one size on any screen. */
  const [tagK, setTagK] = useState(0);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const measure = () => {
      const w = map.offsetWidth;
      if (w > 0) setTagK(viewSize(landRef.current).w / w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(map);
    return () => ro.disconnect();
  }, [land]);

  /** Walks to a point, crossing the river by the bridge. */
  const walkTo = useCallback(
    (target: Point, stop: Stop = null) => {
      setPrompt(null);
      setBubble(null);
      // Walking off elsewhere lets a waiting villager stroll on.
      if (questHold.current) {
        questHold.current = false;
        villagerHold.current = null;
      }
      if (inRiver(target)) return say("那是小河，從橋上過吧。");
      const from = posRef.current;
      const g = getGrid();
      let points = g ? findRoute(g, from, target, canStand) : null;
      if (!points) {
        // No grid yet: straight there, by the bridge if the river is between.
        points = [];
        const fromNorth = northOfRiver(from);
        if (fromNorth !== northOfRiver(target)) points.push(...(fromNorth ? [BRIDGE_N, BRIDGE_S] : [BRIDGE_S, BRIDGE_N]));
        points.push(target);
      }
      if (points.length === 0) return;
      setWalk({ points, stop });
    },
    [say, getGrid, canStand]
  );

  const goTo = (stop: number | "hospital" | "giving") => {
    const door = stop === "hospital" ? HOSPITAL_DOOR : stop === "giving" ? GIVING_SPOT : DOORS[stop];
    if (Math.hypot(door.x - where.x, door.y - where.y) < 2 && !walk) return arrive(door, stop);
    walkTo(door, stop);
  };

  // Keyboard walking on a computer: hold an arrow key or WASD to walk, let go to stop.
  // Same ground rules as tapping: stay on land, and cross the river only on the bridge.
  const heldKeys = useRef(new Set<string>());
  const [keyWalking, setKeyWalking] = useState(false);
  /** True while a sheet or prompt is up; the walk loop stops then. */
  const keysBlocked = useRef(false);
  const lastBump = useRef(0);
  useEffect(() => {
    if (!keyWalking) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      // The keys point on screen; on a computer the island lies on its side,
      // so screen right is the map's up (toward 靜思精舍) and screen up its left.
      let sx = 0;
      let sy = 0;
      for (const code of heldKeys.current) {
        sx += MOVE_KEYS[code]?.x ?? 0;
        sy += MOVE_KEYS[code]?.y ?? 0;
      }
      sx = Math.sign(sx);
      sy = Math.sign(sy);
      const [dx, dy] = landRef.current ? [sy, -sx] : [sx, sy];
      if (keysBlocked.current || (dx === 0 && dy === 0)) {
        setKeyWalking(false);
        writeSession(POS_KEY, JSON.stringify(posRef.current));
        return;
      }
      const cur = posRef.current;
      const stride = SPEED * dt;
      const len = Math.hypot(dx, dy);
      const tries: Point[] = [{ x: cur.x + (dx / len) * stride, y: cur.y + (dy / len) * stride }];
      // Going diagonally into a wall: slide along it.
      if (dx && dy) tries.push({ x: cur.x + dx * stride, y: cur.y }, { x: cur.x, y: cur.y + dy * stride });
      if (sx) setFacing(sx > 0 ? 1 : -1);
      const next = tries.find(canStand) ?? (canStand(cur) ? null : tries[0]);
      if (next) {
        posRef.current = next;
        setPos(next);
        touchRef.current(next);
        follow(next, true);
      } else if (now - lastBump.current > 1800) {
        lastBump.current = now;
        say(
          byRiver(tries[0])
            ? "那是小河，從橋上過吧。"
            : houses.some((h) => insideBox(tries[0], h))
              ? "房子走不過去，走到門口再按 Enter。"
              : "前面是海了。"
        );
      }
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [keyWalking, canStand, follow, say, houses]);

  /** The map point under a tap (through the turned view on a computer). */
  const mapPoint = (e: React.PointerEvent): Point | null => {
    const map = mapRef.current;
    if (!map) return null;
    const box = map.getBoundingClientRect();
    const { w, h } = viewSize(land);
    return fromView({ x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - box.top) / box.height) * h }, land);
  };
  /** A map point moved by (dx, dy) as seen on screen: "a little above the tree". */
  const beside = (p: Point, dx: number, dy: number) => nudge(p, dx, dy, land);

  const poke = (el: Element, cls: string) => {
    el.classList.remove(cls);
    // Reading layout restarts the animation even if it is still running.
    void el.getBoundingClientRect();
    el.classList.add(cls);
    later(() => el.classList.remove(cls), 800);
  };

  /** Standing under the kite tree, close enough to shake it. */
  const nearKiteTree = (p: Point) => {
    const under = beside(KITE_TREE, 0, 10);
    return Math.hypot(under.x - p.x, under.y - p.y) < 34;
  };

  /** One shake of the tree the kite is stuck in; after a few, it drops. */
  const shakeKite = (el: Element) => {
    if (quest?.id !== "kite" || quest.got.includes("kite-down")) return;
    poke(el, "isle-shake");
    spawn("leaf", beside(KITE_TREE, -4, -24), 1500);
    kiteShakes.current += 1;
    if (kiteShakes.current >= KITE_SHAKES) {
      kiteShakes.current = 0;
      setQuest({ ...quest, got: [...quest.got, "kite-down"] });
      play(sound.match);
      say("風箏掉下來了！");
    } else {
      play(sound.click);
      say(kiteShakes.current === 1 ? "風箏動了一下……" : "再搖一下！");
    }
  };

  /** Talks to villager i: an errand offer, a hand-in, or a passing line. */
  const talkTo = (i: number) => {
    const vl = VILLAGERS[i];
    if (!vl) return;
    let text: string | null = null;
    if (quest) {
      const cur = questById(quest.id);
      if (readyToHand(quest) && cur.thanker === i && quest.id !== "litter") {
        // Walk over and hand it in; the villager waits.
        const at = villagerAt.current[i];
        const here = posRef.current;
        if (Math.hypot(at.x - here.x, at.y - here.y) < 34 && !walk) return completeQuest(quest.id);
        walkTo(beside(at, seen(here).x < seen(at).x ? -14 : 14, 2), { give: i });
        villagerHold.current = i;
        questHold.current = true;
        return;
      }
      const visit = quest.id === "visit" ? VISITS[i] : undefined;
      if (visit && !quest.got.includes(visit.got)) {
        const at = villagerAt.current[i];
        const here = posRef.current;
        // Go over to them first; a visit isn't shouted across the island.
        if (Math.hypot(at.x - here.x, at.y - here.y) >= 34) {
          walkTo(beside(at, seen(here).x < seen(at).x ? -14 : 14, 2), { give: i });
          villagerHold.current = i;
          questHold.current = true;
          return;
        }
        setQuest({ ...quest, got: [...quest.got, visit.got] });
        play(sound.match);
        text = visit.text;
      } else if (cur.giver === i) text = cur.waiting;
    } else {
      const ask = QUESTS.find((q) => q.giver === i && !questsDone.includes(q.id));
      if (ask) {
        play(sound.click);
        return setOffer(ask.id);
      }
    }
    if (text === null) {
      const lines = [...VILLAGER_LINES[vl.topic], VILLAGER_TIME[phase]];
      if (QUESTS.some((q) => q.thanker === i && questsDone.includes(q.id))) lines.push("上次謝謝你幫忙喔。");
      text = pick(lines, chat?.i === i ? chat.text : undefined);
    }
    const id = Date.now();
    villagerHold.current = i;
    setChat({ i, text, at: { ...villagerAt.current[i] }, id });
    play(sound.click);
    later(() => {
      setChat((c) => (c?.id === id ? null : c));
      if (villagerHold.current === i) villagerHold.current = null;
    }, 2800);
  };

  useEffect(() => {
    talkRef.current = talkTo;
  });

  const onMapTap = (e: React.PointerEvent) => {
    const p = mapPoint(e);
    if (!p) return;
    const hit = (e.target as Element).closest("[data-kind]");
    const kind = hit?.getAttribute("data-kind");
    if (kind === "bag") {
      const b = BAGS[Number(hit!.getAttribute("data-bag"))];
      if (!b) return;
      if (Math.hypot(b.x - posRef.current.x, b.y - posRef.current.y) < TOUCH && !walk) return touch(posRef.current);
      return walkTo(b);
    }
    if (kind === "quest") {
      const item = hit!.getAttribute("data-item") ?? "";
      const here = posRef.current;
      if (item === "kite-tree") {
        if (nearKiteTree(here) && !walk) return shakeKite(hit!);
        say("先走到樹下，再搖搖看。");
        return walkTo(beside(KITE_TREE, -14, 12));
      }
      const at = item === "glasses" ? GLASSES_AT : item === "cane" ? CANE_AT : item === "kite" ? KITE_DOWN : LITTER_AT[Number(item.slice(6))];
      if (!at) return;
      if (Math.hypot(at.x - here.x, at.y - here.y) < TOUCH && !walk) return touch(here);
      return walkTo(at);
    }
    if (kind === "villager") return talkTo(Number(hit!.getAttribute("data-villager")));
    if (kind === "tree") {
      const kiteStuck = quest?.id === "kite" && !quest.got.includes("kite-down");
      const tapped = seen(p);
      const tree = seen(KITE_TREE);
      if (kiteStuck && Math.abs(tapped.x - tree.x) < 18 && tapped.y > tree.y - 36 && tapped.y < tree.y + 6) {
        const here = posRef.current;
        if (nearKiteTree(here) && !walk) return shakeKite(hit!);
        say("先走到樹下，再搖搖看。");
        return walkTo(beside(KITE_TREE, -14, 12));
      }
      play(sound.click);
      const treeKind = (hit!.getAttribute("data-tree") ?? "round") as "round" | "pine" | "palm" | "bamboo";
      poke(hit!, pick(["isle-shake", "isle-hop", "isle-sway"]));
      if (treeKind !== "palm" && Math.random() < 0.6) {
        spawn("leaf", beside(p, -3, 0), 1500);
        if (Math.random() < 0.5) later(() => spawn("leaf", beside(p, 4, -4), 1500), 200);
      }
      if (Math.random() < 0.55) sayFrom(TAP_LINES[treeKind]);
      return;
    }
    if (kind === "flower") {
      poke(hit!, "isle-pop");
      spawn("sparkle", beside(p, 0, -4), 1000);
      if (Math.random() < 0.5) sayFrom(TAP_LINES.flower);
      return;
    }
    if (kind === "critter") {
      const what = hit!.getAttribute("data-critter") === "gull" ? "gull" : "butterfly";
      poke(hit!, "isle-flee");
      if (Math.random() < 0.6) sayFrom(TAP_LINES[what]);
      return;
    }
    if (kind === "boat") {
      poke(hit!, pick(["isle-boat-rock", "isle-hop"]));
      if (Math.random() < 0.3) spawn("fish", beside(p, -30, 6), 1200);
      if (Math.random() < 0.6) sayFrom(TAP_LINES.boat);
      return;
    }
    if (kind === "npc") return askGuide();
    if (kind === "building") return goTo(Number(hit!.getAttribute("data-stop")));
    if (kind === "hospital") return goTo("hospital");
    if (kind === "giving") return goTo("giving");
    if (kind === "sea" || !onLand(p)) {
      const id = Date.now();
      setRipples((r) => [...r, { ...p, id }]);
      later(() => setRipples((r) => r.filter((x) => x.id !== id)), 900);
      if (kind !== "sea") say("前面是海了。");
      else {
        const r = Math.random();
        if (r < 0.3) spawn("fish", { x: p.x, y: p.y }, 1200);
        else if (r < 0.6) sayFrom(TAP_LINES.sea);
      }
      return;
    }
    walkTo(p);
  };

  const closeGuide = () => {
    if (!introSeen) writePref(INTRO_KEY, "1");
    setGuide([]);
  };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const view = viewSize(land);
  /** CSS left/top of a view point (not a map point) over the map. */
  const overMap = (x: number, y: number) => ({ left: pct(x, view.w), top: pct(y, view.h) });
  /** Speech bubbles stay this far (view units) from the map's left and right ends. */
  const bubbleEdge = (half: number) => (x: number) => Math.min(Math.max(x, half), view.w - half);
  /** What the player has in hand for the errand, drawn beside them. */
  const carrying: QuestThing | null = !quest
    ? null
    : quest.id === "lunch"
      ? "lunch"
      : quest.id === "glasses"
        ? quest.got.includes("glasses") ? "glasses" : null
        : quest.id === "kite"
          ? quest.got.includes("kite") ? "kite" : null
          : quest.id === "cane"
            ? quest.got.includes("cane") ? "cane" : null
            : quest.id === "meal"
              ? "lunch"
              : quest.id === "visit"
                ? "heart"
                : litterCount(quest) > 0
                  ? "can"
                  : null;
  const giveUp = () => {
    if (!quest || !window.confirm(`不做「${questById(quest.id).title}」了嗎？之後還可以再接。`)) return;
    kiteShakes.current = 0;
    setQuest(null);
  };
  const offerQuest = offer ? questById(offer) : null;
  const thanksQuest = thanks ? questById(thanks) : null;
  const walking = walk !== null || keyWalking;
  const stagePlace = prompt === null ? null : STAGES[prompt];
  const goal = walk && walk.points.length > 0 ? walk.points[walk.points.length - 1] : null;

  const celebrateStage = toCelebrate.length ? STAGES.findIndex((s) => s.id === toCelebrate[toCelebrate.length - 1]) : -1;
  /** Lanterns lit by the stamps being celebrated now. */
  const newLamps = toCelebrate.map((_, k) => stamps.length - toCelebrate.length + k).filter((i) => i >= 0);
  const finishCelebration = () => {
    // Let the newly lit lanterns flare on the map once the sheet closes.
    const lamps = newLamps;
    markStampsSeen();
    setCelebrated(readStamps());
    if (lamps.length) {
      setFreshLamps(lamps);
      later(() => setFreshLamps([]), 3200);
    }
  };

  const dialogueOpen = !setup && !!guideNow && guideNow.length > 0 && !sheet && prompt === null && !offer && !thanks && celebrateStage < 0;
  const anySheet = setup || !!sheet || prompt !== null || !!offer || !!thanks || celebrateStage >= 0;
  /** The door (stage index, or the hospital) the player is standing at, if any. */
  const doorHere = (p: Point): number | "hospital" | "giving" | null => {
    let best: number | "hospital" | "giving" | null = null;
    let bestD = DOOR_REACH;
    for (let i = 0; i < DOORS.length; i++) {
      const dist = Math.hypot(DOORS[i].x - p.x, DOORS[i].y - p.y);
      if (dist < bestD) [best, bestD] = [i, dist];
    }
    if (Math.hypot(HOSPITAL_DOOR.x - p.x, HOSPITAL_DOOR.y - p.y) < bestD) best = "hospital";
    else if (Math.hypot(GIVING_SPOT.x - p.x, GIVING_SPOT.y - p.y) < bestD) best = "giving";
    return best;
  };
  const atDoor = walking ? null : doorHere(where);

  // Keys on a computer. The handler is refreshed every render so it sees current state.
  const onKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keysBlocked.current = anySheet;
    if (anySheet) heldKeys.current.clear();
    onKeyRef.current = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "Escape") {
        // Sheets and the guide close themselves; the colour picker is its own dialog.
        if (sheet === "color") setSheet(null);
        return;
      }
      if (anySheet || sheet) return;
      if (MOVE_KEYS[e.code]) {
        e.preventDefault();
        heldKeys.current.add(e.code);
        if (!keyWalking) {
          // Like walkTo: stop any tap-walk, and let a waiting villager stroll on.
          setWalk(null);
          setPrompt(null);
          if (questHold.current) {
            questHold.current = false;
            villagerHold.current = null;
          }
          setKeyWalking(true);
        }
        return;
      }
      if (e.repeat || dialogueOpen) return;
      if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") {
        if (e.target instanceof Element && e.target.closest("button,a")) return;
        e.preventDefault();
        const door = doorHere(posRef.current);
        if (door !== null) goTo(door);
        else say("走到招牌下的門口，再按 Enter");
        return;
      }
      if (e.code === "KeyE") {
        const here = posRef.current;
        let near: number | "guide" | null = null;
        let nearD = TALK_REACH;
        for (let i = 0; i < villagerAt.current.length; i++) {
          const at = villagerAt.current[i];
          const d = Math.hypot(at.x - here.x, at.y - here.y);
          if (d < nearD) [near, nearD] = [i, d];
        }
        if (Math.hypot(NPC.x - here.x, NPC.y - here.y) < nearD) near = "guide";
        if (near === "guide") askGuide();
        else if (near !== null) talkTo(near);
      }
    };
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyRef.current(e);
    const up = (e: KeyboardEvent) => heldKeys.current.delete(e.code);
    const reset = () => heldKeys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, []);

  /** Mouse clicks on the side panel shouldn't leave focus there, or Enter would press that button again. */
  const dropPanelFocus = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const panel = e.currentTarget;
    requestAnimationFrame(() => {
      const el = document.activeElement;
      if (el instanceof HTMLElement && panel.contains(el)) el.blur();
    });
  };

  return (
    <div
      data-color-mode={colorMode}
      className="isle-page hd-font hd-desk min-h-dvh w-full touch-manipulation text-(--hd-text) select-none lg:h-dvh lg:overflow-hidden"
      style={{ "--isle-panel": panelOpen ? PANEL_OPEN : PANEL_SHUT } as CSSProperties}
    >
      {/* Top bar: progress at a glance. */}
      <header className="hd-paper hd-bar-top sticky top-0 z-30 lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-1.5 px-2.5 pt-1.5 min-[360px]:px-3.5">
          <h1 className="hd-hand flex shrink-0 items-center gap-0.5 text-[23px] tracking-[0.06em] min-[360px]:text-[26px]" style={{ color: NAVY }}>
            慈濟島
            <Sparkle className="h-2.5 w-2.5 -translate-y-2 min-[360px]:h-3 min-[360px]:w-3" />
          </h1>
          <button
            onClick={() => setSheet("book")}
            className="group flex h-10 shrink-0 items-center"
            aria-label={`集章冊，已蓋 ${stamps.length} 個章`}
          >
            <span className="hd-chip hd-chip-pink flex h-8 items-center gap-1.5 pr-2.5 pl-2 transition duration-150 group-active:translate-y-px">
              <span className="flex items-center gap-[3px]">
                {STAGES.map((s) => (
                  <span
                    key={s.id}
                    className={`h-[10px] w-[10px] rounded-full ${stamps.includes(s.id) ? "bg-(--tc-coral)" : "bg-white"}`}
                  />
                ))}
              </span>
              <span className="text-[14px] text-(--hd-navy) tabular-nums">
                {stamps.length}/{STAGES.length}
              </span>
            </span>
          </button>
          <span className="flex shrink-0 items-center gap-0.5 text-[14px] text-(--hd-navy) tabular-nums" aria-label={`福袋 ${foundBags.length} 個`}>
            <svg viewBox="-10 -12 20 22" className="h-5 w-5" aria-hidden="true">
              <Bag />
            </svg>
            {foundBags.length}/{BAG_COUNT}
          </span>
          <button
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            className="group flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <span className="hd-icon h-8 w-8 transition duration-150 group-active:translate-y-px">
              {muted ? <SpeakerOffIcon className="h-[18px] w-[18px]" /> : <SpeakerOnIcon className="h-[18px] w-[18px]" />}
            </span>
          </button>
        </div>
        {quest && (
          <div className="mx-auto flex max-w-md justify-center px-3 pt-0.5 pb-1">
            <div className="hd-navy ui-rise flex h-8 max-w-full min-w-0 items-center gap-1.5 pr-1 pl-1.5 text-[13.5px]" role="status">
              <span className="flex h-6 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                <Sparkle className="h-3.5 w-3.5" color="var(--hd-mark)" />
              </span>
              <span className="min-w-0 truncate">目前任務：{questStep(quest)}</span>
              <button
                type="button"
                onClick={giveUp}
                className="relative h-6 shrink-0 rounded-full bg-white px-2.5 text-xs text-(--hd-navy) transition duration-150 after:absolute after:-inset-y-1.5 after:inset-x-0 active:bg-white/80"
                aria-label="放棄這個任務"
              >
                放棄
              </button>
            </div>
          </div>
        )}
        <div className="mx-auto flex max-w-md items-start justify-between gap-2 px-2.5 pb-1.5 min-[360px]:px-3.5">
          <FriendsBar
            total={friends.total}
            nick={nick}
            online={friends.online}
            room={friends.room}
            onWave={(g) => {
              friends.wave(g);
              say(`你跟大家說：「${g}」`);
            }}
          />
          <button
            type="button"
            onClick={() => setSheet("closet")}
            aria-label={`福氣點 ${points} 點，去換衣服`}
            className="flex h-10 shrink-0 items-center transition duration-150 active:translate-y-px"
          >
            <PointsPill points={points} />
          </button>
        </div>
      </header>

      <div>
      {/* On a computer: a full-screen stage of sea; the camera slides the map under it. */}
      <main ref={stageRef} className="isle-stage mx-auto w-full max-w-md overflow-x-clip pb-20 lg:fixed lg:inset-0 lg:max-w-none lg:overflow-hidden lg:pb-0">
        <div ref={camRef} className="isle-cam relative">
        <SeaAround tint={colorMode === "mono" ? null : SEA_TINT[phase]} land={land} />
        <div
          ref={mapRef}
          className="isle-map hd-map-frame relative w-full"
          style={{
            aspectRatio: land ? `${MAP_H} / ${MAP_W}` : `${MAP_W} / ${MAP_H}`,
            ...(land ? null : { width: `${(MAP_W / PHONE_VIEW_W) * 100}%`, maxWidth: "none" }),
          }}
          onPointerDown={onMapTap}
        >
          {/* Still background, drawn once with the sketchy filter. */}
          <svg viewBox={viewBoxOf(land)} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <IslandBackground lit={stamps.length} land={land} />
          </svg>
          <RiverMouths land={land} />
          {/* Time of day: a soft wash, and stars and glowing lanterns at night. */}
          <svg viewBox={viewBoxOf(land)} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <DayLight phase={phase} mono={colorMode === "mono"} lit={stamps.length} land={land} />
          </svg>
          {/* Moving things on top; only bags, the guide and the boat take taps. */}
          <svg viewBox={viewBoxOf(land)} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <Boat land={land} />
            <Critters land={land} />
            <OtherPlayersLayer others={friends.others} me={where} land={land} tagK={tagK} />
            {summitOpen && <AbodeLights {...buildingView(SUMMIT, land)} />}
            {card && <Petals {...buildingView(SUMMIT, land)} />}
            {freshLamps.map((i) => (
              <LanternFlare key={i} index={i} land={land} />
            ))}
            <g transform={place(GIVING)}>
              <GivingBox />
              {tagK > 0 && !anySheet && <RoleTag tag={GIVING_TAG} k={tagK} y={3} />}
            </g>
            <Villagers where={villagerAt} hold={villagerHold} asking={asking} land={land} tagK={tagK} quiet={anySheet} />
            {quest?.id === "glasses" && !quest.got.includes("glasses") && <QuestItem kind="glasses" item="glasses" {...seen(GLASSES_AT)} />}
            {quest?.id === "cane" && !quest.got.includes("cane") && <QuestItem kind="cane" item="cane" {...seen(CANE_AT)} />}
            {quest?.id === "kite" &&
              !quest.got.includes("kite") &&
              (quest.got.includes("kite-down") ? (
                <QuestItem kind="kite" item="kite" {...seen(KITE_DOWN)} />
              ) : (
                // Caught in the tree's top, which stands upright either way.
                <QuestItem
                  kind="kite"
                  item="kite-tree"
                  {...seen(beside(KITE_TREE, KITE_IN_TREE.x - KITE_TREE.x, KITE_IN_TREE.y - KITE_TREE.y))}
                  ground={false}
                />
              ))}
            {quest?.id === "litter" &&
              LITTER_AT.map((spot, n) =>
                quest.got.includes(`litter${n}`) ? null : <QuestItem key={n} kind={LITTER_KINDS[n % LITTER_KINDS.length]} item={`litter${n}`} {...seen(spot)} />
              )}
            {BAGS.map((b, i) =>
              foundBags.includes(i) ? null : (
                <g key={i} transform={place(b)}>
                  <g data-kind="bag" data-bag={i} style={{ pointerEvents: "auto" }}>
                    <Bag />
                  </g>
                </g>
              )
            )}
            {goal && <Target key={`${goal.x},${goal.y}`} {...seen(goal)} />}
            <g transform={place(NPC)}>
              <g data-kind="npc" style={{ pointerEvents: "auto" }}>
                <g transform={`scale(${MAP_CHAR_SCALE})`}>
                  <Avatar look={GUIDE_LOOK} facing={1} />
                </g>
                <circle cx="0" cy="-17" r="24" fill="transparent" />
                {tagK > 0 && (
                  <g opacity={anySheet ? 0 : 1} style={{ transition: "opacity 0.2s" }}>
                    <RoleTag tag={GUIDE_TAG} k={tagK} />
                  </g>
                )}
                <g transform={`translate(8 ${-(MAP_CHAR_H + 12)}) scale(0.8)`}>
                  <g className="isle-bounce">
                    <path d="M-12 -9h24a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-9l-3 4-3-4h-9a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z" fill="#ffffff" />
                    <circle cx="-5" cy="-2" r="1.4" fill={CORAL} />
                    <circle cx="0" cy="-2" r="1.4" fill={CORAL} />
                    <circle cx="5" cy="-2" r="1.4" fill={CORAL} />
                  </g>
                </g>
              </g>
            </g>
            <g transform={place(where)}>
              {/* A soft coral ring under the feet and a small 「你」 tag: this one is you. */}
              <ellipse cx="0" cy="0.4" rx="11" ry="3.6" fill="none" style={{ stroke: "var(--tc-coral)" }} strokeWidth={1.6} opacity={0.9} />
              <g transform={`scale(${MAP_CHAR_SCALE})`}>
                <Avatar look={look} walking={walking} facing={facing} />
              </g>
              {tagK > 0 && !anySheet && <RoleTag tag={youTag(nick)} k={tagK} y={3} />}
              {carrying && (
                <g transform={`translate(12 ${-(MAP_CHAR_H + 2)}) scale(0.8)`}>
                  <circle r="9.5" fill="#ffffff" />
                  <g transform="scale(0.85)">
                    <QuestArt kind={carrying} />
                  </g>
                  {quest?.id === "litter" && (
                    <text x="9" y="10" fontSize="8" fontWeight="900" fill={CORAL} textAnchor="middle">
                      {litterCount(quest)}
                    </text>
                  )}
                </g>
              )}
            </g>
            {ripples.map((r) => (
              <circle key={r.id} cx={seen(r).x} cy={seen(r).y} r="4" fill="none" stroke="#ffffff" strokeWidth={2} className="isle-ripple" />
            ))}
            {fx.map((f) => (
              <Fx key={f.id} kind={f.kind} {...seen(f)} />
            ))}
            <Clouds land={land} />
          </svg>

          {/* Name tags over each place: the main way to pick where to go. */}
          {PLACES.map((spot, i) => {
            const summit = i === SUMMIT;
            const locked = false;
            const done = summit ? card : stamps.includes(STAGES[i].id);
            const stands = buildingView(i, land);
            // Computer view: a building standing below the road keeps its sign low on its roof, off the road.
            const below = land && stands.y > seen(DOORS[i]).y;
            return (
              <div
                key={i}
                className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full justify-center pb-2"
                style={{ ...overMap(stands.x, stands.y - spot.height + (below ? 12 : -8)), width: land ? pct(166, view.w) : "46%" }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => goTo(i)}
                  className="hd-sign hd-press pointer-events-auto relative flex min-h-10 items-center gap-1.5 px-4 py-1 text-center"
                  style={SIGN_STYLES[i] ?? SIGN_BLUE}
                  aria-label={summit ? `靜思精舍${summitOpen && !card ? "，領通關賀卡" : ""}` : `${STAGES[i].place}，${STAGES[i].game}${done ? "，已蓋章" : ""}`}
                >
                  {/* The thin post the sign stands on. */}
                  <span className="hd-post absolute top-[calc(100%-1px)] left-1/2 h-2.5 w-[3px] -translate-x-1/2" aria-hidden="true" />
                  {locked && <LockIcon className="h-4 w-4 shrink-0" />}
                  <span className="flex flex-col items-center leading-tight">
                    <span className={`text-[15.5px] whitespace-nowrap ${locked ? "opacity-60" : ""}`}>
                      {summit ? (summitOpen && !card ? "領通關賀卡" : "靜思精舍") : STAGES[i].game}
                    </span>
                    {(!summit || (summitOpen && !card)) && (
                      <span className="text-[10.5px] tracking-[0.14em] whitespace-nowrap opacity-80">{summit ? "靜思精舍" : STAGES[i].place}</span>
                    )}
                  </span>
                  {done && (
                    <span
                      className="hd-stamp absolute -top-3 -right-3 flex h-7 w-7 rotate-[-12deg] items-center justify-center text-[13px] leading-none"
                      aria-hidden="true"
                    >
                      過
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {chat && (
            <div
              key={chat.id}
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
              style={overMap(bubbleEdge(130)(seen(chat.at).x), seen(chat.at).y - MAP_CHAR_H * VILLAGERS[chat.i].scale - 6)}
              role="status"
            >
              <span className="hd-bubble bubble-pop block w-max max-w-[13.5rem] px-3.5 py-2 text-sm leading-snug text-(--hd-navy)">
                <span className="mb-1 block">
                  <RoleChip tag={VILLAGERS[chat.i].tag} place={VILLAGERS[chat.i].place} />
                </span>
                {chat.text}
              </span>
            </div>
          )}
          {chat && (
            <BubbleTail key={`t${chat.id}`} {...overMap(seen(chat.at).x, seen(chat.at).y - MAP_CHAR_H * VILLAGERS[chat.i].scale - 6)} />
          )}

          {bubble && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
              style={overMap(bubbleEdge(110)(seen(where).x), seen(where).y - MAP_CHAR_H - 6)}
              role="status"
            >
              <span className="hd-bubble bubble-pop block px-3.5 py-2 text-sm whitespace-nowrap text-(--hd-navy)">
                {bubble}
              </span>
            </div>
          )}
          {bubble && <BubbleTail {...overMap(seen(where).x, seen(where).y - MAP_CHAR_H - 6)} />}

          {/* On a computer: a small key hint while standing at a door. */}
          {atDoor !== null && atDoor !== "hospital" && !bubble && !anySheet && (
            <div
              className="pointer-events-none absolute z-10 hidden -translate-x-1/2 lg:block"
              style={{ ...overMap(seen(where).x, seen(where).y + 8), marginTop: 18 }}
              aria-hidden="true"
            >
              <span className="hd-navy ui-rise flex items-center gap-1.5 py-1 pr-3 pl-1.5 text-xs whitespace-nowrap">
                <kbd className="rounded-full bg-white px-1.5 py-px font-sans text-[11px] font-bold text-(--hd-navy)">Enter</kbd>
                進去
              </span>
            </div>
          )}
        </div>
        </div>
      </main>

      {/* Computer HUD over the sea: the name and stamps top left, points, bags and sound top right. */}
      <div className="pointer-events-none fixed top-5 left-5 z-30 hidden lg:flex">
        <div className="hd-paper pointer-events-auto flex items-center gap-3 py-2 pr-2.5 pl-5" onPointerUp={dropPanelFocus}>
          <h1 className="hd-hand flex items-center gap-1 text-[32px] leading-none tracking-[0.08em]" style={{ color: NAVY }}>
            慈濟島
            <Sparkle className="h-4 w-4 -translate-y-3" />
            <Sparkle className="h-2.5 w-2.5 -translate-y-5" />
          </h1>
          <button type="button" onClick={() => setSheet("book")} className="hd-press flex h-10 items-center" aria-label={`集章冊，已蓋 ${stamps.length} 個章`}>
            <span className="hd-chip hd-chip-pink flex h-9 items-center gap-2 pr-3.5 pl-3">
              <span className="flex items-center gap-[4px]">
                {STAGES.map((s) => (
                  <span key={s.id} className={`h-[11px] w-[11px] rounded-full ${stamps.includes(s.id) ? "bg-(--tc-coral)" : "bg-white"}`} />
                ))}
              </span>
              <span className="text-[15px] text-(--hd-navy) tabular-nums">
                {stamps.length}/{STAGES.length}
              </span>
            </span>
          </button>
        </div>
      </div>
      <div className="pointer-events-none fixed top-5 right-5 z-30 hidden lg:flex">
        <div className="hd-paper pointer-events-auto flex items-center gap-2 rounded-full! p-1.5" onPointerUp={dropPanelFocus}>
          <button type="button" onClick={() => setSheet("closet")} aria-label={`福氣點 ${points} 點，去換衣服`} className="hd-press flex h-9 items-center">
            <PointsPill points={points} className="h-9 text-[14px]" />
          </button>
          <span
            className="hd-chip hd-chip-pink flex h-9 items-center gap-1 pr-3.5 pl-2 text-[14px] tabular-nums"
            style={{ color: NAVY }}
            aria-label={`福袋 ${foundBags.length} 個`}
          >
            <svg viewBox="-10 -12 20 22" className="h-5 w-5" aria-hidden="true">
              <Bag />
            </svg>
            福袋 {foundBags.length}/{BAG_COUNT}
          </span>
          <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "開啟音效" : "關閉音效"} className="hd-icon hd-press h-9 w-9">
            {muted ? <SpeakerOffIcon className="h-[18px] w-[18px]" /> : <SpeakerOnIcon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      {/* Key hints, bottom left. */}
      <div className="hd-paper pointer-events-none fixed bottom-5 left-5 z-20 hidden items-center gap-x-3 rounded-full! py-2 pr-4 pl-2.5 text-[13px] text-(--hd-navy) lg:flex" aria-hidden="true">
        <span><kbd className="isle-kbd px-1.5">方向鍵</kbd> / <kbd className="isle-kbd px-1.5">WASD</kbd> 走路</span>
        <span><kbd className="isle-kbd px-1.5">Enter</kbd> 進去</span>
        <span><kbd className="isle-kbd px-1.5">E</kbd> 說話</span>
        <span className="text-(--hd-text)/60">滾輪看看四周</span>
      </div>

      {/* Side panel on a computer: everything the phone keeps in the top and bottom bars. Folds to a tab. */}
      {!panelOpen && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="hd-paper hd-press fixed top-[84px] right-5 z-30 hidden w-11 flex-col items-center gap-2 py-4 text-[15px] text-(--hd-navy) lg:flex"
          aria-label="打開島上功能"
          aria-expanded={false}
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="tracking-[0.2em] [writing-mode:vertical-rl]">島上功能</span>
        </button>
      )}
      <aside
        className={`hd-paper hidden lg:fixed lg:top-[84px] lg:right-5 lg:bottom-5 lg:z-30 lg:w-[344px] lg:flex-col lg:gap-3.5 lg:overflow-y-auto lg:overscroll-contain lg:p-3 ${panelOpen ? "lg:flex" : ""}`}
        aria-label="島上功能"
        onPointerUp={dropPanelFocus}
      >
        <div className="-mb-1 flex items-center justify-between pl-1">
          <span className="text-sm text-(--hd-text)/60">島上功能</span>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            className="flex h-8 items-center gap-1 rounded-full px-3 text-sm text-(--hd-navy) transition duration-150 hover:bg-(--tc-cream-card)"
            aria-label="收起島上功能"
            aria-expanded={true}
          >
            收起
            <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
              <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <section className={`p-4 ${noteBox}`}>
          <SectionLabel>
            集章 <span className="tabular-nums">{stamps.length}/{STAGES.length}</span>
          </SectionLabel>
          <ul className="grid grid-cols-2 gap-1">
            {PLACES.map((_, i) => {
              const summit = i === SUMMIT;
              const done = summit ? card : stamps.includes(STAGES[i].id);
              const here = atDoor === i;
              return (
                <li key={i} className={summit ? "col-span-2" : ""}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    className={`group relative flex min-h-11 w-full items-center gap-2 rounded-[16px] px-1.5 py-1.5 text-left transition duration-150 hover:bg-white/70 active:translate-y-px ${here ? "bg-white" : ""}`}
                    aria-label={summit ? `靜思精舍${summitOpen && !card ? "，領通關賀卡" : ""}` : `${STAGES[i].place}，${STAGES[i].game}${done ? "，已蓋章" : ""}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center text-[13px] leading-none ${
                        done ? "hd-stamp rotate-[-10deg]" : "hd-stamp-empty"
                      }`}
                      aria-hidden="true"
                    >
                      {done ? "過" : i + 1}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className={`block text-[15px] ${summit ? "text-(--hd-coral-text)" : "text-(--hd-navy)"}`}>
                        {summit ? (summitOpen && !card ? "領通關賀卡" : "靜思精舍") : STAGES[i].game}
                      </span>
                      {!summit && <span className="block text-xs text-(--hd-text)/60">{STAGES[i].place}</span>}
                    </span>
                    {summit && (
                      <span className="shrink-0 pr-1 text-xs text-transparent transition-colors group-hover:text-(--hd-coral-text)" aria-hidden="true">
                        走過去
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => setSheet("book")}
            className="hd-btn mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 text-[16px] [&_svg]:h-5 [&_svg]:w-5"
          >
            <BookIcon />
            打開集章冊
          </button>
        </section>

        <section className={`p-4 ${cardBox}`}>
          <SectionLabel>目前任務</SectionLabel>
          {quest ? (
            <div className="hd-navy flex items-center gap-2 rounded-[18px]! py-2 pr-1.5 pl-3.5 text-[15px]" role="status">
              <span className="min-w-0 flex-1 leading-snug">{questStep(quest)}</span>
              <button
                type="button"
                onClick={giveUp}
                className="h-8 shrink-0 rounded-full bg-white px-3 text-xs text-(--hd-navy) transition duration-150 hover:bg-white/85"
                aria-label="放棄這個任務"
              >
                放棄
              </button>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-(--hd-navy)">島上的人頭上有<span className="hd-mark">小對話框</span>，就是需要幫忙。</p>
          )}
          <p className="mt-2 text-xs tabular-nums text-(--hd-text)/60">
            幫忙小任務 {questsDone.length}/{QUESTS.length}
          </p>
        </section>

        <section className={`p-4 ${noteBox}`}>
          <SectionLabel>朋友</SectionLabel>
          <FriendsBar
            total={friends.total}
            nick={nick}
            online={friends.online}
            room={friends.room}
            onWave={(g) => {
              friends.wave(g);
              say(`你跟大家說：「${g}」`);
            }}
          />
        </section>

        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "換衣服", icon: <ShirtIcon />, onClick: () => setSheet("closet"), on: sheet === "closet" },
            { label: "排行榜", icon: <TrophyIcon className="h-6 w-6" />, onClick: () => setSheet("board"), on: sheet === "board" },
            { label: "問阿福", icon: <TalkIcon />, onClick: askGuide, on: !!guide && guide.length > 0 },
            { label: "色彩模式", icon: <EyeIcon className="h-6 w-6" />, onClick: () => setSheet("color"), on: sheet === "color" },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.onClick}
              className={`hd-press flex min-h-20 flex-col items-center justify-center gap-1.5 text-[14px] ${b.on ? "hd-note" : "hd-card"}`}
              style={{ color: NAVY }}
            >
              <span className="hd-icon h-10 w-10 [&_svg]:h-5 [&_svg]:w-5">{b.icon}</span>
              {b.label}
            </button>
          ))}
        </div>

      </aside>
      </div>

      {toast && (
        <div className="hd-font pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4 lg:top-24 lg:right-(--isle-panel)" role="status">
          <span className="hd-coral bubble-pop flex items-center gap-2 py-2.5 pr-5 pl-3.5 text-[15px]">
            <Sparkle className="h-3.5 w-3.5 shrink-0" color="var(--hd-mark)" />
            {toast}
          </span>
        </div>
      )}

      {/* Bottom bar. */}
      <nav
        className="hd-paper hd-bar-bottom fixed inset-x-0 bottom-0 z-30 lg:hidden"
        aria-label="島上功能"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {[
            { label: "集章冊", icon: <BookIcon />, onClick: () => setSheet("book"), on: sheet === "book" },
            { label: "換衣服", icon: <ShirtIcon />, onClick: () => setSheet("closet"), on: sheet === "closet" },
            { label: "排行榜", icon: <TrophyIcon className="h-6 w-6" />, onClick: () => setSheet("board"), on: sheet === "board" },
            { label: "問阿福", icon: <TalkIcon />, onClick: askGuide, on: !!guide && guide.length > 0 },
            { label: "色彩模式", icon: <EyeIcon className="h-6 w-6" />, onClick: () => setSheet("color"), on: sheet === "color" },
          ].map((b) => (
            <button key={b.label} onClick={b.onClick} className="group flex min-h-12 flex-col items-center justify-center gap-1 py-1">
              <span
                className="hd-icon h-9 w-9 transition duration-200 group-active:scale-90 [&_svg]:h-5 [&_svg]:w-5"
                style={b.on ? ({ "--icon": CORAL } as CSSProperties) : undefined}
              >
                {b.icon}
              </span>
              <span className={`text-[12.5px] transition-colors ${b.on ? "text-(--hd-coral-text)" : "text-(--hd-navy)"}`}>{b.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {stagePlace && prompt !== null && (
        <Sheet title={stagePlace.place} onClose={() => setPrompt(null)}>
          <div className={`ui-rise relative mt-4 flex items-center gap-4 overflow-hidden py-5 pr-7 pl-4 ${noteBox}`}>
            <EdgeLine />
            <Stamp place={stagePlace.place} faded={!stamps.includes(stagePlace.id)} size={70} />
            <div className="min-w-0 text-[15px] leading-relaxed text-(--hd-navy)">
              <p className="hd-hand mb-1.5 text-[25px] leading-snug">{stagePlace.game}</p>
              <p>
                過關：<span className="hd-mark">{stagePlace.goal}</span>
              </p>
              <p>
                獎勵：<span className="hd-mark">{stagePlace.reward}</span>
              </p>
            </div>
          </div>
          {stamps.includes(stagePlace.id) && <p className="mt-2.5 text-center text-sm text-(--hd-coral-text)">這裡蓋過章了，還是可以再玩</p>}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => setPrompt(null)} className={secondaryBtn}>
              再逛逛
            </button>
            <Link href={stagePlace.href} onClick={() => setPrompt(null)} className={primaryBtn}>
              進去玩
            </Link>
          </div>
        </Sheet>
      )}

      {sheet === "book" && (
        <Sheet title="集章冊" onClose={() => setSheet(null)}>
          <p className="hd-hand mt-4 text-center text-[22px] text-(--hd-navy)">
            蓋了 <span className="hd-mark tabular-nums">{stamps.length} / {STAGES.length}</span> 個章
          </p>
          {/* Six stamp spots on a pink 懶人包 card. */}
          <ul className="hd-note relative mt-3 grid grid-cols-2 gap-x-2 gap-y-1 px-2 pt-3 pb-5">
            <li className="contents" aria-hidden="true">
              <EdgeLine />
            </li>
            {STAGES.map((s, i) => {
              const done = stamps.includes(s.id);
              return (
                <li
                  key={s.id}
                  className="ui-rise flex flex-col items-center gap-1.5 px-1.5 py-2.5 text-center"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <Stamp place={s.place} faded={!done} size={62} />
                  <p className="hd-hand-thin text-[16px]" style={{ color: NAVY }}>
                    {s.game}
                  </p>
                  <p className="text-xs leading-snug text-(--hd-text)/70">{s.goal}</p>
                </li>
              );
            })}
          </ul>
          <div className={`mt-4 p-4 ${cardBox}`}>
            <p className="hd-hand flex items-baseline justify-between text-[18px]" style={{ color: NAVY }}>
              幫忙小任務 <span className="text-sm tabular-nums">{questsDone.length}/{QUESTS.length}</span>
            </p>
            <ul className="mt-2.5 space-y-2">
              {QUESTS.map((q) => {
                const done = questsDone.includes(q.id);
                return (
                  <li key={q.id} className="flex items-center justify-between gap-2 text-[15px] leading-snug">
                    <span className={done ? "text-(--hd-navy)" : "text-(--hd-text)/60"}>{q.title}</span>
                    <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs ${done ? "bg-(--tc-coral) text-white" : quest?.id === q.id ? "bg-(--tc-blue) text-white" : "bg-white text-(--hd-text)/55"}`}>
                      {done ? "完成" : quest?.id === q.id ? "進行中" : "還沒"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <span className="hd-rule mt-3" aria-hidden="true" />
            <p className="pt-1.5 text-xs text-(--hd-text)/70">島上的人頭上有小對話框，就是需要幫忙。</p>
          </div>
          <div className={`mt-3 flex items-center gap-3 p-4 ${noteBox}`}>
            <svg viewBox="-12 -14 24 26" className="hd-portrait h-12 w-12 shrink-0 bg-white! p-1.5" aria-hidden="true">
              <Bag />
            </svg>
            <p className="text-sm leading-relaxed text-(--hd-text)/80">
              <b className="tabular-nums" style={{ color: NAVY }}>
                找福袋 {foundBags.length}/{BAG_COUNT}
              </b>
              <br />
              找齊可以換上彩虹氣球
            </p>
          </div>
          <div className={`mt-3 p-4 text-center text-sm leading-relaxed text-(--hd-navy) ${cardBox}`}>
            {card ? (
              <button onClick={() => setSheet("card")} className="min-h-10 underline decoration-wavy decoration-1 underline-offset-4" style={{ color: "var(--hd-coral-text)" }}>
                看我的通關賀卡
              </button>
            ) : (
              <>
                每蓋一個章，上山路旁就亮一盞燈。{STAGES.length} 盞燈都亮了，到靜思精舍領<span className="hd-mark">通關賀卡</span>
              </>
            )}
          </div>
          <button onClick={() => setSheet(null)} className={`mt-4 w-full ${primaryBtn}`}>
            關閉
          </button>
          <button
            onClick={() => {
              if (!window.confirm("要從頭再玩一次嗎？印章、福袋、小任務、賀卡和福氣點都會清掉，用福氣點換的衣服也會收回，其他造型會保留。")) return;
              resetIsland();
              window.location.reload();
            }}
            className="mt-2 min-h-10 w-full py-2 text-sm text-(--hd-text)/55 underline decoration-dotted underline-offset-4 active:text-(--hd-text)"
          >
            重新開始
          </button>
        </Sheet>
      )}

      {sheet === "abode" && (
        <Sheet title="靜思精舍" onClose={() => setSheet(null)}>
          <p className="hd-hand ui-rise mt-5 text-center text-[20px] leading-relaxed text-(--hd-navy)">{abodeLine}</p>
          <div className="mt-3">
            <LanternRow lit={stamps.length} />
          </div>
          <p className={`mt-3 p-4 text-center text-[15px] leading-relaxed text-(--hd-navy) ${noteBox}`}>
            {summitOpen ? (
              <>
                上山的 <span className="hd-mark">{STAGES.length} 盞燈</span>都亮了。
                <br />
                {card ? "通關賀卡已經領到了，隨時可以再看。" : "可以領通關賀卡了。"}
              </>
            ) : (
              <>
                路旁的燈亮了 <span className="hd-mark">{stamps.length} 盞</span>。
                <br />
                六個地方都玩過、燈全亮了，再上來領<span className="hd-mark">通關賀卡</span>。
              </>
            )}
          </p>
          {card ? (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button onClick={() => setSheet(null)} className={secondaryBtn}>
                再逛逛
              </button>
              <button onClick={() => setSheet("card")} className={primaryBtn}>
                看賀卡
              </button>
            </div>
          ) : (
            <button onClick={() => setSheet(null)} className={`mt-4 w-full ${primaryBtn}`}>
              好
            </button>
          )}
        </Sheet>
      )}

      {sheet === "card" && (
        <Sheet title="通關賀卡" onClose={() => setSheet(null)}>
          {/* Like a 懶人包 sheet: a pink card, a coral title, drawn asterisks and a wavy line. */}
          <div className="ui-rise mt-4">
          <div className="hd-note relative overflow-hidden px-4 pt-5 pb-6 text-center">
            <EdgeLine />
            <Sparkle className="absolute top-3 left-3 h-3.5 w-3.5" />
            <Sparkle className="absolute top-3 right-3 h-3.5 w-3.5" />
            <Sparkle className="absolute bottom-3 left-3 h-2.5 w-2.5" />
            <Sparkle className="absolute right-3 bottom-3 h-2.5 w-2.5" />
            <p className="text-sm tracking-[0.4em]" style={{ color: NAVY }}>
              慈濟島
            </p>
            <p className="hd-hand mt-1 text-[34px] tracking-widest" style={{ color: CORAL }}>闖關成功</p>
            <TitleRule className="mx-auto w-36" />
            <div className="mx-auto mt-2 flex h-36 w-36 items-end justify-center overflow-hidden rounded-full bg-white">
              <svg viewBox="-36 -80 72 84" className="h-32" aria-hidden="true">
                <Avatar look={{ ...look, accessories: toggleAccessory(look.accessories.filter((a) => a !== "medal"), "medal") }} />
              </svg>
            </div>
            <div className="mt-2 grid grid-cols-3 justify-items-center gap-2">
              {STAGES.map((s) => (
                <Stamp key={s.id} place={s.place} size={52} />
              ))}
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-(--hd-navy)">慈濟島六個地方都玩過了，把<span className="hd-mark">滿滿的福氣</span>帶回家！</p>
            <p className="mx-auto mt-2 w-fit px-4 pt-1 text-xs tabular-nums opacity-60">{new Date().toLocaleDateString("zh-TW")}</p>
          </div>
          </div>
          <p className="mt-3 text-center text-sm">可以截圖留念。另外，「通關金牌」可以戴了。</p>
          <button onClick={() => setSheet(null)} className={`mt-4 w-full ${primaryBtn}`}>
            好
          </button>
        </Sheet>
      )}

      {sheet === "board" && nick && (
        <BoardSheet nick={nick} look={look} earned={earned} onRename={() => setSheet("closet")} onClose={() => setSheet(null)} />
      )}

      {sheet === "giving" && (
        <GivingSheet
          points={points}
          given={given}
          onGive={(n) => {
            if (givePoints(n)) play(sound.win);
          }}
          onClose={() => setSheet(null)}
        />
      )}

      {(setup || sheet === "closet") && nick && (
        <Closet
          key={setup ? "setup" : "closet"}
          first={setup}
          nick={nick}
          look={look}
          isUnlocked={isUnlocked}
          points={points}
          owned={owned}
          onBuy={(item) => {
            if (!window.confirm(`用 ${item.price} 福氣點換「${item.name}」嗎？換了以後就一直是你的。`)) return;
            if (buyItem(item.key, item.price)) {
              play(sound.win);
              showToast(`換到${item.name}了`);
            }
          }}
          onClose={() => (setup ? closeSetup() : setSheet(null))}
          onDone={(next, name) => {
            saveCharacter(next, name);
            if (setup) closeSetup();
            else setSheet(null);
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

      {offerQuest && (
        <Sheet title={VILLAGERS[offerQuest.giver].name} onClose={() => setOffer(null)}>
          <div className={`ui-rise mt-4 flex items-start gap-3 p-4 ${cardBox}`}>
            <svg viewBox="-22 -68 44 42" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
              <Avatar look={VILLAGERS[offerQuest.giver].look} />
            </svg>
            <span className="min-w-0">
              <RoleChip tag={VILLAGERS[offerQuest.giver].tag} place={VILLAGERS[offerQuest.giver].place} />
              <span className="mt-1.5 block text-[16px] leading-relaxed text-(--hd-navy)">{offerQuest.ask}</span>
            </span>
          </div>
          <p className="mx-auto mt-3 w-fit px-3.5 py-1 text-center text-[15px] text-(--hd-navy)">
            幫完可以換上<span className="hd-mark">{accessoryName(offerQuest.reward)}</span>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => setOffer(null)} className={secondaryBtn}>
              等一下
            </button>
            <button
              onClick={() => {
                kiteShakes.current = 0;
                setQuest({ id: offerQuest.id, got: offerQuest.id === "lunch" || offerQuest.id === "meal" ? [offerQuest.id] : [] });
                setOffer(null);
                play(sound.click);
                if (offerQuest.id === "lunch") showToast("拿到便當了");
                if (offerQuest.id === "meal") showToast("拿到阿公的午餐了");
              }}
              className={primaryBtn}
            >
              好啊
            </button>
          </div>
        </Sheet>
      )}

      {thanksQuest && (
        <Sheet title="謝謝你！" onClose={() => setThanks(null)}>
          <div className={`ui-rise mt-4 flex items-start gap-3 p-4 ${cardBox}`}>
            <svg viewBox="-22 -68 44 42" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
              <Avatar look={VILLAGERS[thanksQuest.thanker].look} />
            </svg>
            <span className="min-w-0">
              <RoleChip tag={VILLAGERS[thanksQuest.thanker].tag} place={VILLAGERS[thanksQuest.thanker].place} />
              <span className="mt-1 block text-[16px] leading-relaxed text-(--hd-navy)">{thanksQuest.thanks}</span>
            </span>
          </div>
          <div className="mt-3 flex flex-col items-center text-center">
            <svg viewBox="-36 -78 72 82" className="h-28 w-28 rounded-full bg-(--tc-pink-card)" aria-hidden="true">
              <Avatar look={{ ...look, accessories: toggleAccessory(look.accessories.filter((a) => a !== thanksQuest.reward), thanksQuest.reward) }} />
            </svg>
            <p className="hd-hand mt-3 text-[22px]" style={{ color: CORAL }}>
              可以換上{accessoryName(thanksQuest.reward)}了
            </p>
            <p className="text-sm text-(--hd-text)/75">在「換衣服」的配件裡</p>
            <p className="mt-2 flex items-center gap-1.5 text-sm tabular-nums" style={{ color: "var(--hd-coral-text)" }}>
              <FuCoin className="h-4.5 w-4.5 text-[9px]" />+{QUEST_POINTS} 福氣點
            </p>
            <p className="hd-chip mt-2 px-4 py-1 text-sm tabular-nums" style={{ color: NAVY }}>
              幫忙小任務 {questsDone.length}/{QUESTS.length}
            </p>
          </div>
          <button onClick={() => setThanks(null)} className={`mt-4 w-full ${primaryBtn}`}>
            好
          </button>
        </Sheet>
      )}

      {celebrateStage >= 0 && (
        <Sheet title="過關了！" onClose={finishCelebration}>
          <div className="mt-5 flex flex-col items-center text-center">
            <div className="stamp-slam rounded-full shadow-[0_0_0_12px_var(--tc-pink-card)]">
              <Stamp place={STAGES[celebrateStage].place} size={110} />
            </div>
            <p className="hd-hand mt-5 text-[22px]" style={{ color: CORAL }}>
              蓋到「{STAGES[celebrateStage].place}」的章了</p>
            <p className="mt-1 text-[15px] text-(--hd-navy)">
              可以換上<span className="hd-mark">{STAGES[celebrateStage].reward}</span>了（在「換衣服」裡）
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm tabular-nums" style={{ color: "var(--hd-coral-text)" }}>
              <FuCoin className="h-4.5 w-4.5 text-[9px]" />+{STAMP_POINTS * toCelebrate.length} 福氣點
            </p>
            <div className="mt-3">
              <LanternRow lit={stamps.length} fresh={newLamps} />
            </div>
            <p className="hd-chip mt-2 px-4 py-1 text-sm tabular-nums" style={{ color: NAVY }}>
              {summitOpen ? "上山的燈全亮了！去靜思精舍領賀卡吧" : `上山路旁亮了 ${stamps.length} 盞燈，還有 ${STAGES.length - stamps.length} 盞`}
            </p>
          </div>
          <button
            onClick={() => {
              finishCelebration();
              play(sound.click);
            }}
            className={`mt-5 w-full ${primaryBtn}`}
          >
            好
          </button>
        </Sheet>
      )}

      {!setup && guideNow && guideNow.length > 0 && !sheet && prompt === null && !offer && !thanks && celebrateStage < 0 && (
        <Dialogue key={guideNow.join("|")} lines={guideNow} onDone={closeGuide} />
      )}
    </div>
  );
}
