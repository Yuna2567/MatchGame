// A challenge lives entirely in the share link (/match?c=...; older links
// sent to /?c=... are redirected there by next.config.ts), so no backend is
// needed. The format is "<version>.<level>.<seed>.<tools>.<seconds>.<blessing>",
// with "x" for tools/seconds when the sender got stuck instead of winning.
//
// Bump VERSION whenever board generation or the tile list changes: an old
// seed would otherwise silently produce a different board than the sender's.
// 長輩模式 builds its own boards, so its links carry VERSION_EASY.
const VERSION = "2";
const VERSION_EASY = "2e";
const PARAM = "c";
const MAX_LEVEL = 200;

export interface LevelResult {
  /** Power-ups used, counting a revive as one. */
  tools: number;
  seconds: number;
}

export interface Challenge {
  level: number;
  seed: number;
  /** The board is a 長輩模式 one. */
  easy: boolean;
  /** null when the sender is asking for help rather than showing a win. */
  result: LevelResult | null;
  /** Index into TILE_DEFS. */
  blessing: number;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000);
}

/** Deterministic random numbers in [0, 1): same seed, same sequence (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

export function challengeUrl(origin: string, c: Challenge): string {
  const value = [
    c.easy ? VERSION_EASY : VERSION,
    c.level,
    c.seed.toString(36),
    c.result ? c.result.tools : "x",
    c.result ? c.result.seconds : "x",
    c.blessing,
  ].join(".");
  return `${origin}/match?${PARAM}=${value}`;
}

function parseIntIn(text: string, min: number, max: number, radix = 10): number | null {
  if (!(radix === 36 ? /^[0-9a-z]{1,7}$/ : /^\d{1,6}$/).test(text)) return null;
  const n = parseInt(text, radix);
  return n >= min && n <= max ? n : null;
}

/** Reads a challenge from a query string; anything malformed is ignored. */
export function parseChallenge(search: string, blessingCount: number): Challenge | null {
  const parts = (new URLSearchParams(search).get(PARAM) ?? "").split(".");
  if (parts.length !== 6 || (parts[0] !== VERSION && parts[0] !== VERSION_EASY)) return null;
  const easy = parts[0] === VERSION_EASY;
  const level = parseIntIn(parts[1], 1, MAX_LEVEL);
  const seed = parseIntIn(parts[2], 0, 0xffffffff, 36);
  const blessing = parseIntIn(parts[5], 0, blessingCount - 1);
  if (level === null || seed === null || blessing === null) return null;
  if (parts[3] === "x" && parts[4] === "x") return { level, seed, easy, blessing, result: null };
  const tools = parseIntIn(parts[3], 0, 999);
  const seconds = parseIntIn(parts[4], 0, 86400);
  if (tools === null || seconds === null) return null;
  return { level, seed, easy, blessing, result: { tools, seconds } };
}

/** Fewer tools wins; equal tools are decided by time. */
export function compareResults(mine: LevelResult, theirs: LevelResult): "win" | "lose" | "tie" {
  const diff = mine.tools - theirs.tools || mine.seconds - theirs.seconds;
  return diff < 0 ? "win" : diff > 0 ? "lose" : "tie";
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m} 分 ${s} 秒` : `${s} 秒`;
}

export function formatTools(tools: number): string {
  return tools === 0 ? "沒用道具" : `用 ${tools} 個道具`;
}
