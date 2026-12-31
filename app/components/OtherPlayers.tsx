"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, type Look } from "./Avatar";
import { CloseIcon } from "./GameChrome";
import { MAP_CHAR_H, MAP_CHAR_SCALE, PLAYER_TAG_H, PlayerTag, toView, viewSize } from "./islandArt";
import { BEAT_MS, GREETING_GROUPS, ISLAND_CAP, NEAR, SLOW_BEAT_MS, type Greeting, type Player } from "../lib/presence";

type Other = Omit<Player, "at">;
interface Shown extends Other {
  walking: boolean;
  /** Which way they face on the phone's map, from how they last moved. */
  facing: 1 | -1;
  /** The same in the computer view, where the island lies on its side. */
  facingLand: 1 | -1;
}

const ID_KEY = "island:pid";
const WAVE_MS = 3500;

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
  const lookRef = useRef(look);
  const getPosRef = useRef(getPos);
  const nickRef = useRef(nick);
  const waveRef = useRef<{ text: Greeting; until: number } | null>(null);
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
      const wave = waveRef.current && waveRef.current.until > Date.now() ? waveRef.current.text : undefined;
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id, nick: nickRef.current, look: lookRef.current, x: Math.round(x), y: Math.round(y), wave }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data: { others: Other[]; total: number; room: number } = await res.json();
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
            facing: dx < -1 ? -1 : dx > 1 ? 1 : (before?.facing ?? 1),
            // On its side the map's up is screen right.
            facingLand: dy > 1 ? -1 : dy < -1 ? 1 : (before?.facingLand ?? 1),
          };
        });
        lastRef.current = new Map(next.map((o) => [o.id, o]));
        setOthers(next);
        alone = data.total === 0;
        setTotal(data.total);
        setRoom(data.room);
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

  const wave = useCallback((text: Greeting) => {
    waveRef.current = { text, until: Date.now() + WAVE_MS };
  }, []);

  return { others, total, online, wave, room };
}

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
    for (let tries = 0; tries < 6 && [...placed, ...(meAt ? [meAt] : [])].some((p) => Math.hypot(p.x - x, p.y - y) < 12); tries++) {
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
  // Keep a bubble (about 130px wide) inside the map's ends.
  const half = 70 * k;
  return (
    <>
      {others.map((o, i) =>
        o.wave && !spots[i].far ? (
          <div
            key={`${o.id}:${o.wave}`}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{
              left: `${(Math.min(Math.max(spots[i].x, half), view.w - half) / view.w) * 100}%`,
              top: `${((tagTop(spots[i].y, spots[i].lift, k) - 4 * k) / view.h) * 100}%`,
              transition: `left ${BEAT_MS}ms linear, top ${BEAT_MS}ms linear`,
            }}
            role="status"
          >
            <span className="isle-wave-bubble hd-bubble bubble-pop block px-3.5 py-1.5 whitespace-nowrap">
              <span className="sr-only">{o.nick}說：</span>
              {o.wave}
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
            <Avatar look={o.look} walking={o.walking} facing={land ? o.facingLand : o.facing} />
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

/** A small pill: how many friends are on the island, and preset greetings. */
export function FriendsBar({
  total,
  nick,
  online,
  room = 0,
  onWave,
}: {
  room?: number;
  total: number;
  nick: string;
  online: boolean;
  onWave: (text: Greeting) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!nick) return null;
  return (
    <div className="pointer-events-auto flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex h-10 max-w-full items-center"
        aria-expanded={open}
      >
        <span
          className={`hd-chip flex h-8 max-w-full min-w-0 items-center gap-1.5 px-3 text-[13px] text-(--hd-navy) tabular-nums transition duration-150 group-active:translate-y-px ${
            open ? "bg-(--tc-pink-card)!" : ""
          }`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${online ? "bg-(--tc-blue)" : "bg-(--hd-text)/30"}`}
            aria-hidden="true"
          />
          <span className="truncate">
            {online ? `${room > 1 ? `${room} 號島・` : ""}${total > 0 ? `島上還有 ${total} 位朋友` : "島上目前只有你"}` : "連不上其他朋友"}
            <span className="ml-1 text-(--hd-coral-text)">· 打招呼</span>
          </span>
        </span>
      </button>
      {open && (
        <div className="hd-card bubble-pop relative origin-top-left p-2.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="關閉打招呼"
            className="absolute top-1 right-1 flex h-10 w-10 items-center justify-center rounded-full text-(--tc-blue) hover:bg-white/70 active:scale-95"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
          <p className="px-1 pr-9 pb-2 text-xs text-(--hd-text)/75">
            你在島上叫「{nick}」{room > 0 && `，在 ${room} 號島（每座島最多 ${ISLAND_CAP} 人，滿了會開新的島）`}
          </p>
          <div className="max-h-[min(52dvh,340px)] space-y-2 overflow-y-auto overscroll-contain pr-0.5">
            {GREETING_GROUPS.map((group) => (
              <div key={group.name}>
                <p className="px-1 pb-1 text-[11px] tracking-[0.12em] text-(--hd-coral-text)">{group.name}</p>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        onWave(g);
                        setOpen(false);
                      }}
                      className="hd-btn min-h-10 px-3 text-sm"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
