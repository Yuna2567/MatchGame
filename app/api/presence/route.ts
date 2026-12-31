import { parseLook } from "../../components/Avatar";
import { GREETINGS, ISLAND_CAP, MAX_SHOWN, goneAfter, type Greeting, type Player } from "../../lib/presence";
import { isGoodChat, isGoodName } from "../../lib/names";

// Each phone posts where its player is every beat and gets the people on its
// own island back.
//
// Where the list lives:
// - On Vercel with Upstash Redis connected (its env vars are set by the
//   Vercel integration), everyone shares one list in Redis.
// - Otherwise (`next start` on one computer) it lives in this server's memory,
//   so phones on the same Wi-Fi still see each other.

const MAP_W = 500;
const MAP_H = 1000;
const KEY = "island:presence";
/** Set ISLAND_CHAT=off on the server to close typed chat at once; greetings stay. */
const CHAT_ON = process.env.ISLAND_CHAT !== "off";
/** Most people on all islands together; newcomers past this see an empty island. */
const MAX_PLAYERS = 200;

const fail = (status: number, error: string) => Response.json({ error }, { status });
const clamp = (n: unknown, max: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : null);

// ---- Storage ---------------------------------------------------------------

interface Store {
  all(): Promise<Player[]>;
  put(p: Player): Promise<void>;
  drop(ids: string[]): Promise<void>;
}

const memory = new Map<string, Player>();
const memoryStore: Store = {
  all: async () => [...memory.values()],
  put: async (p) => void memory.set(p.id, p),
  drop: async (ids) => ids.forEach((id) => memory.delete(id)),
};

/** The list expires if the island goes quiet; renewed about once a minute, not on every report. */
const LIST_TTL_S = 300;
const RENEW_MS = 60_000;

/** Upstash Redis over its REST API (no extra packages needed). */
function redisStore(url: string, token: string): Store {
  const run = async (commands: (string | number)[][]) => {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
    return (await res.json()) as { result?: unknown; error?: string }[];
  };
  let renewed = 0;
  return {
    async all() {
      const [{ result }] = await run([["HGETALL", KEY]]);
      const flat = Array.isArray(result) ? (result as string[]) : [];
      const list: Player[] = [];
      for (let i = 1; i < flat.length; i += 2) {
        try {
          list.push(JSON.parse(flat[i]) as Player);
        } catch {
          // A broken entry is skipped and swept later.
        }
      }
      return list;
    },
    async put(p) {
      const commands: (string | number)[][] = [["HSET", KEY, p.id, JSON.stringify(p)]];
      if (Date.now() - renewed > RENEW_MS) {
        renewed = Date.now();
        commands.push(["EXPIRE", KEY, LIST_TTL_S]);
      }
      await run(commands);
    },
    async drop(ids) {
      if (ids.length) await run([["HDEL", KEY, ...ids]]);
    },
  };
}

const redisUrl = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const store: Store = redisUrl && redisToken ? redisStore(redisUrl, redisToken) : memoryStore;

// ---- Islands ---------------------------------------------------------------

/** The lowest-numbered island with fewer than ISLAND_CAP people on it. */
function firstFreeRoom(players: Player[]) {
  const count = new Map<number, number>();
  for (const p of players) count.set(p.room, (count.get(p.room) ?? 0) + 1);
  let room = 1;
  while ((count.get(room) ?? 0) >= ISLAND_CAP) room += 1;
  return room;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad json");
  }
  const id = body.id;
  if (typeof id !== "string" || !/^[a-zA-Z0-9-]{8,40}$/.test(id)) return fail(400, "bad id");
  if (!isGoodName(body.nick)) return fail(400, "bad nick");
  const x = clamp(body.x, MAP_W);
  const y = clamp(body.y, MAP_H);
  if (x === null || y === null) return fail(400, "bad position");
  const wave = GREETINGS.includes(body.wave as Greeting) ? (body.wave as Greeting) : undefined;

  const say = CHAT_ON && isGoodChat(body.say) ? body.say : undefined;

  const line = (wave || say) && Number.isSafeInteger(body.line) ? (body.line as number) : undefined;

  try {
    const now = Date.now();
    const everyone = await store.all();
    const gone = everyone.filter((p) => now - p.at > goneAfter(p));
    const here = everyone.filter((p) => now - p.at <= goneAfter(p));
    if (gone.length) await store.drop(gone.map((p) => p.id));

    const me = here.find((p) => p.id === id);
    // Too many people at once: stop taking newcomers rather than slowing everyone down.
    if (!me && here.length >= MAX_PLAYERS) return Response.json({ others: [], total: 0, room: 0, everyone: here.length });
    // Stay on the same island; a newcomer joins the first island with room.
    const room = me?.room ?? firstFreeRoom(here);
    const others = here.filter((p) => p.id !== id && p.room === room);
    // The client slows down on the same rule (total === 0), so allow it a longer silence.
    const slow = others.length === 0;
    await store.put({ id, nick: body.nick, look: parseLook(JSON.stringify(body.look ?? null)), x, y, wave, say, line, room, at: now, slow });

    // Nearest players first, so the ones on screen are the ones drawn.
    others.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    return Response.json({
      others: others.slice(0, MAX_SHOWN).map(({ id, nick, look, x, y, wave, say, line }) => ({ id, nick, look, x, y, wave, say, line })),
      total: others.length,
      room,
      chat: CHAT_ON,
      everyone: here.length + (me ? 0 : 1),
      // Which list this server uses, to check the setup (no secrets).
      shared: store !== memoryStore,
    });
  } catch {
    return fail(503, "presence unavailable");
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (id && /^[a-zA-Z0-9-]{8,40}$/.test(id)) await store.drop([id]).catch(() => {});
  return new Response(null, { status: 204 });
}
