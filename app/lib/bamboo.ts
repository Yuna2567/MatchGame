// Rules for 竹筒歲月: coins fall, the player slides a bamboo bank to catch
// them. Positions are fractions of the play area (x of its width, y of its
// height), so the game plays the same on any screen size.

export const ROUND_SECONDS = 45;

/** Width of the bamboo bank, as a fraction of the play area. */
export const TUBE_W = 0.24;
/** Width of the bank while the 竹筒變寬 bonus is on. */
export const TUBE_W_WIDE = 0.34;
/** 長輩模式: a very wide bank, slow coins that never speed up, and no leaves. */
export const TUBE_W_EASY = 0.44;
const EASY_GAP = 1.25;
const EASY_SPEED = 0.3;
const EASY_JUMP = 0.4;
/** Height of the bank's mouth; a drop is caught when it reaches this line. */
export const CATCH_Y = 0.78;
/** A little extra reach on each side, so near misses still count. */
const CATCH_SLACK = 0.03;
/** How fast the bank moves with the arrow keys, in play-area widths per second. */
export const KEY_SPEED = 1.3;

/** Every COMBO_STEP coins in a row add COMBO_BONUS 元. */
export const COMBO_STEP = 6;
export const COMBO_BONUS = 5;

/** coin1/5/10 and the 紅包 are money; a leaf is not; a sparkle gives a short bonus. */
export type DropKind = "coin1" | "coin5" | "coin10" | "redbag" | "leaf" | "sparkle";
export type CoinKind = "coin1" | "coin5" | "coin10";

export const COINS: { kind: CoinKind; value: number; weight: number }[] = [
  { kind: "coin1", value: 1, weight: 60 },
  { kind: "coin5", value: 5, weight: 30 },
  { kind: "coin10", value: 10, weight: 10 },
];
/** Bamboo leaves drift down now and then. They cost nothing but end a streak. */
export const LEAF_CHANCE = 0.16;
const LEAF_CHANCE_WIND = 0.34;
/** Rare drops, once the round has warmed up. */
const REDBAG_CHANCE = 0.03;
const SPARKLE_CHANCE = 0.03;
const RARE_AFTER = 6;
export const REDBAG_VALUE = 20;

/** Drawn size of each drop, as a fraction of the play area's width. */
export const DROP_SIZE: Record<DropKind, number> = {
  coin1: 0.1,
  coin5: 0.115,
  coin10: 0.13,
  redbag: 0.13,
  leaf: 0.13,
  sparkle: 0.12,
};

export const VALUE: Record<DropKind, number> = { coin1: 1, coin5: 5, coin10: 10, redbag: REDBAG_VALUE, leaf: 0, sparkle: 0 };

const isMoney = (k: DropKind) => k !== "leaf" && k !== "sparkle";

// The pace ramps from start to end of the round.
const GAP_START = 1.1; // seconds between drops
const GAP_END = 0.6;
const SPEED_START = 0.38; // play-area heights per second
const SPEED_END = 0.68;
/** The next drop lands at most this far (sideways) from the last, so it can be reached. */
const MAX_JUMP = 0.7;
const POP_SECONDS = 0.8;
export const BANNER_SECONDS = 2.2;

/**
 * Timed things that change the round for a few seconds.
 * rain: lots of small coins, no leaves. wind: more leaves, swaying wider.
 * wide: the bank is wider. slow: everything falls slower.
 */
export type EffectKind = "rain" | "wind" | "wide" | "slow";
const EFFECT_SECONDS: Record<EffectKind, number> = { rain: 3.2, wind: 6, wide: 7, slow: 6 };
export const EFFECT_LABEL: Record<EffectKind, string> = {
  rain: "錢幣雨",
  wind: "起風了",
  wide: "竹筒變寬",
  slow: "慢慢掉",
};
/** A planned moment in the round: a timed effect, or a 紅包 dropped in. */
type PlannedKind = "rain" | "wind" | "redbag";
const BANNER_TEXT: Record<PlannedKind | "wide" | "slow" | "last", string> = {
  rain: "下錢幣雨了，快接",
  wind: "起風了，葉子變多",
  redbag: "紅包掉下來了",
  wide: "竹筒變寬了",
  slow: "東西掉得慢一點了",
  last: "最後 10 秒",
};

export interface Drop {
  id: number;
  kind: DropKind;
  x: number;
  /** Leaves sway around this x. */
  baseX: number;
  y: number;
  speed: number;
  /** Leaf sway phase and slight spin, picked when it appears. */
  phase: number;
  /** How far a leaf sways each side. */
  sway: number;
}

export interface Pop {
  id: number;
  x: number;
  text: string;
  age: number;
  bonus: boolean;
}

export interface Effect {
  kind: EffectKind;
  until: number;
}

export interface Banner {
  id: number;
  text: string;
  at: number;
}

