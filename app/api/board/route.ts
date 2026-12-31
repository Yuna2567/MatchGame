import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseLook, type Look } from "../../components/Avatar";
import { isGoodName } from "../../lib/names";

// 慈濟島's 排行榜, by 福氣點 earned. Kept in the same Upstash Redis as the list
// of who is on the island; on one computer, in a file under .data (not in git).
// Points are counted in the player's browser, so this is for fun: don't give
// out prizes by it.

// Each game has its own list too, and 長輩模式 (easier rules) a separate one.
const TOP = 20;
/** Only the best rows are kept, so the free Redis plan never fills up. */
const KEEP = 500;
const MAX_POINTS = 100_000;
const MAX_SCORE = 10_000_000;
const GAMES = ["match", "blocks", "recycle", "bamboo", "kitchen", "relief"];

interface Person {
  nick: string;
  look: Look;
}
interface Row extends Person {
  id: string;
  points: number;
}
interface Store {
  put(row: Row): Promise<void>;
  drop(id: string): Promise<void>;
  top(): Promise<Row[]>;
  /** Place 1 is first; null when not on the board. */
  mine(id: string): Promise<{ place: number; points: number } | null>;
}

/** `best`: a lower score never replaces a higher one. */
function redisStore(url: string, token: string, name: string, best: boolean): Store {
  const SCORES = `${name}:scores`;
  const PEOPLE = `${name}:people`;
  const run = async (commands: (string | number)[][]): Promise<unknown[]> => {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const bad = out.find((r) => r.error);
    if (bad) throw new Error(bad.error);
    return out.map((r) => r.result);
  };
  return {
    async put({ id, nick, look, points }) {
      const [, , extra] = await run([
        best ? ["ZADD", SCORES, "GT", points, id] : ["ZADD", SCORES, points, id],
        ["HSET", PEOPLE, id, JSON.stringify({ nick, look })],
        ["ZRANGE", SCORES, 0, -(KEEP + 1)],
      ]);
      const old = extra as string[];
      if (old.length) await run([["ZREM", SCORES, ...old], ["HDEL", PEOPLE, ...old]]);
    },
    async drop(id) {
      await run([["ZREM", SCORES, id], ["HDEL", PEOPLE, id]]);
    },
    async top() {
      const [flat] = (await run([["ZREVRANGE", SCORES, 0, TOP - 1, "WITHSCORES"]])) as string[][];
      const ids = flat.filter((_, i) => i % 2 === 0);
      if (!ids.length) return [];
      const [people] = (await run([["HMGET", PEOPLE, ...ids]])) as (string | null)[][];
      return ids.flatMap((id, i) => {
        const text = people[i];
        return text ? [{ id, points: Number(flat[i * 2 + 1]), ...(JSON.parse(text) as Person) }] : [];
      });
    },
    async mine(id) {
      const [rank, score] = await run([["ZREVRANK", SCORES, id], ["ZSCORE", SCORES, id]]);
      return typeof rank === "number" ? { place: rank + 1, points: Number(score) } : null;
    },
  };
}

/** For one computer: kept in memory, and in a file while developing. */
function localStore(name: string, best: boolean): Store {
  const file = path.join(process.cwd(), ".data", `${name.replace(/^island:/, "").replaceAll(":", "-")}.json`);
  let rows: Map<string, Row> | null = null;
  const load = async () => {
    if (rows) return rows;
    const list = await readFile(file, "utf8").then((t) => JSON.parse(t) as Row[]).catch(() => []);
    return (rows ??= new Map(list.map((r) => [r.id, r])));
  };
  let queue: Promise<unknown> = Promise.resolve();
  const save = () => {
    queue = queue.then(async () => {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(`${file}.tmp`, JSON.stringify([...(rows ?? new Map<string, Row>()).values()]));
      await rename(`${file}.tmp`, file);
    }).catch(() => {}); // No disk (a serverless host): memory only.
    return queue;
  };
  const sorted = async () => [...(await load()).values()].sort((a, b) => b.points - a.points);
  return {
    async put(row) {
      const all = await load();
      const had = all.get(row.id)?.points ?? 0;
      all.set(row.id, best ? { ...row, points: Math.max(had, row.points) } : row);
      await save();
    },
    async drop(id) {
      if ((await load()).delete(id)) await save();
    },
    top: async () => (await sorted()).slice(0, TOP),
    async mine(id) {
      const all = await sorted();
      const i = all.findIndex((r) => r.id === id);
      return i < 0 ? null : { place: i + 1, points: all[i].points };
    },
  };
}

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const stores = new Map<string, Store>();
function storeFor(name: string, best: boolean): Store {
  const have = stores.get(name);
  if (have) return have;
  const made = url && token ? redisStore(url, token, name, best) : localStore(name, best);
  stores.set(name, made);
  return made;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail(400, "bad type");
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return fail(400, "bad json");
  const { key, nick, points, game } = body;
  if (game !== undefined && !(typeof game === "string" && GAMES.includes(game))) return fail(400, "bad game");
  if (typeof key !== "string" || !/^[a-zA-Z0-9-]{8,40}$/.test(key)) return fail(400, "bad key");
  if (!isGoodName(nick)) return fail(400, "bad nick");
  if (typeof points !== "number" || !Number.isInteger(points) || points < 0 || points > (game ? MAX_SCORE : MAX_POINTS)) return fail(400, "bad points");
  // The key itself is never stored or sent out.
  const id = createHash("sha256").update(key).digest("hex").slice(0, 32);
  const store = game ? storeFor(`island:board:${game}${body.easy === true ? ":easy" : ""}`, true) : storeFor("island:board", false);
  try {
    if (points > 0) await store.put({ id, nick, look: parseLook(JSON.stringify(body.look ?? null)), points });
    else if (!game) await store.drop(id);
    const [top, mine] = await Promise.all([store.top(), store.mine(id)]);
    return Response.json({
      // Names saved before the filter grew may not pass it now; the row stays, under a plain name.
      rows: top.map((r, i) => ({ place: i + 1, nick: isGoodName(r.nick) ? r.nick : "島上的朋友", look: r.look, points: r.points, mine: r.id === id })),
      mine,
    });
  } catch {
    return fail(503, "board unavailable");
  }
}
