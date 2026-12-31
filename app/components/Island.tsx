"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { DEFAULT_LOOK,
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
import { CloseIcon } from "./GameChrome";
import { CardActions } from "./CardActions";
import { ChatBox } from "./ChatBox";
import { FriendsBar, OtherPlayersLayer, WaveBubbles, usePresence } from "./OtherPlayers";
import type { ColorMode } from "./icons";
import { CareSheet, DailyList, GuideSheet, HallSheet, StageArt, VisitSheet, type Hint } from "./IslandPlaces";
import { useEasy } from "../lib/easy";
import { CinemaSheet, PlacesSheet, TourSheet, WordsSheet } from "./IslandExtras";
import {
  BubbleTail,
  CORAL,
  ConfirmSheet,
  FuCoin,
  GUIDE_LOOK,
  INK,
  LockIcon,
  NAVY,
  PointsPill,
  RoleChip,
  SectionLabel,
  Sheet,
  Sparkle,
  Stamp,
  TitleRule,
  cardBox,
  isTyping,
  noteBox,
  primaryBtn,
  secondaryBtn,
} from "./islandUi";
import {
  AbodeLights,
  BRIDGE,
  GIVING,
  GivingBox,
  Bag,
  Boat,
  Clouds,
  Critters,
  DESK,
  DayLight,
  EXTRAS,
  EXTRA_BASE,
  Fx,
  GUIDE_TAG,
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
  PLAYER_TAG_H,
  PlayerTag,
  QuestArt,
  QuestItem,
  StuckKite,
  RIVER,
  RoleTag,
  TRUNK,
  Target,
  VILLAGERS,
  Villagers,
  at,
  buildingView,
  Cinema,
  cinemaAt,
  WordBox,
  wordsAt,
  doorOf,
  walksAway,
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
import { GearIcon, SpeakerOffIcon, SpeakerOnIcon, TrophyIcon } from "./uiIcons";
import {
  BAG_COUNT,
  STAGES,
  collectBag,
  markStampsSeen,
  CARD_STAMPS,
  cardProgress,
  cardReady,
  readBags,
  readCard,
  readStamps,
  receiveCard,
  resetIsland,
  unseenStamps,
  type StampId,
} from "../lib/island";
import { readBest, syncBoard, syncGameBoard } from "../lib/board";
import { BoardRows, scoreUnit, type BoardState } from "./GameBoard";
import { QuestArrow, QuestMark, QuestSteps, QuestTrail, type QuestGoal } from "./QuestGuide";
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
  WATER_AT,
  errandOf,
  finishQuest,
  litterCount,
  nextStep,
  parseActive,
  questById,
  questStep,
  questSteps,
  readActiveText,
  readDone,
  readDoneToday,
  readyToHand,
  saveActive,
  visitsLeft,
  waterCount,
  whoAsks,
  type ActiveQuest,
  type QuestId,
} from "../lib/quests";
import {
  BAG_POINTS,
  CHALLENGE_POINTS,
  QUEST_AGAIN_POINTS,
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
import { DAILY_ALL_POINTS, NO_DAILY, dailySnapshot, markDaily, markTalk, parseDaily } from "../lib/daily";
import { sound } from "../lib/sound";

const START = TRUNK[0];
/** Every building on the map: the six stages, 靜思精舍, then EXTRAS. */
const SITES: { at: Point; height: number }[] = [...PLACES, ...EXTRAS];
/** Where to stand to go in: just in front of each building's door. */
const DOORS_BY_VIEW: Record<"tall" | "land", Point[]> = {
  tall: SITES.map((_, i) => doorOf(i, false)),
  land: SITES.map((_, i) => doorOf(i, true)),
};
const SUMMIT = STAGES.length;
const siteName = (i: number) => (i === SUMMIT ? "靜思精舍" : i >= EXTRA_BASE ? EXTRAS[i - EXTRA_BASE].name : STAGES[i].place);

/** Where to stand to use the 大竹筒. */
const GIVING_SPOT: Point = { x: GIVING.x + 2, y: GIVING.y + 10 };
/** Where to stand for the cinema: in front of the stools, to one side of the film. */
const cinemaSpot = (land: boolean): Point => nudge(cinemaAt(land), 20, 16, land);
const CINEMA_TAG: RoleTagStyle = { text: "露天電影院", bg: "var(--tc-navy)", fg: "#ffffff" };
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
  { x: 58, y: 452 },
  { x: 452, y: 628 },
  { x: 292, y: 250 },
  { x: 326, y: 194 },
  { x: 206, y: 692 },
];

/** 阿福 stands beside the desk by the dock, off the main path. */
const guideAt = (land: boolean): Point => nudge(DESK, 25, 2, land);
/** In front of the 靜思語 stall. */
const wordsSpot = (land: boolean): Point => nudge(wordsAt(land), 2, 12, land);
const GIVING_TAG: RoleTagStyle = { text: "投竹筒", bg: "var(--tc-coral)", fg: "#ffffff" };
const SPEED = 130;

const LOOK_KEY = "island:look";
/** Where the player stood, this visit. ("3": the oval island; older spots are on another map.) */
const POS_KEY = "island:pos3";
const INTRO_KEY = "island:intro";
/** Set once the player has seen (or skipped) the tour of the island. */
const TOUR_KEY = "island:tour";
const NICK_KEY = "island:nick";
/** Set once the player has been through 設定角色 (or skipped it). */
const SETUP_KEY = "island:setup";

/** Board and writing colours of a place sign (.hd-sign). */
const signColor = (bg: string, fg: string) => ({ "--sign-bg": bg, "--sign-fg": fg }) as CSSProperties;
const SIGN_PINK = signColor("var(--tc-pink-card)", "var(--tc-blue)");
const SIGN_CREAM = signColor("var(--tc-cream-card)", "var(--tc-blue)");
const SIGN_YELLOW = signColor("var(--tc-yellow)", "var(--tc-ink)");
const SIGN_BLUE = signColor("var(--tc-blue)", "#ffffff");
/** The 懶人包's pink / cream / blue boards, one per place sign in SITES order. */
const SIGN_STYLES = [SIGN_PINK, SIGN_CREAM, SIGN_BLUE, SIGN_CREAM, SIGN_PINK, SIGN_BLUE, signColor("var(--tc-coral)", "#ffffff"), SIGN_YELLOW, SIGN_YELLOW];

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
const PHONE_VIEW_W = 290;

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
const DOOR_REACH = 30;
const TALK_REACH = 46;
/** Closer than this, someone tapped answers right away; from farther off, the player walks over first. */
const TALK_NEAR = 38;

