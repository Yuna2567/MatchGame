"use client";

import Link from "next/link";
import { ShareButton } from "./ShareDialog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import "../kitchen/kitchen.css";
import ColorModeModal from "./ColorModeModal";
import { IngredientArt, LunchboxArt } from "./kitchenArt";
import type { ColorMode } from "./icons";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
import { roundSeconds, useEasy } from "../lib/easy";
import { REVIVE_SECONDS, ReviveBox } from "./Revive";
import { Kbd, KeyRow, NUMBER_KEYS, focusedControl, ignoreGameKey } from "./KeyHint";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { BackToIsland, BarIcons, BarScore, GameBar, GamePage, PauseButton, PauseSheet, TimeBar } from "./GameChrome";
import { KITCHEN_GOAL_MEALS, earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import {
  BIG_POINTS,
  BOX_NAME,
  BOX_SIDES,
  INGREDIENTS,
  MEAL_POINTS,
  QUICK_BONUS,
  ROUND_SECONDS,
  RUSH_BONUS,
  RUSH_COUNT,
  SHELF_COLS,
  SPECIAL_BONUS,
  ingredientName,
  easyOrder,
  makeOrder,
  mealScore,
  missing,
  planRound,
  tapResult,
  type IngredientId,
  type Order,
  type RoundPlan,
} from "../lib/kitchen";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import { sound } from "../lib/sound";
import { bestKey } from "../lib/board";
import { GameRank, RankButton } from "./GameBoard";

/** How long the "served" stamp stays up; the clock stops meanwhile. */
const SERVE_PAUSE_MS = 650;
const START_BOX: IngredientId[] = ["rice", "greens", "tofu", "mushroom"];
const PREVIEW: IngredientId[] = ["greens", "corn", "carrot", "kelp", "mushroom", "pumpkin", "eryngii"];

type Screen = "start" | "playing" | "over";

interface Served {
  points: number;
  quick: boolean;
  thanks: string;
}

/** What to shake: a shelf ingredient or the lunchbox. n restarts the animation. */
interface Shake {
  target: IngredientId | "box";
  n: number;
}

const noSubscribe = () => () => {};

function CheckMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" focusable="false">
      <path d="M3 11c2 1 4 3 5 5 3-6 6-9 10-12" fill="none" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--kit-alert)" }} />
    </svg>
  );
}

