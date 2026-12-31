"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, type Look } from "./Avatar";
import { CloseIcon } from "./GameChrome";
import { MAP_CHAR_H, MAP_CHAR_SCALE, PLAYER_TAG_H, PlayerTag, toView, viewSize, walksAway } from "./islandArt";
import { CHAT_MAX, chatProblem, tidyChat } from "../lib/names";
import { BEAT_MS, GREETINGS, GREETING_GROUPS, ISLAND_CAP, NEAR, SLOW_BEAT_MS, type Greeting, type Player } from "../lib/presence";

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
const WAVE_MS = 3500;
/** Typed lines stay up longer, and there is a pause before the next one. */
const SAY_MS = 6000;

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
  const lookRef = useRef(look);
  const getPosRef = useRef(getPos);
  const nickRef = useRef(nick);
  const waveRef = useRef<{ text: string; until: number } | null>(null);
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
      const line = waveRef.current && waveRef.current.until > Date.now() ? waveRef.current.text : undefined;
      const words = line === undefined ? {} : GREETINGS.includes(line as Greeting) ? { wave: line } : { say: line };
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
        lastRef.current = new Map(next.map((o) => [o.id, o]));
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
    waveRef.current = { text, until: Date.now() + (GREETINGS.includes(text as Greeting) ? WAVE_MS : SAY_MS) };
  }, []);

  const shown = useMemo(() => others.map((o) => (o.say && quiet.includes(o.id) ? { ...o, say: undefined } : o)), [others, quiet]);
  return { others: shown, total, online, wave, room, canType, quiet, toggleQuiet };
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

/** A small pill: how many friends are on the island, and preset greetings. */
export function FriendsBar({
  total,
  nick,
  online,
  room = 0,
  onWave,
  others,
  quiet,
  onQuiet,
  canType,
}: {
  room?: number;
  total: number;
  nick: string;
  online: boolean;
  onWave: (text: string) => void;
  others: Shown[];
  quiet: string[];
  onQuiet: (id: string) => void;
  /** The server takes typed lines. */
  canType: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** A short rest after sending, so nobody floods the island. */
  const [resting, setResting] = useState(false);
  useEffect(() => {
    if (!resting) return;
    const id = setTimeout(() => setResting(false), SAY_MS);
    return () => clearTimeout(id);
  }, [resting]);
  const send = () => {
    const line = tidyChat(text);
    const wrong = resting ? "等一下再說下一句" : chatProblem(line);
    setProblem(wrong);
    if (wrong) return;
    onWave(line);
    setText("");
    setResting(true);
    setOpen(false);
  };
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
            <span className="ml-1 text-(--hd-coral-text)">· 聊天</span>
          </span>
        </span>
      </button>
      {open && (
        <div className="hd-card bubble-pop relative origin-top-left p-2.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="關閉聊天"
            className="absolute top-1 right-1 flex h-10 w-10 items-center justify-center rounded-full text-(--tc-blue) hover:bg-white/70 active:scale-95"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
          <p className="px-1 pr-9 pb-2 text-xs text-(--hd-text)/75">
            你在島上叫「{nick}」{room > 0 && `，在 ${room} 號島（每座島最多 ${ISLAND_CAP} 人，滿了會開新的島）`}
          </p>
          {canType && (
            <form
              className="mb-2 px-0.5"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <div className="flex gap-1.5">
                <input
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setProblem(null);
                  }}
                  placeholder={`說句話，最多 ${CHAT_MAX} 個字`}
                  aria-label="自己打字說句話"
                  autoComplete="off"
                  enterKeyHint="send"
                  className="min-h-11 min-w-0 flex-1 rounded-full bg-white px-4 text-[16px] text-(--hd-navy) outline-none focus-visible:ring-2 focus-visible:ring-(--tc-blue)"
                />
                <button type="submit" className="hd-btn min-h-11 shrink-0 px-4 text-[15px]">
                  說
                </button>
              </div>
              <p role="status" className={`mt-1 px-1 text-xs ${problem ? "text-(--hd-coral-text)" : "text-(--hd-text)/75"}`}>
                {problem ?? "附近的人都看得到，請不要說個人資料。"}
              </p>
            </form>
          )}
          <div className="max-h-[min(40dvh,300px)] space-y-2 overflow-y-auto overscroll-contain pr-0.5">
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
            {canType && others.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {others.map((o) => (
                  <button key={o.id} type="button" aria-pressed={quiet.includes(o.id)} onClick={() => onQuiet(o.id)} className="min-h-9 rounded-full bg-white px-3 text-xs text-(--hd-navy)">
                    {quiet.includes(o.id) ? `再看「${o.nick}」說的話` : `不看「${o.nick}」說的話`}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
