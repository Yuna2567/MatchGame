// Browser side of 慈濟島's 排行榜: nickname, look and 福氣點 earned so far.
// No real name or email; the key only lets this browser update its own row.
import { parseLook, type Look } from "../components/Avatar";
import type { StampId } from "./island";
import { isGoodName } from "./names";
import { readPref } from "./prefs";

const KEY = "island:board-key";

export interface IslandRow {
  place: number;
  nick: string;
  look: Look;
  points: number;
  mine: boolean;
}
export interface IslandBoard {
  rows: IslandRow[];
  mine: { place: number; points: number } | null;
}

function boardKey(): string {
  try {
    const old = localStorage.getItem(KEY);
    if (old) return old;
    const next = crypto.randomUUID();
    localStorage.setItem(KEY, next);
    return next;
  } catch {
    return crypto.randomUUID();
  }
}

/** Saves this player's row and returns the board. With 0 points the row is taken off. */
export async function syncBoard(nick: string, look: Look, points: number, on: { game?: StampId; easy?: boolean } = {}): Promise<IslandBoard> {
  const res = await fetch("/api/board", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: boardKey(), nick, look, points, ...on }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

// ------------------------------------------------- one board for each game

const BEST_KEYS: Record<StampId, string> = {
  match: "matchgame:best",
  blocks: "blockgame:best",
  recycle: "recyclegame:best",
  bamboo: "bamboogame:best",
  kitchen: "kitchengame:best",
  relief: "reliefgame:best",
};
/** Where this browser keeps its best score. 長輩模式 is easier, so it has its own. */
export const bestKey = (game: StampId, easy: boolean) => `${BEST_KEYS[game]}${easy ? ":easy" : ""}`;
export const readBest = (game: StampId, easy: boolean) => Math.max(0, Math.floor(Number(readPref(bestKey(game, easy)))) || 0);

/** Sends this player's best in one game and returns that game's board. */
export function syncGameBoard(game: StampId, easy: boolean): Promise<IslandBoard> {
  const nick = readPref("island:nick");
  const named = isGoodName(nick);
  // Without a name yet (straight into a game) the board can be read, not joined.
  return syncBoard(named ? nick : "島上的朋友", parseLook(readPref("island:look")), named ? readBest(game, easy) : 0, { game, easy });
}