export default function KitchenGame() {
  const easy = useEasy();
  const recordKey = bestKey("kitchen", easy);
  const seconds = roundSeconds(ROUND_SECONDS, easy);
  const [screen, setScreen] = useState<Screen>("start");
  // Saved settings live in this browser only, so the server renders defaults.
  const savedMode = useSyncExternalStore<ColorMode>(noSubscribe, () => readColorMode() ?? "normal", () => "normal");
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;
  const [showColorMode, setShowColorMode] = useState(false);
  const [muted, setMuted] = useState(false);
  /** The pause sheet is open; the clock waits. */
  const [paused, setPaused] = useState(false);
  const savedBest = useSyncExternalStore(noSubscribe, () => Number(readPref(recordKey)) || 0, () => 0);
  const [newRecord, setNewRecord] = useState<number | null>(null);
  const best = Math.max(savedBest, newRecord ?? 0);
  const [newBest, setNewBest] = useState(false);
  /** First-ever kitchen stamp just earned: the popup is up and the clock waits. */
  const [stampPopup, setStampPopup] = useState(false);
  /** 福氣點 from the last round; `id` changes so an early-quit note shows again. */
  const [gained, setGained] = useState({ n: 0, id: 0, quit: false });
  /** Score already paid for in this round, when 復活 carries it on. */
  const paidRef = useRef(0);
  const [order, setOrder] = useState<Order | null>(null);
  const [inBox, setInBox] = useState<IngredientId[]>([]);
  const [clean, setClean] = useState(true);
  const [meals, setMeals] = useState(0);
  const [quickMeals, setQuickMeals] = useState(0);
  const [specialMeals, setSpecialMeals] = useState(0);
  /** Set at the start of each round; decides when the rush comes. */
  const planRef = useRef<RoundPlan>({ rushAt: 3 });
  const [score, setScore] = useState(0);
  const [msLeft, setMsLeft] = useState(ROUND_SECONDS * 1000);
  const [served, setServed] = useState<Served | null>(null);
  const [shake, setShake] = useState<Shake | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const msLeftRef = useRef(ROUND_SECONDS * 1000);
  /** Clock reading when the current order appeared, for the quick bonus. */
  const orderStartRef = useRef(ROUND_SECONDS * 1000);
  const serveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const play = useCallback(
    (fn: () => void) => {
      if (!muted) fn();
    },
    [muted]
  );

  const finish = useCallback(() => {
    play(sound.win);
    const previous = Number(readPref(recordKey)) || 0;
    if (score > previous) {
      writePref(recordKey, String(score));
      setNewRecord(score);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
    const points = earnRoundPoints("kitchen", meals, { paid: paidRef.current });
    paidRef.current = meals;
    setGained((g) => ({ n: points, id: g.id + 1, quit: false }));
    setScreen("over");
  }, [play, score, meals, recordKey]);
  // The clock calls the latest finish(), which knows the final count.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // The clock stops while the tab is hidden, while a served box is shown and
  // while the stamp popup is open.
  const [away, setAway] = useState(false);
  useEffect(() => {
    const onHide = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    if (screen !== "playing" || served || away || stampPopup || paused) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      msLeftRef.current = Math.max(0, msLeftRef.current - (now - last));
      last = now;
      setMsLeft(msLeftRef.current);
      if (msLeftRef.current <= 0) {
        clearInterval(id);
        finishRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [screen, served, away, stampPopup, paused]);

  useEffect(
    () => () => {
      if (serveTimer.current) clearTimeout(serveTimer.current);
    },
    []
  );

  const nextOrder = (done: number, prev: Order | null) => {
    const next = easy ? easyOrder(prev) : makeOrder(done, prev, planRef.current);
    setOrder(next);
    setInBox([]);
    setClean(true);
    setNote(next.rushNo === 1 ? `人多了，一下來了 ${RUSH_COUNT} 份急單` : null);
    setShake(null);
    orderStartRef.current = msLeftRef.current;
  };

  const start = () => {
    paidRef.current = 0;
    if (serveTimer.current) clearTimeout(serveTimer.current);
    msLeftRef.current = seconds * 1000;
    setMsLeft(msLeftRef.current);
    setScore(0);
    setMeals(0);
    setQuickMeals(0);
    setSpecialMeals(0);
    planRef.current = planRound();
    setServed(null);
    setNewBest(false);
    setStampPopup(false);
    setPaused(false);
    nextOrder(0, null);
    play(sound.click);
    setScreen("playing");
  };

  // 復活: the same round goes on with a little more time.
  const revive = () => {
    msLeftRef.current = REVIVE_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    orderStartRef.current = msLeftRef.current;
    setShake(null);
    setNewBest(false);
    play(sound.click);
    setScreen("playing");
  };

  const quit = () => {
    if (serveTimer.current) clearTimeout(serveTimer.current);
    setServed(null);
    setStampPopup(false);
    setPaused(false);
    const points = earnRoundPoints("kitchen", meals, { quit: true, paid: paidRef.current });
    setGained((g) => ({ n: points, id: g.id + 1, quit: true }));
    setScreen("start");
  };

  const keyActions = useRef<{ tap: (id: IngredientId) => void; serve: () => void }>({ tap: () => {}, serve: () => {} });
  const shakeIt = (target: Shake["target"]) => setShake((s) => ({ target, n: (s?.n ?? 0) + 1 }));

  const tap = (id: IngredientId) => {
    if (!order || served || screen !== "playing") return;
    const result = tapResult(order, inBox, id);
    if (result === "wrong") {
      setClean(false);
      shakeIt(id);
      setNote(`這份沒有點${ingredientName(id)}`);
      play(sound.error);
    } else if (result === "already") {
      setNote(`${ingredientName(id)}已經放了`);
    } else {
      const now = [...inBox, id];
      setInBox(now);
      // 長輩模式: a full box goes out by itself.
      if (easy && missing(order, now).length === 0) serveTimer.current = setTimeout(() => keyActions.current.serve(), 450);
      setNote(null);
      play(sound.click);
    }
  };

  const serve = () => {
    if (!order || served || screen !== "playing") return;
    const left = missing(order, inBox);
    if (left.length > 0) {
      shakeIt("box");
      setNote(`還少${left.map(ingredientName).join("、")}`);
      return;
    }
    const elapsed = orderStartRef.current - msLeftRef.current;
    const result = mealScore(order, elapsed, clean);
    const done = meals + 1;
    setScore((s) => s + result.points);
    setMeals(done);
    if (result.quick) setQuickMeals((n) => n + 1);
    if (order.type === "special") setSpecialMeals((n) => n + 1);
    setServed({ points: result.points, quick: result.quick, thanks: order.thanks });
    setNote(null);
    play(result.quick ? sound.win : sound.match);
    // The stamp is saved the moment the goal is reached, so ending early keeps it.
    if (done === KITCHEN_GOAL_MEALS && earnStamp("kitchen")) setStampPopup(true);
    serveTimer.current = setTimeout(() => {
      setServed(null);
      nextOrder(done, order);
    }, SERVE_PAUSE_MS);
  };

  // Keyboard: 1–9 and 0 take the shelf ingredients in order, Enter / Space serves.
  useEffect(() => {
    keyActions.current = { tap, serve };
  });
  useEffect(() => {
    if (screen !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (ignoreGameKey(e)) return;
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        e.preventDefault();
        setPaused(true);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        if (focusedControl(e)) return;
        e.preventDefault();
        if (!e.repeat) keyActions.current.serve();
        return;
      }
      const i = NUMBER_KEYS.indexOf(e.key);
      if (i < 0 || i >= INGREDIENTS.length || e.repeat) return;
      e.preventDefault();
      keyActions.current.tap(INGREDIENTS[i].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  const changeColorMode = (mode: ColorMode) => {
    setPickedMode(mode);
    writePref(COLOR_MODE_KEY, mode);
  };

  // Starting over keeps the 福氣點 of the round left behind, as 結束 does.
  const restart = () => {
    quit();
    start();
  };

  const barIcons = (
    <BarIcons
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onColorMode={() => {
        if (screen === "playing") setPaused(true);
        setShowColorMode(true);
      }}
    />
  );

  const colorModeModal = showColorMode && (
    <ColorModeModal
      inRound={screen !== "start"}
      mode={colorMode}
      onChange={changeColorMode}
      onClose={() => setShowColorMode(false)}
      preview={() => (
        <span className="flex flex-wrap gap-1.5">
          {PREVIEW.map((id) => (
            <span key={id} className="kit-root flex w-12 flex-col items-center rounded-xl py-1">
              <IngredientArt id={id} className="h-8 w-8" />
              <span className="text-[11px] font-bold">{ingredientName(id)}</span>
            </span>
          ))}
        </span>
      )}
    />
  );

  // Phones get one narrow column; on a computer (lg) the page widens per screen.
  const shell = (children: ReactNode, wide: string, bar: ReactNode, sub?: ReactNode) => (
    <div
      data-color-mode={colorMode}
      className="kit-root tc-game min-h-dvh w-full touch-manipulation select-none [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <GamePage width={wide} bar={bar} sub={sub}>
        {children}
      </GamePage>
      {paused && screen === "playing" && !stampPopup && (
        <PauseSheet
          onResume={() => setPaused(false)}
          onRestart={restart}
          onHome={quit}
          onIsland={quit}
        />
      )}
      {colorModeModal}
    </div>
  );

  if (screen === "start") {
    return shell(
      <>
        <div className="kit-lg-card lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-10">
        <div className="kit-card kit-card-pink px-4 pt-4 pb-3 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:p-10">
          <LunchboxArt items={START_BOX} className="mx-auto block aspect-[220/140] w-full max-w-[17rem] lg:max-w-[28rem]" />
        </div>
        <div className="relative lg:self-center">
        <Sparkle className="absolute top-6 right-4 h-5 w-5 lg:-top-4 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-12 right-10 h-3.5 w-3.5 lg:top-1 lg:right-11 lg:h-4 lg:w-4" />
        <p className="mt-6 text-center lg:mt-0"><TitlePill className="text-sm">香積廚房</TitlePill></p>
        <h1 className="tc-title mt-3 text-center text-4xl lg:text-6xl">蔬食便當</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
        <p className="mt-3 text-center text-base lg:text-lg"><Mark>照點單</Mark>裝便當，{seconds} 秒內做越多越好</p>
        {best > 0 && <p className="kit-soft mt-1 text-center text-sm">最高分 <span className="tc-num text-base">{best}</span></p>}
        <button data-enter onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
          開始做便當
        </button>
        <RankButton game="kitchen" />
        <div className="kit-card relative mt-8 p-4 pt-6 text-sm leading-relaxed lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>點單上寫什麼，就從架子上<Mark>拿什麼</Mark>放進便當。</li>
            {easy && <li>要放的食材會<Mark>框起來</Mark>，照著點就好；放齊了會自己出餐。</li>}
            {!easy && <li>先放哪樣都可以，放齊了按「<Mark>出餐</Mark>」。</li>}
            {!easy && <li>
              便當有大有小，一份 {MEAL_POINTS} 到 {BIG_POINTS} 分；沒拿錯又做得快，再加 {QUICK_BONUS} 分。
            </li>}
            {!easy && <li>
              偶爾有「特別點單」，多 {SPECIAL_BONUS} 分；人多的時候會連來幾份急單，每份多 {RUSH_BONUS} 分。
            </li>}
            <li>一局做好 {KITCHEN_GOAL_MEALS} 份，可以拿到香積廚房的印章。</li>
          </ul>
          <ul className="kit-soft mt-3 hidden space-y-1.5 pt-1 lg:block">
            <KeyRow keys={["1 – 0"]}>拿架子上的食材</KeyRow>
            <KeyRow keys={["Enter"]}>出餐</KeyRow>
            <KeyRow keys={["Esc"]}>暫停</KeyRow>
          </ul>
        </div>
        </div>
        </div>
        {gained.quit && <PointsToast key={gained.id} n={gained.n} />}
      </>,
      "lg:max-w-5xl",
      <GameBar left={<BackToIsland />} right={barIcons} />
    );
  }

  if (screen === "over") {
    const short = KITCHEN_GOAL_MEALS - meals;
    return shell(
      <div className="text-center">
        <p className="tc-title text-3xl lg:text-4xl">時間到！</p>
        <div className="kit-card mt-4 px-4 py-4 lg:py-8">
          <p className="text-lg">
            做好 <b className="tc-num text-5xl font-normal">{meals}</b> 份便當
          </p>
          <p className="mt-1">
            得分 <b className="tc-num text-3xl font-normal">{score}</b>
          </p>
          {quickMeals > 0 && <p className="kit-soft mt-1 text-sm">其中 {quickMeals} 份又快又對</p>}
          {specialMeals > 0 && <p className="kit-soft mt-1 text-sm">接了 {specialMeals} 份特別點單</p>}
        </div>
        {short > 0 && <p className="kit-soft mt-3 text-sm">再多 {short} 份就有印章了</p>}
        <PointsGained n={gained.n} />
        <GameRank game="kitchen" score={score} easy={easy} />
        {newBest ? (
          <p className="mt-3"><span className="tc-pill text-sm">新紀錄！</span></p>
        ) : (
          best > 0 && <p className="kit-soft mt-3 text-sm">最高分 {best}</p>
        )}
        <ReviveBox what={`再玩 ${REVIVE_SECONDS} 秒`} onRevive={revive} />
        <button data-enter onClick={start} className="tc-btn mt-4 min-h-12 w-full py-3 text-lg">
          再玩一次
        </button>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <ShareButton path="/kitchen" className="tc-btn-2 min-h-11 py-2.5" text={meals > 0 ? `我在慈濟島玩「蔬食便當」，做好 ${meals} 份便當！換你來幫忙～` : "我在慈濟島玩「蔬食便當」，一起來做便當吧～"} />
          <Link href="/" className="tc-btn-2 min-h-11 py-2.5">
            回慈濟島
          </Link>
        </div>
      </div>,
      "lg:max-w-md",
      <GameBar left={<BackToIsland />} center={<h1 className="tc-title text-xl">蔬食便當</h1>} right={barIcons} />
    );
  }

  const ready = !!order && missing(order, inBox).length === 0;
  return shell(
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
      <aside className="hidden lg:col-start-2 lg:row-start-1 lg:block">
      <div className="hidden flex-col gap-4 text-sm lg:flex">
        <div className="kit-card p-4">
          <p className="flex items-baseline justify-between">
            <span>便當</span>
            <span className="tc-num text-lg">
              {meals} / {KITCHEN_GOAL_MEALS}
            </span>
          </p>
          <div className="kit-timer mt-2 h-2.5 overflow-hidden" style={{ backgroundColor: "var(--kit-paper-2)" }}>
            <span className="block h-full" style={{ width: `${Math.min(1, meals / KITCHEN_GOAL_MEALS) * 100}%` }} />
          </div>
        </div>
        <div className="kit-card relative mt-2 p-4 pt-6 leading-relaxed">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>點單上寫什麼，就從架子上拿什麼放進便當。</li>
            <li>先放哪樣都可以，放齊了按「出餐」。</li>
          </ul>
          <ul className="kit-soft mt-3 space-y-1.5 pt-1">
            <KeyRow keys={["1 – 0"]}>拿架子上的食材</KeyRow>
            <KeyRow keys={["Enter"]}>出餐</KeyRow>
            <KeyRow keys={["Esc"]}>暫停</KeyRow>
          </ul>
        </div>
      </div>
      </aside>

      <div data-kbd-play className="lg:col-start-1 lg:row-start-1">

      {order && (
        <div
          key={`${order.who}-${order.items.join()}`}
          className={`kit-ticket kit-ticket-in px-3 py-2 lg:mt-0 lg:px-5 lg:py-3 ${order.type === "special" ? "is-special" : order.type === "rush" ? "is-rush" : ""}`}
          aria-label="點單"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="kit-soft min-w-0 truncate text-xs font-bold">
              第 {meals + (served ? 0 : 1)} 份・{order.who}
            </p>
            <span className="kit-tag shrink-0 px-2 py-0.5 text-xs font-bold whitespace-nowrap">
              {order.type === "special"
                ? `特別點單 +${SPECIAL_BONUS}`
                : order.type === "rush"
                  ? `急單 ${order.rushNo}/${RUSH_COUNT}`
                  : BOX_NAME[order.size]}
            </span>
          </div>
          <ul className={`mt-1 flex flex-wrap gap-y-1 ${order.items.length > 4 ? "gap-x-2" : "gap-x-3"}`}>
            {order.items.map((id) => {
              const done = inBox.includes(id);
              return (
                <li key={id} className="relative flex items-center gap-1">
                  <IngredientArt id={id} className={`h-7 w-7 lg:h-9 lg:w-9 ${done ? "opacity-40" : ""}`} />
                  <span className={`text-base font-bold lg:text-lg ${done ? "kit-soft line-through" : ""}`}>{ingredientName(id)}</span>
                  {done && <CheckMark className="absolute -top-1 left-2 h-5 w-5" />}
                  <span className="sr-only">{done ? "（已放）" : ""}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="kit-card kit-card-pink relative mt-3 flex justify-center py-3 lg:py-5">
        <div
          key={shake?.target === "box" ? shake.n : "box"}
          className={shake?.target === "box" ? "kit-shake" : ""}
        >
          <LunchboxArt
            items={inBox}
            slots={order ? BOX_SIDES[order.size] : 3}
            className="block aspect-[220/140] h-[min(9.5rem,24dvh)] lg:h-[min(15rem,30dvh)]"
          />
        </div>
        {served && (
          <div className="absolute inset-0 flex items-center justify-center" role="status">
            <span className="kit-stamp flex h-24 w-24 rotate-[-10deg] flex-col items-center justify-center text-center leading-tight font-extrabold">
              <span className="tc-title text-2xl">出餐</span>
              <span className="text-sm">+{served.points}</span>
              <span className="text-xs">{served.quick ? "快又好" : served.thanks}</span>
            </span>
          </div>
        )}
      </div>

      <p className="mt-1 min-h-6 text-center text-sm font-bold" role="status" aria-live="polite">
        {note}
      </p>

      <div className="mt-1 space-y-2" aria-label="食材架">
        {[INGREDIENTS.slice(0, SHELF_COLS), INGREDIENTS.slice(SHELF_COLS)].map((row, r) => (
          <div key={r} className="kit-shelf grid grid-cols-5 gap-1 px-0.5 pb-2 lg:gap-2 lg:px-1">
            {row.map((ing, c) => {
              const shaking = shake?.target === ing.id;
              // 長輩模式 lights up what this order still needs.
              const wanted = easy && !!order && !served && missing(order, inBox).includes(ing.id);
              return (
                <button
                  key={ing.id}
                  onClick={() => tap(ing.id)}
                  className={`kit-btn relative flex min-h-[4.25rem] min-w-0 flex-col items-center justify-center px-0.5 py-1 [@media(min-height:700px)]:min-h-[6rem] lg:min-h-[6rem] ${wanted ? "z-10 ring-4 ring-(--tc-coral)" : easy ? "opacity-45" : ""}`}
                >
                  <Kbd className="kit-soft absolute top-1.5 left-1.5">{NUMBER_KEYS[r * SHELF_COLS + c]}</Kbd>
                  <span key={shaking ? shake.n : "still"} className={`flex flex-col items-center ${shaking ? "kit-shake" : ""}`}>
                    <IngredientArt id={ing.id} className="h-9 w-9 [@media(min-height:700px)]:h-12 [@media(min-height:700px)]:w-12 lg:h-12 lg:w-12" />
                    <span className="mt-0.5 text-[12px] [@media(min-height:700px)]:text-[14px] leading-none whitespace-nowrap lg:mt-1 lg:text-sm">{ing.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <button
        onClick={serve}
        disabled={!served && inBox.length === 0}
        className={`kit-btn kit-btn-gold mt-3 flex h-12 w-full items-center justify-center gap-2 text-lg lg:h-14 ${ready && !served ? "kit-ready" : ""}`}
      >
        出餐
        <Kbd className="text-(--kit-ink)">Enter</Kbd>
      </button>
      </div>
      {stampPopup && <StampPopup id="kitchen" onContinue={() => setStampPopup(false)} />}
    </div>,
    "lg:max-w-5xl",
    <GameBar
      left={<PauseButton onClick={() => setPaused(true)} disabled={paused || stampPopup} />}
      center={<BarScore value={score} unit="分" sub={`便當 ${meals} / ${KITCHEN_GOAL_MEALS}`} label={`得分 ${score}，便當 ${meals} / ${KITCHEN_GOAL_MEALS}`} />}
      right={barIcons}
    />,
    <TimeBar
      msLeft={msLeft}
      total={seconds * 1000}
      track={(share, low) => (
        <div className={`kit-timer h-3.5 flex-1 overflow-hidden ${low ? "is-low" : ""}`}>
          <span className="block h-full" style={{ width: `${share * 100}%` }} />
        </div>
      )}
    />
  );
}