export interface World {
  t: number;
  drops: Drop[];
  pops: Pop[];
  nextId: number;
  spawnIn: number;
  lastX: number;
  saved: number;
  combo: number;
  bestCombo: number;
  caught: Record<DropKind, number>;
  /** Moments still to come this round, earliest first. */
  plan: { at: number; kind: PlannedKind }[];
  effects: Effect[];
  banner: Banner | null;
  lastCall: boolean;
  easy: boolean;
}

export type GameEvent =
  | { type: "coin"; value: number; bonus: number }
  | { type: "leaf" }
  | { type: "miss" }
  | { type: "power" }
  | { type: "banner" };

/**
 * Picks 2–3 gentle moments for the round, spread out so they don't overlap.
 * Without a random source (e.g. during render) the round has none.
 */
function makePlan(random?: () => number, easy = false): World["plan"] {
  if (!random) return [];
  if (easy) return [{ at: 14, kind: "redbag" }, { at: 30, kind: "redbag" }];
  const kinds: PlannedKind[] = ["rain", "wind", "redbag"];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const count = random() < 0.5 ? 2 : 3;
  const slots = count === 2 ? [13, 27] : [9, 20, 30];
  return slots.map((s, i) => ({ at: s + (random() * 2 - 1) * 2.5, kind: kinds[i] }));
}

