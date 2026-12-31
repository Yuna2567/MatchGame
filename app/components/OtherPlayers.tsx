"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, type Look } from "./Avatar";
import { MAP_CHAR_H, MAP_CHAR_SCALE, PLAYER_TAG_H, PlayerTag, toView, viewSize, walksAway } from "./islandArt";
import { BEAT_MS, GREETINGS, NEAR, SAY_MS, SLOW_BEAT_MS, type Greeting, type Player } from "../lib/presence";

type Other = Omit<Player, "at">;
interface Shown extends Other {
  walking: boolean;
  /** Which way they face on the phone's map, from how they last moved. */
  facing: 1 | -1;
  /** The same in the computer view, where the island lies on its side. */
  facingLand: 1 | -1;
  /** Last step on the map, to tell whether we see their back. */
  step: { x: number; y: number };
}

const ID_KEY = "island:pid";

/** One line in the chat window. */
export interface ChatLine {
  key: string;
  who: string;
  nick: string;
  text: string;
  mine: boolean;
}
interface Chat {
  /** Lines are kept only from the moment the player joins. */
  joined: boolean;
  open: boolean;
  lines: ChatLine[];
  unread: number;
}
const NO_CHAT: Chat = { joined: false, open: false, lines: [], unread: 0 };
const CHAT_KEEP = 40;
/** Survives a visit to a game page and back; gone when the page closes. */
let chatMemory: Chat = NO_CHAT;
const lineKey = (o: Other) => `${o.id}:${o.line ?? o.say ?? o.wave}`;

/**
 * Name-tag colours for other players, picked by their id, so two people in
 * the same clothes still look different. Coral is kept for your own 「你」 tag.
 */
const ACCENTS = [
  "var(--tc-blue)",
  "var(--tc-purple)",
  "var(--isle-tag-eco)",
  "var(--tc-navy)",
  "var(--tc-coral-text)",
  "var(--tc-ink)",
  "#9a6b3f",
];
export function accentOf(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ACCENTS[(h >>> 0) % ACCENTS.length];
}

function stored(storage: Storage, key: string, make: () => string): string {
  try {
    const old = storage.getItem(key);
    if (old) return old;
    const next = make();
    storage.setItem(key, next);
    return next;
  } catch {
    return make();
  }
}

/**
 * Reports this player's spot every beat and keeps a list of everyone else.
 * Stops while the page is hidden, and says goodbye when the page closes.
 */
