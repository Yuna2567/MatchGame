"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, type Look } from "./Avatar";
import { MAP_CHAR_H, MAP_CHAR_SCALE, toView } from "./islandArt";
import { BEAT_MS, GREETINGS, ISLAND_CAP, NEAR, randomNick, type Greeting, type Player } from "../lib/presence";

type Other = Omit<Player, "at">;
interface Shown extends Other {
  walking: boolean;
  /** Which way they face on the phone's map, from how they last moved. */
  facing: 1 | -1;
  /** The same in the computer view, where the island lies on its side. */
  facingLand: 1 | -1;
}

const ID_KEY = "island:pid";
const NICK_KEY = "island:nick";
const WAVE_MS = 3500;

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
export function usePresence(look: Look, getPos: () => { x: number; y: number }) {
  const [others, setOthers] = useState<Shown[]>([]);
  const [total, setTotal] = useState(0);
  const [nick, setNick] = useState("");
  const [online, setOnline] = useState(true);
  const [room, setRoom] = useState(0);
  const lookRef = useRef(look);
  const getPosRef = useRef(getPos);
  const waveRef = useRef<{ text: Greeting; until: number } | null>(null);
  const lastRef = useRef(new Map<string, Shown>());

  useEffect(() => {
    lookRef.current = look;
    getPosRef.current = getPos;
  }, [look, getPos]);

  useEffect(() => {
    // One id per tab, so two tabs on one phone are two players.
    const id = stored(sessionStorage, ID_KEY, () => crypto.randomUUID());
    const myNick = stored(localStorage, NICK_KEY, randomNick);
    let stopped = false;
    let busy = false;

    const beat = async () => {
      if (stopped || busy || document.hidden) return;
      busy = true;
      const { x, y } = getPosRef.current();
      const wave = waveRef.current && waveRef.current.until > Date.now() ? waveRef.current.text : undefined;
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id, nick: myNick, look: lookRef.current, x: Math.round(x), y: Math.round(y), wave }),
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
        setTotal(data.total);
        setRoom(data.room);
        setNick(myNick);
        setOnline(true);
      } catch {
        if (!stopped) setOnline(false);
      } finally {
        busy = false;
      }
    };

    const bye = () => {
      fetch(`/api/presence?id=${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true }).catch(() => {});
    };
    const timer = setInterval(beat, BEAT_MS);
    const first = setTimeout(beat, 0);
    window.addEventListener("pagehide", bye);
    return () => {
      stopped = true;
      clearInterval(timer);
      clearTimeout(first);
      window.removeEventListener("pagehide", bye);
      bye();
    };
  }, []);

  const wave = useCallback((text: Greeting) => {
    waveRef.current = { text, until: Date.now() + WAVE_MS };
  }, []);

  return { others, total, nick, online, wave, room };
}

/** The other players, drawn inside the island's foreground SVG. */
export function OtherPlayersLayer({
  others,
  me,
  land = false,
}: {
  others: Shown[];
  me?: { x: number; y: number };
  /** Drawn in the computer view (the island on its side). */
  land?: boolean;
}) {
  // People standing on the same spot (a doorway, say) step a little apart.
  // Worked out where they are drawn, so they step aside on screen.
  const placed: { x: number; y: number }[] = [];
  const meAt = me && toView(me, land);
  const spots = others.map((o) => {
    const seen = toView(o, land);
    let { x, y } = seen;
    for (let tries = 0; tries < 6 && [...placed, ...(meAt ? [meAt] : [])].some((p) => Math.hypot(p.x - x, p.y - y) < 12); tries++) {
      x = seen.x + (tries % 2 === 0 ? 1 : -1) * 14 * Math.ceil((tries + 1) / 2);
      y = seen.y + 3;
    }
    // Name tags of people close together stack upward instead of overlapping.
    const lift = placed.filter((p) => Math.abs(p.x - x) < 46 && Math.abs(p.y - y) < 14).length;
    placed.push({ x, y });
    return { x, y, lift, far: !!me && Math.hypot(o.x - me.x, o.y - me.y) > NEAR };
  });
  return (
    <g aria-hidden="true">
      {others.map((o, i) => (
        <g
          key={o.id}
          // Glide between reports so they walk instead of jumping.
          style={{ transform: `translate(${spots[i].x}px, ${spots[i].y}px)`, transition: `transform ${BEAT_MS}ms linear` }}
        >
          <g opacity={spots[i].far ? 0.45 : 0.92} transform={`scale(${MAP_CHAR_SCALE})`}>
            <Avatar look={o.look} walking={o.walking} facing={land ? o.facingLand : o.facing} />
          </g>
          {!spots[i].far && <g transform={`translate(0 ${-(MAP_CHAR_H + 7 + spots[i].lift * 11)}) scale(0.85)`}>
            <rect x={-o.nick.length * 4.2 - 5} y="-7" width={o.nick.length * 8.4 + 10} height="12" rx="6" fill="#ffffff" opacity={0.95} />
            <text y="2.4" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--tc-blue, #3561cf)">
              {o.nick}
            </text>
          </g>}
          {o.wave && (
            <g transform={`translate(0 ${-(MAP_CHAR_H + 20)}) scale(0.85)`}>
              <rect x={-o.wave.length * 5 - 7} y="-9" width={o.wave.length * 10 + 14} height="15" rx="7.5" fill="var(--tc-coral, #dd7b7c)" />
              <text y="2.6" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff">
                {o.wave}
              </text>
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
        <div className="hd-card bubble-pop origin-top-left p-2.5">
          <p className="px-1 pb-2 text-xs text-(--hd-text)/75">
            你在島上叫「{nick}」{room > 0 && `，在 ${room} 號島（每座島最多 ${ISLAND_CAP} 人，滿了會開新的島）`}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {GREETINGS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  onWave(g);
                  setOpen(false);
                }}
                className="hd-btn min-h-10 px-3.5 text-sm"
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