export function newWorld(random?: () => number, easy = false): World {
  return {
    t: 0,
    drops: [],
    pops: [],
    nextId: 1,
    spawnIn: 0.4,
    lastX: 0.5,
    saved: 0,
    combo: 0,
    bestCombo: 0,
    caught: { coin1: 0, coin5: 0, coin10: 0, redbag: 0, leaf: 0, sparkle: 0 },
    plan: makePlan(random, easy),
    effects: [],
    banner: null,
    lastCall: false,
    easy,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number) => clamp(t / ROUND_SECONDS, 0, 1);

export const spawnGap = (t: number) => lerp(GAP_START, GAP_END, ramp(t));
export const fallSpeed = (t: number) => lerp(SPEED_START, SPEED_END, ramp(t));

export const hasEffect = (w: Pick<World, "effects">, kind: EffectKind) => w.effects.some((e) => e.kind === kind);

/** The bank's width right now. */
export const tubeWidth = (w: Pick<World, "effects" | "easy">) => (w.easy ? TUBE_W_EASY : hasEffect(w, "wide") ? TUBE_W_WIDE : TUBE_W);

/** Keeps the bank's centre inside the play area. */
export const clampTube = (x: number, width: number = TUBE_W) => clamp(x, width / 2, 1 - width / 2);

function pickCoin(random: () => number, rain: boolean): CoinKind {
  // In coin rain the coins are mostly small ones.
  const weights = rain ? [80, 20, 0] : COINS.map((c) => c.weight);
  const total = weights.reduce((s, n) => s + n, 0);
  let r = random() * total;
  for (let i = 0; i < COINS.length; i++) {
    r -= weights[i];
    if (r < 0) return COINS[i].kind;
  }
  return "coin1";
}

/** 長輩模式: more of the bigger coins, nothing else. */
function easyCoin(random: () => number): CoinKind {
  const r = random();
  return r < 0.2 ? "coin1" : r < 0.7 ? "coin5" : "coin10";
}

export function pickKind(random: () => number, t = 0, effects: Effect[] = []): DropKind {
  const rain = effects.some((e) => e.kind === "rain");
  if (rain) return pickCoin(random, true);
  const wind = effects.some((e) => e.kind === "wind");
  const r = random();
  if (r < (wind ? LEAF_CHANCE_WIND : LEAF_CHANCE)) return "leaf";
  if (t > RARE_AFTER) {
    const r2 = random();
    if (r2 < REDBAG_CHANCE) return "redbag";
    // Only one bonus at a time, so a sparkle doesn't show while one is on.
    if (r2 < REDBAG_CHANCE + SPARKLE_CHANCE && !effects.some((e) => e.kind === "wide" || e.kind === "slow")) return "sparkle";
  }
  return pickCoin(random, false);
}

function leafX(d: Drop) {
  return clamp(d.baseX + Math.sin(d.y * 9 + d.phase) * d.sway, 0.05, 0.95);
}

/** Advances the round by dt seconds with the bank at tubeX. */
export function step(w: World, dt: number, tubeX: number, random: () => number = Math.random): { world: World; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const t = w.t + dt;
  const { easy } = w;
  let { nextId, spawnIn, lastX, saved, combo, bestCombo, banner, lastCall } = w;
  const caught = { ...w.caught };
  const pops = w.pops.map((p) => ({ ...p, age: p.age + dt })).filter((p) => p.age < POP_SECONDS);
  const drops: Drop[] = [];
  let effects = w.effects.filter((e) => e.until > t);
  const plan = [...w.plan];

  const say = (text: string) => {
    banner = { id: nextId++, text, at: t };
    events.push({ type: "banner" });
  };
  const addDrop = (kind: DropKind, x: number, speed: number) => {
    const sway = hasEffect({ effects }, "wind") ? 0.075 : 0.035;
    drops.push({ id: nextId++, kind, x, baseX: x, y: -0.08, speed, phase: random() * Math.PI * 2, sway });
  };

  // Planned moments.
  while (plan.length > 0 && plan[0].at <= t) {
    const { kind } = plan.shift()!;
    if (kind === "redbag") {
      addDrop("redbag", clamp(lastX + (random() * 2 - 1) * 0.35, 0.12, 0.88), easy ? EASY_SPEED : fallSpeed(t) * 0.85);
    } else {
      effects = [...effects.filter((e) => e.kind !== kind), { kind, until: t + EFFECT_SECONDS[kind] }];
      if (kind === "rain") spawnIn = Math.min(spawnIn, 0.15);
    }
    say(BANNER_TEXT[kind]);
  }
  if (!lastCall && t >= ROUND_SECONDS - 10) {
    lastCall = true;
    say(BANNER_TEXT.last);
  }

  const width = tubeWidth({ effects, easy });
  const reach = width / 2 + CATCH_SLACK;
  const pace = hasEffect({ effects }, "slow") ? 0.55 : 1;

  for (const d of w.drops) {
    const y = d.y + d.speed * pace * dt;
    const moved: Drop = { ...d, y };
    if (d.kind === "leaf") moved.x = leafX(moved);
    if (d.y < CATCH_Y && y >= CATCH_Y && Math.abs(moved.x - tubeX) <= reach) {
      caught[d.kind] += 1;
      if (d.kind === "leaf") {
        combo = 0;
        events.push({ type: "leaf" });
        pops.push({ id: nextId++, x: moved.x, text: "葉子不算喔", age: 0, bonus: false });
      } else if (d.kind === "sparkle") {
        const kind: EffectKind = random() < 0.5 ? "wide" : "slow";
        effects = [...effects.filter((e) => e.kind !== "wide" && e.kind !== "slow"), { kind, until: t + EFFECT_SECONDS[kind] }];
        events.push({ type: "power" });
        say(BANNER_TEXT[kind]);
      } else {
        combo += 1;
        bestCombo = Math.max(bestCombo, combo);
        const bonus = combo % COMBO_STEP === 0 ? COMBO_BONUS : 0;
        saved += VALUE[d.kind] + bonus;
        events.push({ type: "coin", value: VALUE[d.kind], bonus });
        pops.push({ id: nextId++, x: moved.x, text: `+${VALUE[d.kind]}`, age: 0, bonus: d.kind === "redbag" });
        if (bonus) pops.push({ id: nextId++, x: tubeX, text: `連續 ${combo} 枚 +${bonus}`, age: 0, bonus: true });
      }
      continue;
    }
    if (y > 1.1) {
      if (isMoney(d.kind)) {
        combo = 0;
        events.push({ type: "miss" });
      }
      continue;
    }
    drops.push(moved);
  }

  spawnIn -= dt;
  if (spawnIn <= 0 && t < ROUND_SECONDS - 1) {
    const rain = hasEffect({ effects }, "rain");
    const kind = easy ? easyCoin(random) : pickKind(random, t, effects);
    // Coin rain falls all over; otherwise each drop stays within reach of the last.
    const x = rain ? 0.1 + random() * 0.8 : clamp(lastX + (random() * 2 - 1) * (easy ? EASY_JUMP : MAX_JUMP), 0.08, 0.92);
    const kindPace = kind === "leaf" ? 0.7 : kind === "sparkle" ? 0.8 : rain ? 0.85 + random() * 0.1 : 0.92 + random() * 0.16;
    addDrop(kind, x, easy ? EASY_SPEED : fallSpeed(t) * kindPace);
    if (!rain) lastX = x;
    spawnIn += rain ? 0.24 : (easy ? EASY_GAP : spawnGap(t)) * (0.85 + random() * 0.3);
  }

  return {
    world: { t, drops, pops, nextId, spawnIn, lastX, saved, combo, bestCombo, caught, plan, effects, banner, lastCall, easy },
    events,
  };
}

/** The same round with its last `seconds` to play again, starting from an empty sky. */
export const revived = (w: World, seconds: number): World => ({
  ...w,
  t: ROUND_SECONDS - seconds,
  drops: [],
  pops: [],
  effects: [],
  banner: null,
  spawnIn: 0.4,
  combo: 0,
  lastCall: false,
});

export const isOver = (w: World) => w.t >= ROUND_SECONDS;

/** 0..1 progress of a pop, for fading it out. */
export const popProgress = (p: Pop) => p.age / POP_SECONDS;
