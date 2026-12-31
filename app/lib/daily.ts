// 今天的小任務: three small goals a day, for 福氣點. Same three for everyone on
// a given day; progress stays in this browser.
import { earnPoints } from "./points";
import { readPref, writePref } from "./prefs";

export type DailyId = "game" | "word" | "care" | "help" | "give" | "talk";

const KEY = "island:daily";
export const DAILY_KEYS = [KEY];
export const DAILY_POINTS = 15;
/** All three in one day. */
export const DAILY_ALL_POINTS = 20;
export const TALK_GOAL = 3;

export const DAILY_TEXT: Record<DailyId, string> = {
  game: "玩完一局任何遊戲",
  word: "到靜思堂看今天的好話",
  care: "到長照據點陪長輩動一動",
  help: "幫島上的人一個忙",
  give: "投竹筒，分享福氣點",
  talk: `跟 ${TALK_GOAL} 位島民說話`,
};

/** Today by this device's clock, e.g. "2026-12-31". */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** Days since 1970 by the local date, for picking what today brings. */
export const dayNumber = (day = today()) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/** Always a game, then one place to visit and one kind thing to do. */
export function dailyIds(day = today()): DailyId[] {
  const n = dayNumber(day);
  return ["game", (["word", "care"] as const)[n % 2], (["help", "talk", "give"] as const)[n % 3]];
}

export interface Daily {
  day: string;
  done: DailyId[];
  /** Islanders spoken to today. */
  talked: number[];
  /** Today's 好話 has given its points. */
  word?: boolean;
  /** Rounds of 健康操 finished today. */
  care?: number;
  /** Today's first 靜思語 and first film have given their points. */
  jingsi?: boolean;
  film?: boolean;
}

export function parseDaily(text: string | null): Daily {
  try {
    const v = JSON.parse(text ?? "");
    if (v?.day === today() && Array.isArray(v.done) && Array.isArray(v.talked)) return v;
  } catch {}
  return { day: today(), done: [], talked: [] };
}
export const readDailyText = () => readPref(KEY) ?? "";
/** Today's record as text, for showing on screen: the browser knows the date, the server's first paint does not. */
export const dailySnapshot = () => JSON.stringify(parseDaily(readDailyText()));
/** Before the date is known: nothing to show yet. */
export const NO_DAILY: Daily = { day: "", done: [], talked: [] };

/** Ticks off a goal if it is one of today's; returns the 福氣點 it gave (0 if none). */
export function markDaily(id: DailyId): number {
  const ids = dailyIds();
  const now = parseDaily(readDailyText());
  if (!ids.includes(id) || now.done.includes(id)) return 0;
  const done = [...now.done, id];
  writePref(KEY, JSON.stringify({ ...now, done }));
  return earnPoints(DAILY_POINTS + (ids.every((x) => done.includes(x)) ? DAILY_ALL_POINTS : 0));
}

/** Notes a chat with islander i; may tick off "talk". */
export function markTalk(i: number): number {
  const now = parseDaily(readDailyText());
  if (now.talked.includes(i)) return 0;
  const talked = [...now.talked, i];
  writePref(KEY, JSON.stringify({ ...now, talked }));
  return talked.length >= TALK_GOAL ? markDaily("talk") : 0;
}

// ---------------------------------------------------------------- 每日好話
// Plain wishes written for this game (not quotations). One a day, in order.
export const WORDS = [
  "把好話說出口，聽的人心裡就暖了。",
  "慢慢來，今天走一小步也很好。",
  "看見別人的好，自己也會開心。",
  "手心向下幫一個忙，心裡就多一份踏實。",
  "先微笑，再說話，事情會順一點。",
  "記得謝謝那個每天都在的人。",
  "少一點計較，多一點體諒。",
  "東西惜用一點，地球就輕鬆一點。",
  "想到就去做，善事不用等大。",
  "生氣的時候，先喝一口水。",
  "一個人走得快，一起走比較不會累。",
  "把今天過好，就是最好的準備。",
  "有人需要，剛好我在，這就是福氣。",
  "吃飯吃八分飽，留兩分幫助人。",
];
export const wordOfDay = () => WORDS[dayNumber() % WORDS.length];
export const WORD_POINTS = 10;
/** Takes today's 好話 home, once a day; returns all the 福氣點 it gave. */
export function takeWord(): number {
  const now = parseDaily(readDailyText());
  if (now.word) return 0;
  writePref(KEY, JSON.stringify({ ...now, word: true }));
  return earnPoints(WORD_POINTS) + markDaily("word");
}

export const CARE_POINTS = 15;
export const CARE_AGAIN_POINTS = 5;
/** After this many rounds in a day, 健康操 is just for fun. */
export const CARE_MAX = 5;
/** A round of 健康操 done: more for the first today, then a little. */
export function finishCare(): number {
  const now = parseDaily(readDailyText());
  const n = now.care ?? 0;
  writePref(KEY, JSON.stringify({ ...now, care: n + 1 }));
  return (n >= CARE_MAX ? 0 : earnPoints(n ? CARE_AGAIN_POINTS : CARE_POINTS)) + markDaily("care");
}

/** The day's first 靜思語 drawn, or first film watched, brings a few 福氣點; after that it is just for pleasure. */
export const JINGSI_POINTS = 5;
export const FILM_POINTS = 10;
export function takeFirst(what: "jingsi" | "film"): number {
  const now = parseDaily(readDailyText());
  if (now[what]) return 0;
  writePref(KEY, JSON.stringify({ ...now, [what]: true }));
  return earnPoints(what === "film" ? FILM_POINTS : JINGSI_POINTS);
}
