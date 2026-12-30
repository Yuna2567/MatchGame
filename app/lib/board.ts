// Browser side of 慈濟島's 排行榜: nickname, look and 福氣點 earned so far.
// No real name or email; the key only lets this browser update its own row.
import type { Look } from "../components/Avatar";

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
export async function syncBoard(nick: string, look: Look, points: number): Promise<IslandBoard> {
  const res = await fetch("/api/board", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: boardKey(), nick, look, points }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