export function usePresence(look: Look, getPos: () => { x: number; y: number }, nick: string) {
  const [others, setOthers] = useState<Shown[]>([]);
  const [total, setTotal] = useState(0);
  const [online, setOnline] = useState(true);
  const [room, setRoom] = useState(0);
  const [canType, setCanType] = useState(false);
  /** People whose typed words this player has turned off, until the page closes. */
  const [quiet, setQuiet] = useState<string[]>([]);
  const quietRef = useRef(quiet);
  // Back from a game the window stays folded: nothing opens by itself.
  const [chat, setChat] = useState<Chat>(() => ({ ...chatMemory, open: false }));
  useEffect(() => {
    chatMemory = chat;
    quietRef.current = quiet;
  }, [chat, quiet]);
  /** Reports at once, for a line said while reports are slow. */
  const beatNow = useRef<() => void>(() => {});
  const lookRef = useRef(look);
  const getPosRef = useRef(getPos);
  const nickRef = useRef(nick);
  const waveRef = useRef<{ text: string; until: number; line: number } | null>(null);
  const lastRef = useRef(new Map<string, Shown>());

  useEffect(() => {
    lookRef.current = look;
    getPosRef.current = getPos;
    nickRef.current = nick;
  }, [look, getPos, nick]);

  useEffect(() => {
    // One id per tab, so two tabs on one phone are two players.
    const id = stored(sessionStorage, ID_KEY, () => crypto.randomUUID());
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** Nobody else here as of the last report: slow down to save the free Redis plan. */
    let alone = false;
    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(beat, ms);
    };

    const beat = async () => {
      if (stopped || busy) return;
      // Hidden: no reports; coming back into view starts them again at once.
      if (document.hidden) return clearTimeout(timer);
      if (!nickRef.current) return schedule(500);
      busy = true;
      const { x, y } = getPosRef.current();
      const said = waveRef.current && waveRef.current.until > Date.now() ? waveRef.current : null;
      const words = !said ? {} : GREETINGS.includes(said.text as Greeting) ? { wave: said.text, line: said.line } : { say: said.text, line: said.line };
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id, nick: nickRef.current, look: lookRef.current, x: Math.round(x), y: Math.round(y), ...words }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data: { others: Other[]; total: number; room: number; chat?: boolean } = await res.json();
        if (stopped) return;
        const last = lastRef.current;
        const next = data.others.map((o): Shown => {
          const before = last.get(o.id);
          const dx = before ? o.x - before.x : 0;
          const dy = before ? o.y - before.y : 0;
          const moved = before ? Math.hypot(dx, dy) > 1 : false;
          return {
            ...o,
            walking: moved,
            step: { x: dx, y: dy },
            facing: dx < -1 ? -1 : dx > 1 ? 1 : (before?.facing ?? 1),
            // On its side the map's up is screen right.
            facingLand: dy > 1 ? -1 : dy < -1 ? 1 : (before?.facingLand ?? 1),
          };
        });
        // Lines not seen in the last report go into the chat, if the player has joined.
        const fresh = next.filter((o) => {
          const before = last.get(o.id);
          return (o.say ?? o.wave) && !(before && (before.say ?? before.wave) && lineKey(before) === lineKey(o));
        });
        lastRef.current = new Map(next.map((o) => [o.id, o]));
        if (fresh.length) {
          setChat((c) => {
            if (!c.joined) return c;
            const more = fresh
              .filter((o) => !quietRef.current.includes(o.id) && (o.line === undefined || !c.lines.some((l) => l.key === lineKey(o))))
              .map((o): ChatLine => ({ key: o.line === undefined ? `${lineKey(o)}:${Date.now()}` : lineKey(o), who: o.id, nick: o.nick, text: (o.say ?? o.wave)!, mine: false }));
            return more.length ? { ...c, lines: [...c.lines, ...more].slice(-CHAT_KEEP), unread: c.open ? 0 : c.unread + more.length } : c;
          });
        }
        setOthers(next);
        alone = data.total === 0;
        setTotal(data.total);
        setRoom(data.room);
        setCanType(data.chat === true);
        setOnline(true);
      } catch {
        if (!stopped) setOnline(false);
      } finally {
        busy = false;
        schedule(alone ? SLOW_BEAT_MS : BEAT_MS);
      }
    };
    const onShow = () => {
      if (!document.hidden) void beat();
    };

    const bye = () => {
      fetch(`/api/presence?id=${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true }).catch(() => {});
    };
    beatNow.current = () => {
      if (alone) schedule(0);
    };
    schedule(0);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pagehide", bye);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pagehide", bye);
      bye();
    };
  }, []);

  const toggleQuiet = useCallback((id: string) => setQuiet((q) => (q.includes(id) ? q.filter((x) => x !== id) : [...q, id])), []);
  const wave = useCallback((text: string) => {
    const line = Date.now();
    waveRef.current = { text, line, until: line + SAY_MS };
    setChat((c) => ({ ...c, lines: [...c.lines, { key: `me:${line}`, who: "me", nick: nickRef.current, text, mine: true }].slice(-CHAT_KEEP) }));
    beatNow.current();
  }, []);
  const openChat = useCallback(() => setChat((c) => ({ ...c, joined: true, open: true, unread: 0 })), []);
  const foldChat = useCallback(() => setChat((c) => ({ ...c, open: false })), []);
  const leaveChat = useCallback(() => setChat(NO_CHAT), []);

  // Typed words are only for those who joined the chat; preset greetings show for everyone.
  const shown = useMemo(() => others.map((o) => (o.say && (!chat.joined || quiet.includes(o.id)) ? { ...o, say: undefined } : o)), [others, quiet, chat.joined]);
  return { others: shown, total, online, wave, room, canType, quiet, toggleQuiet, chat, openChat, foldChat, leaveChat };
}
export type Presence = ReturnType<typeof usePresence>;

/**
 * Where each other player is drawn (view units). People standing on the same
 * spot (a doorway, say) step a little apart on screen, and the name tags of
 * people close together stack upward (`lift`) instead of overlapping.
 */
function placeOthers(others: Shown[], me: { x: number; y: number } | undefined, land: boolean, k: number) {
  const placed: { x: number; y: number }[] = [];
  const meAt = me && toView(me, land);
  return others.map((o) => {
    const seen = toView(o, land);
    let { x, y } = seen;
    for (let tries = 0; tries < 12 && [...placed, ...(meAt ? [meAt] : [])].some((p) => Math.hypot(p.x - x, p.y - y) < 12); tries++) {
      x = seen.x + (tries % 2 === 0 ? 1 : -1) * 14 * Math.ceil((tries + 1) / 2);
      y = seen.y + 3;
    }
    const lift = placed.filter((p) => Math.abs(p.x - x) < 80 * k && Math.abs(p.y - y) < 14).length;
    placed.push({ x, y });
    return { x, y, lift, far: !!me && Math.hypot(o.x - me.x, o.y - me.y) > NEAR };
  });
}

/** The name tag's top, above the head, in view units. */
const tagTop = (y: number, lift: number, k: number) => y - MAP_CHAR_H - 4 - (PLAYER_TAG_H + lift * PLAYER_TAG_H) * k;

/**
 * Greetings from other players: a speech bubble over the head (above the
 * name tag), drawn in HTML over the map so it reads at one size everywhere.
 */
export function WaveBubbles({
  others,
  me,
  land = false,
  tagK = 0,
}: {
  others: Shown[];
  me?: { x: number; y: number };
  land?: boolean;
  tagK?: number;
}) {
  const k = tagK || 0.6;
  const spots = placeOthers(others, me, land, k);
  const view = viewSize(land);
  // Keep a bubble (about 130px wide, or 220px for a typed line) inside the map's ends.
  const halfOf = (o: Shown) => (o.say ? 115 : 70) * k;
  return (
    <>
      {others.map((o, i) =>
        (o.say ?? o.wave) && !spots[i].far ? (
          <div
            key={`${o.id}:${o.say ?? o.wave}`}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{
              left: `${(Math.min(Math.max(spots[i].x, halfOf(o)), view.w - halfOf(o)) / view.w) * 100}%`,
              top: `${((tagTop(spots[i].y, spots[i].lift, k) - 4 * k) / view.h) * 100}%`,
              transition: `left ${BEAT_MS}ms linear, top ${BEAT_MS}ms linear`,
            }}
            role="status"
          >
            <span className="isle-wave-bubble hd-bubble bubble-pop block px-3.5 py-1.5 whitespace-nowrap">
              <span className="sr-only">{o.nick}說：</span>
              {o.say ?? o.wave}
            </span>
          </div>
        ) : null
      )}
    </>
  );
}

/** The other players, drawn inside the island's foreground SVG. */
export function OtherPlayersLayer({
  others,
  me,
  land = false,
  tagK = 0,
}: {
  others: Shown[];
  me?: { x: number; y: number };
  /** Drawn in the computer view (the island on its side). */
  land?: boolean;
  /** Map units per screen pixel, so name tags stay one size on any screen. */
  tagK?: number;
}) {
  // Tag sizes are worked out in screen pixels; k turns them into map units.
  const k = tagK || 0.6;
  const spots = placeOthers(others, me, land, k);
  return (
    <g aria-hidden="true">
      {others.map((o, i) => (
        <g
          key={o.id}
          // Glide between reports so they walk instead of jumping.
          style={{ transform: `translate(${spots[i].x}px, ${spots[i].y}px)`, transition: `transform ${BEAT_MS}ms linear` }}
        >
          {/* A ring in their colour under the feet, matching the name tag. */}
          {!spots[i].far && <ellipse cx="0" cy="0.4" rx="10" ry="3.2" fill="none" style={{ stroke: accentOf(o.id) }} strokeWidth={1.4} opacity={0.75} />}
          <g opacity={spots[i].far ? 0.45 : 0.92} transform={`scale(${MAP_CHAR_SCALE})`}>
            <Avatar look={o.look} walking={o.walking} facing={land ? o.facingLand : o.facing} back={o.walking && walksAway(o.step.x, o.step.y, land)} />
          </g>
          {!spots[i].far && (
            <g transform={`translate(0 ${-(MAP_CHAR_H + 3)})`}>
              <PlayerTag nick={o.nick} k={k} color={accentOf(o.id)} lift={spots[i].lift * PLAYER_TAG_H} />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

/** A small pill: how many friends are on the island. Tapping it opens the chat, bottom left. */
export function FriendsBar({ friends, nick }: { friends: Presence; nick: string }) {
  const { online, room, total, chat, openChat } = friends;
  if (!nick) return null;
  return (
    <button type="button" onClick={openChat} aria-expanded={chat.open} className="group pointer-events-auto flex h-10 max-w-full items-center">
      <span className="hd-chip flex h-8 max-w-full min-w-0 items-center gap-1.5 px-3 text-[13px] text-(--hd-navy) tabular-nums transition duration-150 group-active:translate-y-px">
        <span className={`h-2 w-2 shrink-0 rounded-full ${online ? "bg-(--tc-blue)" : "bg-(--hd-text)/30"}`} aria-hidden="true" />
        <span className="truncate">
          {online ? `${room > 1 ? `${room} 號島・` : ""}${total > 0 ? `島上還有 ${total} 位朋友` : "島上目前只有你"}` : "連不上其他朋友"}
          <span className="ml-1 text-(--hd-coral-text)">· 聊天</span>
        </span>
      </span>
    </button>
  );
}
