// Who else is walking around 慈濟島 right now. Players only share a made-up
// nickname (checked by names.ts), their character's look and where they stand.

import type { Look } from "../components/Avatar";

export interface Player {
  id: string;
  nick: string;
  look: Look;
  x: number;
  y: number;
  /** A preset greeting the player just sent, if any. */
  wave?: Greeting;
  /** A short line the player typed (checked by names.ts); gone after a few seconds and kept nowhere. */
  say?: string;
  /** Tells one line from the next, so the same words said twice show twice. */
  line?: number;
  /** Which copy of the island this player is on (1, 2, 3…). */
  room: number;
  /** When the server last heard from this player (ms). */
  at: number;
  /** Alone on the island and reporting only every SLOW_BEAT_MS. */
  slow?: boolean;
}

/** Preset words, grouped for the picker. */
export const GREETING_GROUPS = [
  { name: "打招呼", items: ["你好", "新年快樂", "再見"] },
  { name: "感謝", items: ["感恩", "謝謝你", "辛苦了"] },
  { name: "一起玩", items: ["一起玩吧", "跟我來", "等等我"] },
  { name: "鼓勵", items: ["加油", "好棒喔", "恭喜你"] },
  { name: "祝福", items: ["福氣滿滿", "平安喜樂", "身體健康"] },
] as const;
export const GREETINGS = GREETING_GROUPS.flatMap((g) => g.items);
export type Greeting = (typeof GREETING_GROUPS)[number]["items"][number];

/** How often each phone reports in, and when a quiet player disappears. */
export const BEAT_MS = 2500;
export const GONE_MS = 10000;
/** How long a typed line is sent out, and the pause before the next one. */
export const SAY_MS = 6000;
/**
 * With nobody else on the island there is nothing to show, so the phone reports
 * far less often (each report costs Upstash commands). Someone arriving sees
 * this player at once; this player sees them within one slow beat, then both
 * run at BEAT_MS.
 */
export const SLOW_BEAT_MS = 15000;
export const SLOW_GONE_MS = 40000;
export const goneAfter = (p: { slow?: boolean }) => (p.slow ? SLOW_GONE_MS : GONE_MS);
/**
 * How many people share one island. When it's full, newcomers get their own
 * copy (2 號島, 3 號島…) so nobody stands in a crowd. Raise for the real event.
 */
export const ISLAND_CAP = 10;
/** The most other players drawn at once, to keep phones smooth. */
export const MAX_SHOWN = ISLAND_CAP - 1;
/** Farther than this (map units) and a player is drawn faint, without a name tag. */
export const NEAR = 260;

const NICK_A = ["開心的", "勤勞的", "溫暖的", "愛笑的", "認真的", "有福的", "熱心的", "安靜的"];
const NICK_B = ["小慈", "小福", "小安", "小樂", "小善", "小勤", "小竹", "小米", "小豆", "小星"];

/** A friendly random nickname; call from an event or effect, never during render. */
export function randomNick(): string {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(NICK_A)}${pick(NICK_B)}`;
}