type Need = StampId | "bags" | "card" | `quest:${QuestId}`;
/** Where a walk ends: a building (SITES index), the 大竹筒, 阿福, the kite tree, an errand item to pick up, or an islander to talk to. */
type Stop = number | "giving" | "guide" | "cinema" | "words" | "kite-tree" | { pick: string } | { meet: number } | null;
/** What Enter and E would do right here. */
type Near = { stop: Exclude<Stop, null>; label: string };
const LITTER_KINDS: QuestThing[] = ["can", "paper", "bottle"];
/** What an errand still has lying on the map. */
function itemsOf(q: ActiveQuest | null): { item: string; kind: QuestThing; at: Point }[] {
  if (!q) return [];
  const all: { item: string; kind: QuestThing; at: Point }[] =
    q.id === "glasses"
      ? [{ item: "glasses", kind: "glasses", at: GLASSES_AT }]
      : q.id === "cane"
        ? [{ item: "cane", kind: "cane", at: CANE_AT }]
        : q.id === "kite" && q.got.includes("kite-down")
          ? [{ item: "kite", kind: "kite", at: KITE_DOWN }]
          : q.id === "litter"
            ? LITTER_AT.map((at, n) => ({ item: `litter${n}`, kind: LITTER_KINDS[n % LITTER_KINDS.length], at }))
            : q.id === "water"
              ? WATER_AT.map((at, n) => ({ item: `water${n}`, kind: "water" as const, at }))
              : [];
  return all.filter((x) => !q.got.includes(x.item));
}
/** What the player has in hand for the errand, drawn beside them. */
function inHand(q: ActiveQuest | null): QuestThing | null {
  if (!q) return null;
  if (q.id === "lunch" || q.id === "meal") return "lunch";
  if (q.id === "book" || q.id === "water" || q.id === "note") return q.id;
  if (q.id === "visit") return "heart";
  if (q.id === "litter") return litterCount(q) > 0 ? "can" : null;
  return q.got.includes(q.id) ? q.id : null;
}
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
  ...(Object.fromEntries(QUESTS.flatMap((q) => (q.reward ? [[q.reward, `quest:${q.id}`]] : []))) as Partial<Record<AccessoryId, Need>>),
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
  // The last look with nothing unpaid in it, to go back to when the player decides not to buy.
  const [settled, setSettled] = useState(look);
  const [name, setName] = useState(nick);
  const [nameError, setNameError] = useState<string | null>(null);
  const [tab, setTab] = useState<ClosetTab>("衣服");
  const nameBox = useRef<HTMLInputElement>(null);
  /** `d` without things tried on but not bought: what they replaced comes back. */
  const without = (d: Look, items: ShopItem[]) =>
    items.reduce<Look>((now, item) => {
      if (item.key.startsWith("outfit:")) {
        const before = OUTFITS.find((o) => o.id === settled.outfit);
        const mine = before && (!before.price || owned.includes(`outfit:${before.id}` as ItemKey));
        return { ...now, outfit: mine ? before.id : DEFAULT_LOOK.outfit };
      }
      const id = item.key.slice("accessory:".length) as AccessoryId;
      const kept = toggleAccessory(settled.accessories, id);
      const accessories = settled.accessories
        .filter((a) => a !== id && !kept.includes(a))
        .reduce((worn, a) => {
          const back = worn.includes(a) ? worn : toggleAccessory(worn, a);
          return worn.every((w) => back.includes(w)) ? back : worn;
        }, now.accessories.filter((a) => a !== id));
      return { ...now, accessories };
    }, d);
  const done = () => {
    const problem = nameProblem(name);
    if (problem) {
      setNameError(problem);
      nameBox.current?.focus();
      return;
    }
    onDone(without(draft, toBuy), tidyName(name));
  };
  const set = (patch: Partial<Look>) => {
    if (toBuy.length === 0) setSettled(draft);
    setDraft((d) => ({ ...d, ...patch }));
  };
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
            onKeyDown={(e) => {
              // Enter finishes, but not the Enter that picks a word in a Chinese input method.
              if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              if (toBuy.length) e.currentTarget.blur();
              else done();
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
      <div className="sticky top-[41px] z-9 -mx-1 mt-3 bg-white pt-1 pb-1.5">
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
            <span className="flex shrink-0 items-center gap-1.5">
              {points < item.price && <span className="px-1 text-xs text-(--hd-coral-text) tabular-nums">還差 {item.price - points} 點</span>}
              <button type="button" aria-label={`不換${item.name}`} onClick={() => setDraft((d) => without(d, [item]))} className="hd-btn-2 min-h-11 px-4 py-2 text-[15px]">
                不換
              </button>
              {points >= item.price && (
                <button type="button" aria-label={`換取${item.name}`} onClick={() => onBuy(item)} className="hd-btn min-h-11 px-4 py-2 text-[15px]">
                  換取
                </button>
              )}
            </span>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onClose} className={secondaryBtn}>
            {first ? "先逛逛" : "取消"}
          </button>
          <button
            data-primary
            onClick={done}
            className={primaryBtn}
          >
            {toBuy.length > 0 ? (first ? "不換，出發" : "不換，完成") : first ? "出發" : "完成"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

/** 島上排行榜: one tab by 福氣點 earned, and one for every game. Each is read when its tab is opened. */
function BoardSheet({ nick, look, earned, easy, onRename, onClose }: { nick: string; look: Look; earned: number; easy: boolean; onRename: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<"points" | StampId>("points");
  const [boards, setBoards] = useState<Partial<Record<"points" | StampId, BoardState>>>({});
  const board = boards[tab] ?? null;
  useEffect(() => {
    let gone = false;
    const put = (b: BoardState) => !gone && setBoards((all) => ({ ...all, [tab]: b }));
    (tab === "points" ? syncBoard(nick, look, earned) : syncGameBoard(tab, easy)).then(put).catch(() => put("error"));
    return () => {
      gone = true;
    };
  }, [tab, nick, look, earned, easy]);
  const unit = tab === "points" ? "點" : scoreUnit(tab);
  const place = board && board !== "error" && board.mine ? `第 ${board.mine.place} 名，` : "";
  return (
    <Sheet title="排行榜" onClose={onClose}>
      <div className="mt-4 grid grid-cols-3 gap-1.5" role="group" aria-label="看哪一個排行榜">
        {[{ id: "points" as const, game: "福氣點" }, ...STAGES].map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={tab === x.id}
            onClick={() => setTab(x.id)}
            className={`min-h-11 px-1 text-[15px] whitespace-nowrap ${x.id === "points" ? "col-span-3" : ""} ${tab === x.id ? "hd-picked" : "hd-option text-(--hd-navy)"}`}
          >
            {x.game}
          </button>
        ))}
      </div>
      <div className={`mt-3 flex items-center gap-3 p-3.5 ${noteBox}`}>
        <svg viewBox="-22 -72 44 46" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
          <Avatar look={look} />
        </svg>
        <div className="min-w-0 flex-1 leading-snug">
          <p className="truncate text-[17px] text-(--hd-navy)">{nick}</p>
          <p className="text-sm text-(--hd-text)/75 tabular-nums">
            {tab === "points" ? `${place}累積 ${earned} 福氣點` : readBest(tab, easy) > 0 ? `${place}最高 ${readBest(tab, easy)} ${unit}` : "還沒玩過這一個"}
          </p>
        </div>
        <button type="button" onClick={onRename} className="hd-btn-2 min-h-10 shrink-0 px-3.5 text-sm">改名字</button>
      </div>
      <BoardRows board={board} unit={unit} empty={tab === "points" ? "還沒有人上榜。去玩一局、撿個福袋，就是第一名。" : "還沒有人上榜，去玩一局就是第一名。"} />
      <p className="mt-3 text-center text-xs leading-relaxed text-(--hd-text)/75">
        {tab === "points" ? "依照累積拿到的福氣點排名，換衣服或投竹筒都不會扣名次。" : easy ? "這是長輩模式的排名，和一般模式分開算。" : "用每個人最高的一次成績排名。"}
      </p>
      <button data-primary onClick={onClose} className={`mt-4 w-full ${primaryBtn}`}>關閉</button>
    </Sheet>
  );
}

/** The 大竹筒: gives 福氣點, never money. */
function GivingSheet({ points, given, onGive, onClose }: { points: number; given: number; onGive: (n: number) => void; onClose: () => void }) {
  const [thanked, setThanked] = useState(0);
  return (
    <Sheet title="投竹筒" onClose={onClose}>
      <div className={`mt-4 flex flex-col items-center p-4 text-center ${noteBox}`}>
        <svg viewBox="-22 -47 44 51" className="h-28" aria-hidden="true">
          <GivingBox />
        </svg>
        <p className="hd-hand mt-2 text-[20px] text-(--hd-navy)" role="status">
          {thanked ? `感恩你，投進了 ${thanked} 點` : "每天一點點，也能幫助人"}
        </p>
        <p className="mt-1 text-sm text-(--hd-text)/75 tabular-nums">你一共投了 {given} 點，手上還有 {points} 點</p>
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
      <button data-primary onClick={onClose} className={`mt-4 w-full ${secondaryBtn}`}>關閉</button>
    </Sheet>
  );
}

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

/** Picks one at random; only call from events, timers and effects. */
function pick<T>(list: T[], not?: T): T {
  const pool = list.length > 1 && not !== undefined ? list.filter((x) => x !== not) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** One of a list, the same all day, so it does not change while a sheet is open. */
const pickToday = <T,>(list: T[]) => list[new Date().getDate() % list.length];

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
  "過關拿到的新衣服和配件，在「換衣服」裡可以穿上。",
  "碼頭進來的廣場旁邊有一個大竹筒，可以把福氣點投進去分享。",
  "想看誰的福氣點最多，可以打開「排行榜」。",
  "字太小或顏色看不清楚，可以到「設定」調整。",
  "幫過的忙，隔天還可以再幫一次。",
  "每個遊戲都有挑戰目標，達到了福氣點會多一些。",
  "藍色名牌的是一起玩的朋友，白色名牌的是島上的人。",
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
  if (p.y < 330) return "上山的路邊";
  if (p.y < 580) return "靜思堂和長照據點那一帶";
  if (p.y < 800) return "河的南邊";
  return "碼頭附近";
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
    "我家在大愛屋，屋頂是綠色的那間。",
  ],
  book: [
    "書軒很安靜，坐下來翻一翻書吧。",
    "今天有人來找一本很舊的書，還真的有。",
    "看完的書，記得放回原位喔。",
    "外面的小桌子曬得到太陽，很舒服。",
  ],
  youth: [
    "大竹筒就在旁邊，投一點福氣點也很好。",
    "我的包頭是早上自己梳的。",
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
    "據點這邊人多，很熱鬧。",
    "有空來陪我泡茶。",
    "我以前走路也很快喔。",
  ],
  bridge: [
    "等一下大家要一起動一動。",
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

/** 重新開始, out in the open on every screen size; it always asks first. */
function RestartButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group pointer-events-auto flex h-10 shrink-0 items-center">
      <span className="hd-chip flex h-8 items-center gap-1.5 px-3 text-[13px] whitespace-nowrap text-(--hd-navy) transition duration-150 group-active:translate-y-px lg:h-9 lg:text-[14px]">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.2 5.2A5.6 5.6 0 1 1 2.4 8.6M3 2.2v3.2h3.2" />
        </svg>
        重新開始
      </span>
    </button>
  );
}

/** One lantern for each stamp the 通關賀卡 needs, for sheets; `fresh` ones pulse. */
function LanternRow({ lit, fresh = [] }: { lit: number; fresh?: number[] }) {
  return (
    <div className="flex justify-center gap-2" role="img" aria-label={`領賀卡的燈亮了 ${Math.min(lit, CARD_STAMPS)} 盞，共 ${CARD_STAMPS} 盞`}>
      {Array.from({ length: CARD_STAMPS }, (_, i) => (
        <svg key={i} viewBox="-8 -24 16 26" className="h-10 w-6" aria-hidden="true">
          {i < lit && <circle cx="0" cy="-15" r="7" fill="var(--tc-yellow)" opacity={0.55} className={fresh.includes(i) ? "isle-lamp-new" : undefined} />}
          <rect x="-0.8" y="-11" width="1.6" height="11.5" rx="0.8" fill={i < lit ? "var(--tc-blue)" : INK} />
          <rect x="-3.6" y="-19" width="7.2" height="8" rx="2.6" fill={i < lit ? CORAL : "var(--tc-pink-card)"} />
          <rect x="-1.8" y="-21" width="3.6" height="1.8" rx="0.9" fill={i < lit ? "var(--tc-blue)" : INK} />
        </svg>
      ))}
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
  const easy = useEasy();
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
  /** The one-line how-to on a first visit, until it is closed. */
  const [hintGone, setHintGone] = useState(false);

  const summitOpen = cardReady(stamps);
  /** The card carries the stamps earned so far. */
  const cardStages = STAGES.filter((s) => stamps.includes(s.id));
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
  const DOORS = DOORS_BY_VIEW[land ? "land" : "tall"];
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
  /** Walking up the screen: the player is seen from behind. */
  const [away, setAway] = useState(false);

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
  const [sheet, setSheet] = useState<"closet" | "book" | "color" | "card" | "abode" | "board" | "giving" | "guide" | "hall" | "care" | "cinema" | "words" | "tour" | "places" | null>(null);
  /** A yes / no question on top of everything else. */
  const [confirm, setConfirm] = useState<{ title: string; body: string; yes: string; run: () => void } | null>(null);
  /** The older person being visited for 陪長輩聊天. */
  const [visiting, setVisiting] = useState<number | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // Errands: the one under way, and those done. Changes on this page live in state.
  const savedQuest = useStored(readActiveText);
  const [questNow, setQuestNow] = useState<ActiveQuest | null | undefined>(undefined);
  const quest = useMemo(() => (questNow !== undefined ? questNow : parseActive(savedQuest)), [questNow, savedQuest]);
  const savedDone = useStored(() => readDone().join(","));
  const [doneNow, setDoneNow] = useState<QuestId[] | null>(null);
  const questsDone = useMemo(() => doneNow ?? (savedDone ? (savedDone.split(",") as QuestId[]) : []), [doneNow, savedDone]);
  const savedToday = useStored(() => readDoneToday().join(","));
  const [todayNow, setTodayNow] = useState<QuestId[] | null>(null);
  const doneToday = useMemo(() => todayNow ?? (savedToday ? (savedToday.split(",") as QuestId[]) : []), [todayNow, savedToday]);
  const dailyText = useSyncExternalStore(subscribePoints, dailySnapshot, () => "");
  const daily = useMemo(() => (dailyText ? parseDaily(dailyText) : NO_DAILY), [dailyText]);
  /** An errand being offered, and one just finished (for the thank-you sheet). */
  const [offer, setOffer] = useState<QuestId | null>(null);
  const [thanks, setThanks] = useState<{ id: QuestId; points: number; first: boolean } | null>(null);
  const kiteShakes = useRef(0);
  /** True while a villager stands still waiting for the player to walk over. */
  const questHold = useRef(false);
  /** Villagers with an errand to offer: only while nothing else is under way. */
  const asking = useMemo(
    () => (quest ? [] : whoAsks(questsDone, doneToday)),
    [quest, questsDone, doneToday]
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

  /** One of today's small goals got done: say so. */
  const dailyDone = useCallback(
    (n: number) => {
      if (n > 0) later(() => showToast(n > DAILY_ALL_POINTS ? `今天的小任務全部完成，+${n} 福氣點` : `今天的小任務完成一項，+${n} 福氣點`), 600);
    },
    [later, showToast]
  );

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
  // New here: 阿福's tour, once, after the character is set up. 問阿福 opens it again.
  const tourSeen = useStored(() => readPref(TOUR_KEY) ?? "", "1") === "1";
  const [tourDone, setTourDone] = useState(false);
  const tour = sheet === "tour" || (!tourSeen && !tourDone && !setup && toCelebrate.length === 0 && sheet === null);
  const closeTour = () => {
    writePref(TOUR_KEY, "1");
    setTourDone(true);
    setSheet((x) => (x === "tour" ? null : x));
  };
  /** Clears the island's progress, after asking. */
  const askRestart = () => {
    setSheet(null);
    setConfirm({
      title: "重新開始",
      body: "要從頭再玩一次嗎？印章、福袋、小任務、賀卡和福氣點都會清掉，用福氣點換的衣服也會收回，其他造型會保留。",
      yes: "清掉重來",
      run: () => {
        resetIsland();
        window.location.reload();
      },
    });
  };
  const showHint = !introSeen && !hintGone && !setup && !tour;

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
  /** The finger (or mouse) on the map now, and whether it has slid far enough not to be a tap. */
  const drag = useRef<{ x: number; y: number; cam: number; moved: boolean; onMap: boolean } | null>(null);
  const slid = useRef(false);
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
      const first = !questsDone.includes(id);
      const out = finishQuest(id);
      setDoneNow(out.done);
      setTodayNow(out.doneToday);
      setQuestNow(null);
      setThanks({ id, points: out.points, first });
      dailyDone(markDaily("help"));
      play(sound.win);
    },
    [dailyDone, play, questsDone]
  );

  /** Picks up an errand item, if it still belongs to the errand under way. */
  const pickUp = useCallback(
    (item: string) => {
      if (!quest || !itemsOf(quest).some((x) => x.item === item)) return;
      const next = { ...quest, got: [...quest.got, item] };
      setQuest(next);
      play(sound.match);
      if (item === "glasses") say("找到了！拿去給阿嬤吧。");
      else if (item === "kite") say("拿到風箏了，還給小朋友吧。");
      else if (item === "cane") say("找到拐杖了，拿去給阿公吧。");
      else if (quest.id === "water") {
        const n = waterCount(next);
        say(n >= WATER_AT.length ? "都澆好了，回去跟香積志工說一聲。" : `澆好一排了（${n}/${WATER_AT.length}）`);
      } else {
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
      const item = itemsOf(quest).find((x) => near(x.at))?.item;
      if (quest && item && once(`${quest.id}:${item}`)) pickUp(item);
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
      if (stop === "giving" || stop === "guide" || stop === "cinema" || stop === "words") return setSheet(stop);
      if (stop === "kite-tree") return say("就是這棵樹，搖一搖！");
      if (typeof stop === "object") {
        if ("pick" in stop) return pickUp(stop.pick);
        if (questHold.current) {
          questHold.current = false;
          villagerHold.current = null;
        }
        return talkRef.current(stop.meet);
      }
      if (stop === RECYCLE_STOP && quest?.id === "litter" && readyToHand(quest)) return completeQuest("litter");
      if (stop >= EXTRA_BASE) return setSheet(EXTRAS[stop - EXTRA_BASE].id);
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

  /** The latest talkNow(), for what happens once the player has walked over. */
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
      if (dist > 0.5) setAway(walksAway(dx, dy, landRef.current));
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
  const cardRef = useRef<HTMLDivElement>(null);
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

  const goTo = (stop: number | "giving" | "guide" | "cinema" | "words" | "kite-tree") => {
    const spot = stop === "giving" ? GIVING_SPOT : stop === "cinema" ? cinemaSpot(land) : stop === "words" ? wordsSpot(land) : stop === "guide" ? beside(guideAt(land), 15, 5) : stop === "kite-tree" ? beside(KITE_TREE, 27, 4) : DOORS[stop];
    if (Math.hypot(spot.x - where.x, spot.y - where.y) < 6 && !walk) return arrive(posRef.current, stop);
    walkTo(spot, stop);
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
      setAway(sy < 0 && !sx);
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

  /** Standing by the kite tree, close enough to shake it. */
  const nearKiteTree = (p: Point) => {
    const under = beside(KITE_TREE, 8, 6);
    return Math.hypot(under.x - p.x, under.y - p.y) < 34;
  };

  const questLive = useRef(quest);
  useEffect(() => {
    questLive.current = quest;
  }, [quest]);
  const kiteInTree = beside(KITE_TREE, KITE_IN_TREE.x - KITE_TREE.x, KITE_IN_TREE.y - KITE_TREE.y);
  /** Beside the tree with the kite still up there: the buttons say 「搖一搖」. */
  const canShake = quest?.id === "kite" && !quest.got.includes("kite-down") && !walk && nearKiteTree(where);

  /** One shake of the tree the kite is stuck in; after a few, it drops. */
  const shakeTree = () => {
    if (quest?.id !== "kite" || quest.got.includes("kite-down")) return;
    // Tree and kite rock together.
    mapRef.current?.querySelectorAll('[data-item="kite-tree"], [data-kite-tree]').forEach((el) => poke(el, "isle-shake"));
    spawn("leaf", beside(KITE_TREE, 4, -18), 1500);
    kiteShakes.current += 1;
    if (kiteShakes.current >= KITE_SHAKES) {
      // Lets the tree finish rocking first; until then more shakes do nothing.
      if (kiteShakes.current > KITE_SHAKES) return;
      play(sound.click);
      later(() => {
        kiteShakes.current = 0;
        // Given up in the meantime: nothing to drop.
        const now = questLive.current;
        if (now?.id !== "kite" || now.got.includes("kite-down")) return;
        setQuest({ ...now, got: [...now.got, "kite-down"] });
        play(sound.match);
        say("風箏掉下來了！");
      }, 450);
    } else {
      play(sound.click);
      say(kiteShakes.current === 1 ? "風箏動了一下……" : "再搖一下！");
    }
  };

  const isClose = (p: Point, reach: number) => Math.hypot(p.x - posRef.current.x, p.y - posRef.current.y) < reach;

  /** Walks over to islander i, who waits, and talks on arrival. Right next to them already: talks at once. */
  const talkTo = (i: number) => {
    const spot = villagerAt.current[i];
    if (!spot || !VILLAGERS[i]) return;
    if (isClose(spot, TALK_NEAR) && !walk) return talkNow(i);
    walkTo(beside(spot, seen(posRef.current).x < seen(spot).x ? -15 : 15, 3), { meet: i });
    villagerHold.current = i;
    questHold.current = true;
  };

  /** Talks to islander i, standing next to them: a hand-in, a visit, an errand to offer, or a passing line. */
  const talkNow = (i: number) => {
    const vl = VILLAGERS[i];
    dailyDone(markTalk(i));
    let text: string | null = null;
    if (quest) {
      const cur = questById(quest.id);
      if (quest.id === "visit" && visitsLeft(quest).includes(i)) {
        play(sound.click);
        return setVisiting(i);
      }
      if (readyToHand(quest) && cur.thanker === i && quest.id !== "litter") return completeQuest(quest.id);
      if (cur.giver === i) text = cur.waiting;
    } else {
      const ask = asking.includes(i) ? errandOf(i, questsDone, doneToday) : undefined;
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
    talkRef.current = talkNow;
  });

  /** 「帶我去」: walks to the next step of the errand under way. */
  const leadOn = (q: ActiveQuest | null = quest) => {
    if (!q) return;
    const step = nextStep(q, posRef.current);
    if (step === "station") return goTo(RECYCLE_STOP);
    if (step === "kite-tree") return tapKiteTree();
    if ("meet" in step) return talkTo(step.meet);
    walkTo(step.at, { pick: step.pick });
  };

  /** Where the errand wants you now, for the marker, the trail and the arrow. */
  const questGoal = (): QuestGoal | null => {
    if (!quest) return null;
    const step = nextStep(quest, posRef.current);
    if (step === "station") return { at: DOORS[RECYCLE_STOP], up: 10 };
    if (step === "kite-tree") return { at: beside(KITE_TREE, 0, 4), up: 52 };
    if ("pick" in step) return { at: step.at, up: 16 };
    const at = villagerAt.current[step.meet];
    return at ? { at, up: MAP_CHAR_H * VILLAGERS[step.meet].scale + 6 } : null;
  };
  const questRoute = (to: Point): Point[] => {
    const g = getGrid();
    const from = posRef.current;
    if (!g || Math.hypot(to.x - from.x, to.y - from.y) < 26) return [];
    return [from, ...(findRoute(g, from, to, canStand) ?? [])];
  };
  /** The arrow's few words: who, or what, is over there. */
  const questLabel = () => {
    if (!quest) return "";
    const step = nextStep(quest);
    if (step === "station") return "環保站";
    if (step === "kite-tree") return "風箏在這邊";
    if ("meet" in step) return VILLAGERS[step.meet].name;
    return { glasses: "找眼鏡", cane: "找拐杖", kite: "撿風箏", water: "澆水" }[quest.id as string] ?? "撿垃圾";
  };

  const tapKiteTree = () => {
    if (nearKiteTree(posRef.current) && !walk) return shakeTree();
    goTo("kite-tree");
  };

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
      if (item === "kite-tree") return tapKiteTree();
      const spot = itemsOf(quest).find((x) => x.item === item)?.at;
      if (!spot) return;
      if (isClose(spot, TOUCH) && !walk) return touch(posRef.current);
      return walkTo(spot);
    }
    if (kind === "villager") return talkTo(Number(hit!.getAttribute("data-villager")));
    if (kind === "tree") {
      const kiteStuck = quest?.id === "kite" && !quest.got.includes("kite-down");
      const tapped = seen(p);
      const tree = seen(KITE_TREE);
      if (kiteStuck && Math.abs(tapped.x - tree.x) < 18 && tapped.y > tree.y - 36 && tapped.y < tree.y + 6) {
        return tapKiteTree();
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
    if (kind === "npc") return goTo("guide");
    if (kind === "building") return goTo(Number(hit!.getAttribute("data-stop")));
    if (kind === "extra") return goTo(EXTRA_BASE + EXTRAS.findIndex((x) => x.id === hit!.getAttribute("data-extra")));
    if (kind === "giving" || kind === "cinema" || kind === "words") return goTo(kind);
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

  const closeHint = () => {
    writePref(INTRO_KEY, "1");
    setHintGone(true);
  };

  const giveUp = () => {
    if (!quest) return;
    setConfirm({
      title: "先不做了嗎？",
      body: `不做「${questById(quest.id).title}」了嗎？之後還可以再接。`,
      yes: "先不做",
      run: () => {
        kiteShakes.current = 0;
        setQuest(null);
      },
    });
  };
  /** The errand under way: whose it is, every step, and a button that walks there. */
  const questCard = quest && (
    <div className="hd-font hd-navy ui-rise rounded-[20px]! p-2.5 pl-3.5" role="status">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[13px] text-(--hd-mark)">{questById(quest.id).title}</p>
          <QuestSteps steps={questSteps(quest)} only={easy} />
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5">
          <button type="button" onClick={() => leadOn()} className="hd-coral min-h-10 px-4 text-[15px] transition duration-150 active:opacity-80 lg:hover:opacity-90">
            {canShake ? "搖一搖" : "帶我去"}
          </button>
          <button type="button" onClick={giveUp} className="min-h-8 rounded-full px-2 text-[13px] text-white/85 underline underline-offset-2 active:text-white" aria-label="放棄這個任務">
            先不做
          </button>
        </div>
      </div>
    </div>
  );

  /** The first-visit how-to. On a phone it hangs under the top bar, clear of the buttons at the bottom. */
  const hintCard = showHint && (
    <div className="hd-font hd-note ui-rise flex w-full max-w-sm items-center gap-2 py-2.5 pr-1.5 pl-4 text-[14.5px] leading-snug text-(--hd-navy)" role="status">
      <span className="flex-1">{land ? "用方向鍵或點地上走路，走到門口按 Enter 就能進去。" : "點地上就會走過去，點招牌會走到門口。"}有問題，找碼頭旁的阿福。</span>
      <button type="button" onClick={closeHint} aria-label="關閉說明" className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--tc-blue) hover:bg-white/70 active:scale-95">
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );

  const missingBags = BAGS.filter((_, i) => !foundBags.includes(i));
  /** 阿福's answer to 「接下來去哪裡」. */
  const stageLeft = STAGES.findIndex((s) => !stamps.includes(s.id));
  const nextHint: Hint = quest
    ? { text: `你正在${questById(quest.id).title}：${questStep(quest)}。`, go: () => leadOn() }
    : summitOpen && !card
      ? { text: "已經可以領通關賀卡了，上山到靜思精舍走走吧。", go: () => goTo(SUMMIT) }
      : stageLeft >= 0
        ? { text: `可以去${STAGES[stageLeft].place}玩「${STAGES[stageLeft].game}」，${STAGES[stageLeft].goal}就能蓋章。`, go: () => goTo(stageLeft) }
        : { text: "六個地方都過關了，試試看每個遊戲的挑戰目標，或去找島上的人聊聊。" };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const view = viewSize(land);
  /** CSS left/top of a view point (not a map point) over the map. */
  const overMap = (x: number, y: number) => ({ left: pct(x, view.w), top: pct(y, view.h) });
  /** Speech bubbles stay this far (view units) from the map's left and right ends. */
  const bubbleEdge = (half: number) => (x: number) => Math.min(Math.max(x, half), view.w - half);
  const carrying = inHand(quest);
  const offerQuest = offer ? questById(offer) : null;
  const thanksQuest = thanks ? questById(thanks.id) : null;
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

  const anySheet = setup || tour || !!sheet || prompt !== null || !!offer || !!thanks || !!confirm || visiting !== null || celebrateStage >= 0;
  /** The nearest thing here that Enter or E would act on, if any. */
  const nearest = (p: Point): Near | null => {
    let best: Near | null = null;
    let bestD = 1;
    const consider = (at: Point, reach: number, stop: Near["stop"], label: string) => {
      const d = Math.hypot(at.x - p.x, at.y - p.y) / reach;
      if (d < bestD) [best, bestD] = [{ stop, label }, d];
    };
    DOORS.forEach((d, i) => consider(d, DOOR_REACH, i, `進${siteName(i)}`));
    consider(GIVING_SPOT, DOOR_REACH, "giving", "投竹筒");
    consider(cinemaSpot(land), DOOR_REACH, "cinema", "看影片");
    consider(wordsSpot(land), DOOR_REACH, "words", "抽靜思語");
    consider(guideAt(land), TALK_REACH, "guide", "問阿福");
    villagerAt.current.forEach((at, i) => consider(at, TALK_REACH, { meet: i }, `跟${VILLAGERS[i].name}說話`));
    if (quest?.id === "kite" && !quest.got.includes("kite-down")) consider(beside(KITE_TREE, 0, 10), 40, "kite-tree", "搖搖樹");
    return best;
  };
  /** Does what the hint says. */
  const act = (near: Near) => {
    const { stop } = near;
    if (typeof stop === "object") return "meet" in stop ? talkTo(stop.meet) : undefined;
    if (stop === "kite-tree") return tapKiteTree();
    // Already beside it: no need to shuffle onto the exact spot.
    setWalk(null);
    arrive(posRef.current, stop);
  };
  /** The hint shown beside the player on a computer. Islanders stroll, so it is looked up again now and then. */
  const [hint, setHint] = useState<string | null>(null);
  const nearestRef = useRef(nearest);
  useEffect(() => {
    nearestRef.current = nearest;
  });
  useEffect(() => {
    if (walking || anySheet || !land) return;
    const look = () => setHint(nearestRef.current(posRef.current)?.label ?? null);
    const first = setTimeout(look, 0);
    const id = setInterval(look, 400);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      setHint(null);
    };
  }, [walking, anySheet, land]);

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
      if (e.repeat) return;
      const enter = e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space";
      if (!enter && e.code !== "KeyE") return;
      // A button reached with Tab takes its own Enter.
      if (enter && e.target instanceof Element && e.target.closest("button,a")) return;
      e.preventDefault();
      const near = nearest(posRef.current);
      if (near) act(near);
      else say("附近沒有東西，走到門口或島民旁邊再按一次。");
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

  /** Mouse clicks on a sign or the side panel shouldn't leave focus there, or Enter would press that button again. */
  const dropPanelFocus = (e: React.PointerEvent<HTMLElement>) => {
    const panel = e.currentTarget;
    requestAnimationFrame(() => {
      const el = document.activeElement;
      // Never a text box: someone is about to type there.
      if (el instanceof HTMLElement && panel.contains(el) && !isTyping(el)) el.blur();
    });
  };

  return (
    <div
      data-color-mode={colorMode}
      className="isle-page hd-font hd-desk min-h-dvh w-full touch-manipulation text-(--hd-text) select-none lg:h-dvh lg:overflow-hidden"
      style={{ "--isle-panel": panelOpen ? PANEL_OPEN : PANEL_SHUT } as CSSProperties}
    >
      {/* Top bar: progress at a glance. */}
      <header data-isle-top="" className="hd-paper hd-bar-top sticky top-0 z-30 lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-1.5 px-2.5 py-1 min-[360px]:px-3.5">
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
              <span className="text-[13px] text-(--hd-navy)">集章</span>
              <span className="text-[14px] text-(--hd-navy) tabular-nums">
                {stamps.length}/{STAGES.length}
              </span>
            </span>
          </button>
          <span className={`shrink-0 items-center gap-0.5 text-[14px] text-(--hd-navy) tabular-nums ${easy ? "hidden" : "hidden min-[375px]:flex"}`} aria-label={`福袋 ${foundBags.length} 個`}>
            <svg viewBox="-10 -12 20 22" className="h-5 w-5" aria-hidden="true">
              <Bag />
            </svg>
            {foundBags.length}/{BAG_COUNT}
          </span>
          <button
            type="button"
            onClick={() => setSheet("closet")}
            aria-label={`福氣點 ${points} 點，去換衣服`}
            className="flex h-10 shrink-0 items-center transition duration-150 active:translate-y-px"
          >
            <PointsPill points={points} />
          </button>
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
        {questCard && <div className="mx-auto max-w-md px-2.5 pt-0.5 pb-1.5 lg:hidden">{questCard}</div>}
        {/* Who else is here floats over the map, so the bar stays one row. */}
        <div className="pointer-events-none absolute inset-x-0 top-full mx-auto flex max-w-md flex-col items-start gap-1 px-2.5 pt-1">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex min-w-0">
              <FriendsBar friends={friends} nick={nick} />
            </div>
            {!setup && <RestartButton onClick={askRestart} />}
          </div>
          {hintCard}
        </div>
      </header>

      <div>
      {/* On a computer: a full-screen stage of sea; the camera slides the map under it. */}
      <main ref={stageRef} onPointerDownCapture={(e) => {
          if (e.isPrimary) drag.current = { x: e.clientX, y: e.clientY, cam: cam.current.y, moved: false, onMap: false };
        }}
        onPointerMove={(e) => {
          // On a phone the map is wider than the screen: a finger slides it sideways, the page scrolls it up and down.
          const d = drag.current;
          if (!d || !e.isPrimary || (e.pointerType === "mouse" && e.buttons === 0)) return;
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9) d.moved = true;
          const map = mapRef.current;
          if (!d.moved || isDesk() || !map) return;
          const over = Math.max(0, map.offsetWidth - (stageRef.current?.clientWidth ?? window.innerWidth));
          cam.current.y = cam.current.target = Math.min(Math.max(d.cam - (e.clientX - d.x), 0), over);
          camApply();
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(e) => {
          // A slide that ends on a sign isn't a tap on it.
          if (!slid.current) return;
          slid.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        onPointerUpCapture={() => {
          slid.current = !!drag.current?.moved;
          if (slid.current) setTimeout(() => (slid.current = false), 60);
        }}
        className="isle-stage mx-auto w-full max-w-md touch-pan-y overflow-x-clip pb-28 lg:fixed lg:inset-0 lg:max-w-none lg:overflow-hidden lg:pb-0">
        <div ref={camRef} className="isle-cam relative">
        <SeaAround tint={colorMode === "mono" ? null : SEA_TINT[phase]} land={land} />
        <div
          ref={mapRef}
          className="isle-map hd-map-frame relative w-full"
          style={{
            aspectRatio: land ? `${MAP_H} / ${MAP_W}` : `${MAP_W} / ${MAP_H}`,
            ...(land ? null : { width: `${(MAP_W / PHONE_VIEW_W) * 100}%`, maxWidth: "none" }),
          }}
          onPointerUp={(e) => {
            dropPanelFocus(e);
            const d = drag.current;
            drag.current = null;
            if (d && !d.moved && d.onMap) onMapTap(e);
          }}
          onPointerDown={() => {
            if (drag.current) drag.current.onMap = true;
          }}
        >
          {/* Still background, drawn once with the sketchy filter. */}
          <svg viewBox={viewBoxOf(land)} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <IslandBackground lit={stamps.length} land={land} />
          </svg>
          {/* Time of day: a soft wash, and stars and glowing lanterns at night. */}
          <svg viewBox={viewBoxOf(land)} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <DayLight phase={phase} mono={colorMode === "mono"} lit={stamps.length} land={land} />
          </svg>
          {/* Moving things on top; only bags, the guide and the boat take taps. */}
          <svg viewBox={viewBoxOf(land)} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <Boat land={land} />
            <Critters land={land} />
            {summitOpen && <AbodeLights {...buildingView(SUMMIT, land)} />}
            {card && <Petals {...buildingView(SUMMIT, land)} />}
            {freshLamps.map((i) => (
              <LanternFlare key={i} index={i} land={land} />
            ))}
            <g transform={place(cinemaAt(land))}>
              <Cinema />
              {tagK > 0 && !anySheet && <RoleTag tag={CINEMA_TAG} k={tagK} y={-49 - 17 * tagK} />}
            </g>
            <g transform={place(wordsAt(land))}>
              <WordBox />
            </g>
            <g transform={place(GIVING)}>
              <GivingBox />
              {tagK > 0 && !anySheet && <RoleTag tag={GIVING_TAG} k={tagK} y={3} />}
            </g>
            {quest && !anySheet && <QuestTrail goal={questGoal} route={questRoute} land={land} />}
            {/* After everything standing on the grass, so nobody is hidden behind it. */}
            <OtherPlayersLayer others={friends.others} me={where} land={land} tagK={tagK} />
            <Villagers where={villagerAt} hold={villagerHold} asking={asking} land={land} tagK={tagK} quiet={anySheet} />
            {itemsOf(quest).map((x) => (
              <QuestItem key={x.item} kind={x.kind} item={x.item} {...seen(x.at)} from={x.item === "kite" ? seen(kiteInTree) : undefined} />
            ))}
            {quest?.id === "kite" && !quest.got.includes("kite-down") && (
              // Caught in the tree's top, which stands upright either way.
              <StuckKite {...seen(kiteInTree)} dx={KITE_TREE.x - KITE_IN_TREE.x} dy={KITE_TREE.y - KITE_IN_TREE.y + 3} />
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
            <g transform={place(guideAt(land))}>
              <g data-kind="npc" style={{ pointerEvents: "auto" }}>
                <g transform={`scale(${MAP_CHAR_SCALE})`}>
                  <Avatar look={GUIDE_LOOK} facing={1} />
                </g>
                <ellipse cx="0" cy="-15" rx="12" ry="19" fill="transparent" />
                {tagK > 0 && (
                  <g opacity={anySheet ? 0 : 1} style={{ transition: "opacity 0.2s" }}>
                    <RoleTag tag={GUIDE_TAG} k={tagK} />
                  </g>
                )}
              </g>
            </g>
            <g transform={place(where)}>
              {/* A soft coral ring under the feet and a coral 「你」 pill overhead: this one is you. */}
              <ellipse cx="0" cy="0.4" rx="11" ry="3.6" fill="none" style={{ stroke: "var(--tc-coral)" }} strokeWidth={1.6} opacity={0.9} />
              <g transform={`scale(${MAP_CHAR_SCALE})`}>
                <Avatar look={look} walking={walking} facing={facing} back={walking && away} />
              </g>
              {tagK > 0 && !anySheet && (
                <g transform={`translate(0 ${-(MAP_CHAR_H + 3)})`}>
                  <PlayerTag nick={nick} k={tagK} color="var(--tc-coral)" me />
                </g>
              )}
              {carrying && (
                <g transform={`translate(17 -15) scale(0.8)`}>
                  <circle r="9.5" fill="#ffffff" />
                  <g transform="scale(0.85)">
                    <QuestArt kind={carrying} />
                  </g>
                  {(quest?.id === "litter" || quest?.id === "water") && (
                    <text x="9" y="10" fontSize="8" fontWeight="900" fill={CORAL} textAnchor="middle">
                      {quest.id === "water" ? waterCount(quest) : litterCount(quest)}
                    </text>
                  )}
                </g>
              )}
            </g>
            {quest && !anySheet && <QuestMark goal={questGoal} land={land} k={tagK} />}
            {ripples.map((r) => (
              <circle key={r.id} cx={seen(r).x} cy={seen(r).y} r="4" fill="none" stroke="#ffffff" strokeWidth={2} className="isle-ripple" />
            ))}
            {fx.map((f) => (
              <Fx key={f.id} kind={f.kind} {...seen(f)} />
            ))}
            <Clouds land={land} />
          </svg>

          {/* Name tags over each place: the main way to pick where to go. */}
          {SITES.map((spot, i) => {
            const summit = i === SUMMIT;
            const extra = i >= EXTRA_BASE ? EXTRAS[i - EXTRA_BASE] : null;
            const done = extra ? false : summit ? card : stamps.includes(STAGES[i].id);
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
                  aria-label={extra ? `${extra.name}，${extra.does}` : summit ? `靜思精舍${summitOpen && !card ? "，領通關賀卡" : ""}` : `${STAGES[i].place}，${STAGES[i].game}${done ? "，已蓋章" : ""}`}
                >
                  {/* The thin post the sign stands on. */}
                  <span className="hd-post absolute top-[calc(100%-1px)] left-1/2 h-2.5 w-[3px] -translate-x-1/2" aria-hidden="true" />
                  <span className="flex flex-col items-center leading-tight">
                    <span className="text-[15.5px] whitespace-nowrap">
                      {extra ? extra.name : summit ? (summitOpen && !card ? "領通關賀卡" : "靜思精舍") : STAGES[i].game}
                    </span>
                    {(!summit || (summitOpen && !card)) && (
                      <span className="text-[10.5px] tracking-[0.14em] whitespace-nowrap opacity-80">{extra ? extra.does : summit ? "靜思精舍" : STAGES[i].place}</span>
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

          {/* The 靜思語 book has a sign like the buildings, just above it. */}
          <div
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full justify-center"
            style={overMap(seen(wordsAt(land)).x, seen(wordsAt(land)).y - 41)}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => goTo("words")}
              className="hd-sign hd-press pointer-events-auto relative flex min-h-9 items-center px-3.5 py-1 text-[15.5px] whitespace-nowrap"
              style={SIGN_BLUE}
            >
              抽靜思語
            </button>
          </div>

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

          <WaveBubbles others={friends.others} me={where} land={land} tagK={tagK} />

          {bubble && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
              style={overMap(bubbleEdge(110)(seen(where).x), seen(where).y - MAP_CHAR_H - 6 - (PLAYER_TAG_H + 4) * tagK)}
              role="status"
            >
              <span className="hd-bubble bubble-pop block px-3.5 py-2 text-sm whitespace-nowrap text-(--hd-navy)">
                {bubble}
              </span>
            </div>
          )}
          {bubble && <BubbleTail {...overMap(seen(where).x, seen(where).y - MAP_CHAR_H - 6 - (PLAYER_TAG_H + 4) * tagK)} />}

          {/* On a computer: a small hint of what Enter does here. */}
          {hint && !walking && !bubble && !anySheet && (
            <div
              className="pointer-events-none absolute z-10 hidden -translate-x-1/2 lg:block"
              style={{ ...overMap(seen(where).x, seen(where).y + 8), marginTop: 18 }}
              aria-hidden="true"
            >
              <span className="hd-navy ui-rise flex items-center gap-1.5 py-1 pr-3 pl-1.5 text-xs whitespace-nowrap">
                <kbd className="rounded-full bg-white px-1.5 py-px font-sans text-[11px] font-bold text-(--hd-navy)">Enter</kbd>
                {hint}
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
          <RestartButton onClick={askRestart} />
          <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "開啟音效" : "關閉音效"} className="hd-icon hd-press h-9 w-9">
            {muted ? <SpeakerOffIcon className="h-[18px] w-[18px]" /> : <SpeakerOnIcon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      {/* Key hints, bottom left. */}
      <div className="hd-paper pointer-events-none fixed bottom-5 left-5 z-20 hidden items-center gap-x-3 rounded-full! py-2 pr-4 pl-2.5 text-[13px] text-(--hd-navy) lg:flex" aria-hidden="true">
        <span><kbd className="isle-kbd px-1.5">方向鍵</kbd> / <kbd className="isle-kbd px-1.5">WASD</kbd> 走路</span>
        <span><kbd className="isle-kbd px-1.5">Enter</kbd> 進門、說話</span>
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
              return (
                <li key={i} className={summit ? "col-span-2" : ""}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    className={`group relative flex min-h-11 w-full items-center gap-2 rounded-[16px] px-1.5 py-1.5 text-left transition duration-150 hover:bg-white/70 active:translate-y-px`}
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
          <div className="mt-1 grid grid-cols-2 gap-1">
            {EXTRAS.map((x, i) => (
              <button key={x.id} type="button" onClick={() => goTo(EXTRA_BASE + i)} className="min-h-11 rounded-[16px] px-3 py-1.5 text-left leading-tight transition duration-150 hover:bg-white/70 active:translate-y-px">
                <span className="block text-[15px] text-(--hd-navy)">{x.name}</span>
                <span className="block text-xs text-(--hd-text)/60">{x.does}</span>
              </button>
            ))}
            {(
              [
                ["cinema", "露天電影院", "看慈濟的影片"],
                ["words", "抽靜思語", "抽一張，讀一句"],
              ] as const
            ).map(([id, name, does]) => (
              <button key={id} type="button" onClick={() => goTo(id)} className="min-h-11 rounded-[16px] px-3 py-1.5 text-left leading-tight transition duration-150 hover:bg-white/70 active:translate-y-px">
                <span className="block text-[15px] text-(--hd-navy)">{name}</span>
                <span className="block text-xs text-(--hd-text)/60">{does}</span>
              </button>
            ))}
          </div>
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
            questCard
          ) : (
            <p className="text-sm leading-relaxed text-(--hd-navy)">島上的人頭上有<span className="hd-mark">小對話框</span>，就是需要幫忙，走近一點跟他說話。</p>
          )}
          <p className="mt-2 text-xs tabular-nums text-(--hd-text)/60">
            幫忙小任務 {questsDone.length}/{QUESTS.length}
          </p>
        </section>

        <section className={`p-4 ${cardBox}`}>
          <SectionLabel>今天的小任務</SectionLabel>
          <DailyList daily={daily} />
        </section>

        <section className={`p-4 ${noteBox}`}>
          <SectionLabel>朋友</SectionLabel>
          <FriendsBar friends={friends} nick={nick} />
        </section>

        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "換衣服", icon: <ShirtIcon />, onClick: () => setSheet("closet"), on: sheet === "closet" },
            { label: "排行榜", icon: <TrophyIcon className="h-6 w-6" />, onClick: () => setSheet("board"), on: sheet === "board" },
            { label: "問阿福", icon: <TalkIcon />, onClick: () => setSheet("guide"), on: sheet === "guide" },
            { label: "設定", icon: <GearIcon className="h-6 w-6" />, onClick: () => setSheet("color"), on: sheet === "color" },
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

      {hintCard && <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 hidden justify-center px-3 lg:right-(--isle-panel) lg:flex">{hintCard}</div>}

      {quest && !anySheet && <QuestArrow label={questLabel()} onGo={() => leadOn()} />}
      {/* On a computer with the side panel folded, the errand stays on screen. */}
      {questCard && !panelOpen && !anySheet && <div className="fixed top-24 left-5 z-20 hidden w-[330px] lg:block">{questCard}</div>}

      <ChatBox friends={friends} nick={nick} hidden={anySheet} easy={easy} />

      {/* On a phone: go anywhere from one button, a very big one in 長輩模式. */}
      {!anySheet && prompt === null && !friends.chat.open && (
        <button
          type="button"
          onClick={() => (canShake ? shakeTree() : setSheet("places"))}
          className={`hd-font hd-press fixed bottom-[calc(6.2rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-center rounded-full border-4 border-white bg-(--tc-yellow) ${easy ? "inset-x-4 mx-auto min-h-16 max-w-sm gap-2.5 px-6 text-[24px]" : "left-1/2 min-h-14 -translate-x-1/2 gap-2 px-6 text-[19px]"} whitespace-nowrap text-(--tc-ink) shadow-[0_4px_14px_rgb(48_60_68/0.35)] lg:hidden`}
        >
          {canShake ? null : (
            <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" aria-hidden="true">
              <path d="M12 22.4C7 16.6 4.4 13 4.4 9.4a7.6 7.6 0 0 1 15.2 0c0 3.6-2.6 7.2-7.6 13z" fill="var(--tc-coral)" />
              <circle cx="12" cy="9.4" r="3" fill="#ffffff" />
            </svg>
          )}
          {canShake ? "搖一搖樹" : "要去哪裡？"}
        </button>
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
            { label: "問阿福", icon: <TalkIcon />, onClick: () => setSheet("guide"), on: sheet === "guide" },
            { label: "設定", icon: <GearIcon className="h-6 w-6" />, onClick: () => setSheet("color"), on: sheet === "color" },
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
          <div className="ui-rise relative mt-3">
            <StageArt i={prompt} className="h-44" />
            {stamps.includes(stagePlace.id) && (
              <span className="absolute top-2 right-2">
                <Stamp place={stagePlace.place} size={62} />
              </span>
            )}
          </div>
          <p className="hd-hand mt-3 text-center text-[30px] leading-tight text-(--hd-navy)">{stagePlace.game}</p>
          <TitleRule />
          <dl className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="hd-note px-3 py-2.5 text-center">
              <dt className="text-xs text-(--hd-coral-text)">過關目標</dt>
              <dd className="mt-0.5 text-[16px] leading-snug text-(--hd-navy)">{stagePlace.goal}</dd>
            </div>
            <div className="hd-note px-3 py-2.5 text-center">
              <dt className="text-xs text-(--hd-coral-text)">過關獎勵</dt>
              <dd className="mt-0.5 text-[16px] leading-snug text-(--hd-navy)">
                {stagePlace.reward}
                {stamps.includes(stagePlace.id) && <span className="ml-1 text-xs text-(--hd-text)/70">已拿到</span>}
              </dd>
            </div>
            <div className="hd-card col-span-2 flex items-center justify-between gap-2 px-4 py-2.5">
              <dt className="leading-snug">
                <span className="block text-xs text-(--hd-text)/70">挑戰目標，每次都算</span>
                <span className="text-[15.5px] text-(--hd-navy)">{stagePlace.challenge}</span>
              </dt>
              <dd className="flex shrink-0 items-center gap-1 text-[15px] text-(--hd-coral-text) tabular-nums">
                <FuCoin />+{CHALLENGE_POINTS}
              </dd>
            </div>
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => setPrompt(null)} className={secondaryBtn}>
              再逛逛
            </button>
            <Link data-primary href={stagePlace.href} onClick={() => setPrompt(null)} className={primaryBtn}>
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
          {/* Six place cards; tapping one walks there. */}
          <ul className="mt-3 grid grid-cols-2 gap-2.5">
            {STAGES.map((s, i) => {
              const done = stamps.includes(s.id);
              return (
                <li key={s.id} className="ui-rise" style={{ animationDelay: `${i * 40}ms` }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSheet(null);
                      goTo(i);
                    }}
                    className={`hd-press relative block w-full p-1.5 pb-2.5 text-center ${done ? "hd-note" : "hd-card"}`}
                    aria-label={`${s.game}，在${s.place}，${done ? "已蓋章" : `${s.goal}就能蓋章`}，走過去`}
                  >
                    <StageArt i={i} className={`h-24 ${done ? "" : "opacity-80"}`} />
                    <span className="hd-hand-thin mt-1.5 block text-[17px] leading-tight text-(--hd-navy)">{s.game}</span>
                    <span className="mt-0.5 block text-xs text-(--hd-text)/70">{done ? s.place : s.goal}</span>
                    {done && (
                      <span className="absolute top-0.5 right-0.5">
                        <Stamp place={s.place} size={46} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={`mt-4 p-4 ${noteBox}`}>
            <p className="hd-hand mb-2.5 text-[18px] text-(--hd-navy)">今天的小任務</p>
            <DailyList daily={daily} />
          </div>
          <div className={`mt-4 p-4 ${cardBox}`}>
            <p className="hd-hand flex items-baseline justify-between text-[18px]" style={{ color: NAVY }}>
              島民的忙 <span className="text-sm tabular-nums">{questsDone.length}/{QUESTS.length}</span>
            </p>
            <ul className="mt-2.5 space-y-2">
              {QUESTS.map((q) => {
                const done = questsDone.includes(q.id);
                return (
                  <li key={q.id} className="flex items-center justify-between gap-2 text-[15px] leading-snug">
                    <span className={done ? "text-(--hd-navy)" : "text-(--hd-text)/60"}>{q.title}</span>
                    <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs ${done ? "bg-(--tc-coral) text-white" : quest?.id === q.id ? "bg-(--tc-blue) text-white" : "bg-white text-(--hd-text)/55"}`}>
                      {quest?.id === q.id ? "進行中" : doneToday.includes(q.id) ? "今天完成" : done ? "可以再幫" : "還沒"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <span className="hd-rule mt-3" aria-hidden="true" />
            <p className="pt-1.5 text-xs text-(--hd-text)/70">島上的人頭上有小對話框，就是需要幫忙。幫過的忙，隔天可以再幫一次。</p>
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
                <p className="hd-hand text-[18px]">通關賀卡</p>
                <LanternRow lit={stamps.length} />
                <p className="mt-1">
                  任意三關過關，就可以拿到<span className="hd-mark">通關賀卡</span>。
                  <br />
                  {cardProgress(stamps, card)}
                </p>
              </>
            )}
          </div>
          <button data-primary onClick={() => setSheet(null)} className={`mt-4 w-full ${primaryBtn}`}>
            關閉
          </button>
        </Sheet>
      )}

      {sheet === "abode" && (
        <Sheet title="靜思精舍" onClose={() => setSheet(null)}>
          <StageArt i={SUMMIT} className="ui-rise mt-3 h-44" />
          <p className="hd-hand mt-3 text-center text-[20px] leading-relaxed text-(--hd-navy)">{abodeLine}</p>
          <div className="mt-3">
            <LanternRow lit={stamps.length} />
          </div>
          <p className={`mt-3 p-4 text-center text-[15px] leading-relaxed text-(--hd-navy) ${noteBox}`}>
            {card ? (
              "通關賀卡已經領到了，隨時可以再看。"
            ) : (
              <>
                任意三關過關，就可以拿到<span className="hd-mark">通關賀卡</span>。
                <br />
                {cardProgress(stamps, card)}
              </>
            )}
          </p>
          {card ? (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button onClick={() => setSheet(null)} className={secondaryBtn}>
                再逛逛
              </button>
              <button data-primary onClick={() => setSheet("card")} className={primaryBtn}>
                看賀卡
              </button>
            </div>
          ) : (
            <button data-primary onClick={() => setSheet(null)} className={`mt-4 w-full ${primaryBtn}`}>
              好
            </button>
          )}
        </Sheet>
      )}

      {sheet === "card" && (
        <Sheet title="通關賀卡" onClose={() => setSheet(null)}>
          {/* Like a 懶人包 sheet: a pink card, a coral title, drawn asterisks and a wavy line. */}
          <div ref={cardRef} className="ui-rise mt-4">
          <div className="hd-note relative overflow-hidden px-4 pt-5 pb-6 text-center">
            <Sparkle className="absolute top-3 left-3 h-3.5 w-3.5" />
            <Sparkle className="absolute top-3 right-3 h-3.5 w-3.5" />
            <Sparkle className="absolute bottom-3 left-3 h-2.5 w-2.5" />
            <Sparkle className="absolute right-3 bottom-3 h-2.5 w-2.5" />
            <p className="text-sm tracking-[0.4em]" style={{ color: NAVY }}>
              慈濟島
            </p>
            <p className="hd-hand mt-1 text-[34px] tracking-widest" style={{ color: CORAL }}>闖關成功</p>
            <TitleRule className="mx-auto w-36" />
            {/* The player in front of 靜思精舍, medal on. */}
            <div className="relative mt-2" data-card-scene>
              <StageArt i={SUMMIT} className="h-52" />
              <svg data-card-player viewBox="-36 -80 72 84" className="absolute bottom-0 left-[17%] h-28 -translate-x-1/2" aria-hidden="true">
                <Avatar look={{ ...look, accessories: toggleAccessory(look.accessories.filter((a) => a !== "medal"), "medal") }} />
              </svg>
            </div>
            <p className="hd-hand mt-2 text-[20px] text-(--hd-navy)">{nick}</p>
            <div className="mx-auto mt-2 flex max-w-72 flex-wrap justify-center gap-x-9 gap-y-2">
              {cardStages.map((s) => (
                <Stamp key={s.id} place={s.place} size={52} />
              ))}
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-(--hd-navy)">在慈濟島過了 {cardStages.length} 關，把<span className="hd-mark">滿滿的福氣</span>帶回家！</p>
            <p className="mx-auto mt-2 w-fit px-4 pt-1 text-xs tabular-nums opacity-60">{new Date().toLocaleDateString("zh-TW")}</p>
          </div>
          </div>
          <CardActions card={cardRef} nick={nick} places={cardStages.map((s) => s.place)} date={new Date().toLocaleDateString("zh-TW")} text={`我在慈濟島過了 ${cardStages.length} 關，領到通關賀卡！換你來島上走走～`} />
          <p className="mt-3 text-center text-sm">「通關金牌」可以戴了。</p>
        </Sheet>
      )}

      {sheet === "board" && nick && (
        <BoardSheet
          easy={easy} nick={nick} look={look} earned={earned} onRename={() => setSheet("closet")} onClose={() => setSheet(null)} />
      )}

      {sheet === "giving" && (
        <GivingSheet
          points={points}
          given={given}
          onGive={(n) => {
            if (!givePoints(n)) return;
            play(sound.win);
            dailyDone(markDaily("give"));
          }}
          onClose={() => setSheet(null)}
        />
      )}

      {sheet === "cinema" && <CinemaSheet daily={daily} onPoints={(n) => n > 0 && play(sound.win)} onClose={() => setSheet(null)} />}
      {sheet === "words" && <WordsSheet daily={daily} play={play} onPoints={(n) => n > 0 && play(sound.win)} onClose={() => setSheet(null)} />}
      {sheet === "places" && (
        <PlacesSheet
          places={[
            ...STAGES.map((p, i) => ({ id: p.id, name: p.game, what: p.place, go: () => goTo(i) })),
            { id: "peak", name: "靜思精舍", what: "領通關賀卡", go: () => goTo(6) },
            { id: "hall", name: "靜思堂", what: "每日好話", go: () => goTo(EXTRA_BASE) },
            { id: "care", name: "長照據點", what: "陪長輩動一動", go: () => goTo(EXTRA_BASE + 1) },
            { id: "cinema", name: "露天電影院", what: "看慈濟的影片", go: () => goTo("cinema") },
            { id: "words", name: "抽靜思語", what: "抽一張，讀一句", go: () => goTo("words") },
          ]}
          onGo={() => setSheet(null)}
          onClose={() => setSheet(null)}
        />
      )}
      {tour && (
        <TourSheet
          mode={colorMode}
          onMode={(mode) => {
            setPickedMode(mode);
            writePref(COLOR_MODE_KEY, mode);
          }}
          onClose={closeTour}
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
            setConfirm({
              title: "換這一件？",
              body: `用 ${item.price} 福氣點換「${item.name}」嗎？換了以後就一直是你的。`,
              yes: "換取",
              run: () => {
                if (!buyItem(item.key, item.price)) return;
                play(sound.win);
                showToast(`換到${item.name}了`);
              },
            });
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
          title="設定"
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
            {offerQuest.reward && !questsDone.includes(offerQuest.id) ? (
              <>
                幫完可以換上<span className="hd-mark">{accessoryName(offerQuest.reward)}</span>，還有 {QUEST_POINTS} 福氣點
              </>
            ) : (
              <>幫完有 {questsDone.includes(offerQuest.id) ? QUEST_AGAIN_POINTS : QUEST_POINTS} 福氣點</>
            )}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => setOffer(null)} className={secondaryBtn}>
              等一下
            </button>
            <button
              data-primary
              onClick={() => {
                const { id } = offerQuest;
                kiteShakes.current = 0;
                touched.current.forEach((key) => key.startsWith("bag") || touched.current.delete(key));
                setQuest({ id, got: id === "lunch" || id === "meal" ? [id] : [] });
                setOffer(null);
                play(sound.click);
                if (id === "book") showToast("拿到書了");
                if (id === "note") showToast("拿到謝卡了");
                if (id === "water") showToast("拿到澆水壺了");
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
              <Avatar
                look={
                  thanksQuest.reward && thanks?.first
                    ? { ...look, accessories: toggleAccessory(look.accessories.filter((a) => a !== thanksQuest.reward), thanksQuest.reward) }
                    : look
                }
              />
            </svg>
            {thanksQuest.reward && thanks?.first && (
              <>
                <p className="hd-hand mt-3 text-[22px]" style={{ color: CORAL }}>
                  可以換上{accessoryName(thanksQuest.reward)}了
                </p>
                <p className="text-sm text-(--hd-text)/75">在「換衣服」的配件裡</p>
              </>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-sm tabular-nums" style={{ color: "var(--hd-coral-text)" }}>
              <FuCoin className="h-4.5 w-4.5 text-[9px]" />+{thanks?.points} 福氣點
            </p>
            <p className="hd-chip mt-2 px-4 py-1 text-sm tabular-nums" style={{ color: NAVY }}>
              幫了 {questsDone.length}/{QUESTS.length} 個忙
            </p>
          </div>
          <button data-primary onClick={() => setThanks(null)} className={`mt-4 w-full ${primaryBtn}`}>
            好
          </button>
        </Sheet>
      )}

      {celebrateStage >= 0 && (
        <Sheet title="過關了！" onClose={finishCelebration}>
          <div className="mt-3 flex flex-col items-center text-center">
            <StageArt i={celebrateStage} className="mb-[-52px] h-44" />
            <div className="stamp-slam relative rounded-full bg-white shadow-[0_0_0_12px_var(--tc-pink-card)]">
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
              {cardProgress(stamps, card)}
            </p>
          </div>
          <button
            data-primary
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

      {sheet === "guide" && (
        <GuideSheet
          greeting={pickToday(GREETINGS[phase])}
          tips={GUIDE_TIPS}
          daily={daily}
          next={nextHint}
          bags={
            missingBags.length
              ? { text: missingBags.length === 1 ? `最後一個福袋，好像在${bagArea(missingBags[0])}。` : `還有 ${missingBags.length} 個沒找到，聽說${bagArea(missingBags[0])}有一個。` }
              : { text: `${BAG_COUNT} 個福袋都找到了，真厲害！` }
          }
          onTour={() => setSheet("tour")}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "hall" && <HallSheet daily={daily} onPoints={(n) => n > 0 && play(sound.win)} onClose={() => setSheet(null)} />}
      {sheet === "care" && <CareSheet play={play} onClose={() => setSheet(null)} />}
      {visiting !== null && quest?.id === "visit" && (
        <VisitSheet
          who={visiting}
          onClose={() => setVisiting(null)}
          onDone={(got) => {
            const next = { ...quest, got: [...quest.got, got] };
            setVisiting(null);
            if (visitsLeft(next).length === 0) return completeQuest("visit");
            setQuest(next);
            play(sound.match);
            showToast("聊完一位了，還有一位在旁邊");
          }}
        />
      )}
      {confirm && <ConfirmSheet {...confirm} onYes={confirm.run} onClose={() => setConfirm(null)} />}

      {/* First visit: one small card, out of the way, with its own ×. The map stays usable behind it. */}
    </div>
  );
}
