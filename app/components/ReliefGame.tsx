"use client";

import Link from "next/link";
import { ShareButton } from "./ShareDialog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import "../relief/relief.css";
import ColorModeModal from "./ColorModeModal";
import { BoxArt, ItemArt, TruckArt } from "./reliefArt";
import type { ColorMode } from "./icons";
import { BackToIsland, BarIcons, BarScore, GameBar, GamePage, PauseButton, PauseSheet, TimeBar } from "./GameChrome";
import StampEarned from "./StampEarned";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
import { roundSeconds, useEasy } from "../lib/easy";
import { REVIVE_SECONDS, ReviveBox } from "./Revive";
import { Kbd, KeyRow, NUMBER_KEYS, ignoreGameKey } from "./KeyHint";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { RELIEF_GOAL_BOXES, earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import {
  BOX_BONUS,
  ITEM_POINTS,
  RELIEF_ITEMS,
  ROUND_SECONDS,
  URGENT_BONUS,
  itemName,
  easySlip,
  makeSlip,
  pack,
  pickRequest,
  shuffledShelf,
  urgentMs,
  type BoxRequest,
  type ReliefItemId,
  type SlipLine,
} from "../lib/relief";
import { sound } from "../lib/sound";
import { bestKey } from "../lib/board";
import { GameRank, RankButton } from "./GameBoard";

/** A full box: flaps close, then it rides off to the truck. The clock waits meanwhile. */
const CLOSE_MS = 450;
const SHIP_MS = 950;
/** Rush boxes start from this box, about one in four, never two in a row. */
const URGENT_FROM = 2;
const URGENT_CHANCE = 0.25;
/** A delivery reshuffles the shelf now and then, from this box on. */
const RESTOCK_FROM = 2;
const RESTOCK_CHANCE = 0.22;
const START_SHELF = RELIEF_ITEMS.map((i) => i.id);

type Screen = "start" | "playing" | "over";
type Phase = "open" | "closing" | "shipping";

const noSubscribe = () => () => {};

export default function ReliefGame() {
  const easy = useEasy();
  const recordKey = bestKey("relief", easy);
  const seconds = roundSeconds(ROUND_SECONDS, easy);
  const [screen, setScreen] = useState<Screen>("start");
  // Saved settings live in this browser only, so the server renders defaults.
  const savedMode = useSyncExternalStore<ColorMode>(
    noSubscribe,
    () => readColorMode() ?? "normal",
    () => "normal"
  );
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;
  const [showColorMode, setShowColorMode] = useState(false);
  const [muted, setMuted] = useState(false);
  /** The pause sheet is open; the clock waits. */
  const [paused, setPaused] = useState(false);
  const savedBest = useSyncExternalStore(
    noSubscribe,
    () => Number(readPref(recordKey)) || 0,
    () => 0
  );
  const [newRecord, setNewRecord] = useState<number | null>(null);
  const best = Math.max(savedBest, newRecord ?? 0);
  const [newBest, setNewBest] = useState(false);
  const [newStamp, setNewStamp] = useState(false);
  // Open while the "stamp earned" popup shows; the clock waits.
  const [stampOpen, setStampOpen] = useState(false);
  /** 福氣點 from the last round; `id` changes so an early-quit note shows again. */
  const [gained, setGained] = useState({ n: 0, id: 0, quit: false });
  /** Score already paid for in this round, when 復活 carries it on. */
  const paidRef = useRef(0);

  const [slip, setSlip] = useState<SlipLine[]>([]);
  const [request, setRequest] = useState<BoxRequest | null>(null);
  const [shelf, setShelf] = useState<ReliefItemId[]>(START_SHELF);
  const [restockNo, setRestockNo] = useState(0);
  const [restockNote, setRestockNote] = useState(false);
  const lastRestock = useRef(0);
  /** Time left on a rush box, or null when the box isn't one. */
  const [urgent, setUrgent] = useState<{ ms: number; total: number } | null>(null);
  const urgentRef = useRef<{ ms: number; total: number } | null>(null);
  const [rushDone, setRushDone] = useState(0);
  const [inBox, setInBox] = useState<ReliefItemId[]>([]);
  const [phase, setPhase] = useState<Phase>("open");
  const [boxNo, setBoxNo] = useState(0);
  const [boxes, setBoxes] = useState(0);
  const [pieces, setPieces] = useState(0);
  const [score, setScore] = useState(0);
  const [shake, setShake] = useState<{ id: ReliefItemId; n: number } | null>(null);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [msLeft, setMsLeft] = useState(ROUND_SECONDS * 1000);
  const msLeftRef = useRef(ROUND_SECONDS * 1000);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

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
    const points = earnRoundPoints("relief", boxes, { paid: paidRef.current });
    paidRef.current = boxes;
    setGained((g) => ({ n: points, id: g.id + 1, quit: false }));
    setScreen("over");
  }, [play, score, boxes, recordKey]);
  // The clock calls the latest finish(), which knows the final count.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // The clock stops while a box is being closed and while the page is hidden,
  // so switching apps doesn't eat the player's time.
  const [away, setAway] = useState(false);
  useEffect(() => {
    const onHide = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    if (screen !== "playing" || phase !== "open" || away || stampOpen || paused) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      msLeftRef.current = Math.max(0, msLeftRef.current - dt);
      last = now;
      setMsLeft(msLeftRef.current);
      const rush = urgentRef.current;
      if (rush) {
        const ms = rush.ms - dt;
        if (ms <= 0) {
          urgentRef.current = null;
          setUrgent(null);
          setNote((n) => ({ text: "急件時間過了，照樣裝完就好", n: (n?.n ?? 0) + 1 }));
        } else {
          urgentRef.current = { ...rush, ms };
          setUrgent(urgentRef.current);
        }
      }
      if (msLeftRef.current <= 0) {
        clearInterval(id);
        finishRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [screen, phase, away, stampOpen, paused]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setRush = (next: { ms: number; total: number } | null) => {
    urgentRef.current = next;
    setUrgent(next);
  };

  const start = () => {
    paidRef.current = 0;
    clearTimers();
    const req = pickRequest(null, easy);
    setRequest(req);
    setSlip(easy ? easySlip(req) : makeSlip(0, req));
    setShelf(START_SHELF);
    setRestockNote(false);
    lastRestock.current = 0;
    setRush(null);
    setRushDone(0);
    setInBox([]);
    setPhase("open");
    setBoxNo((n) => n + 1);
    setBoxes(0);
    setPieces(0);
    setScore(0);
    setShake(null);
    setNote(null);
    msLeftRef.current = seconds * 1000;
    setMsLeft(msLeftRef.current);
    setNewBest(false);
    setNewStamp(false);
    setStampOpen(false);
    setPaused(false);
    play(sound.click);
    setScreen("playing");
  };

  // 復活: the same round goes on with a little more time.
  const revive = () => {
    msLeftRef.current = REVIVE_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    setRush(null);
    setShake(null);
    setNote(null);
    setNewBest(false);
    play(sound.click);
    setScreen("playing");
  };

  const quit = () => {
    clearTimers();
    setRush(null);
    setStampOpen(false);
    setPaused(false);
    const points = earnRoundPoints("relief", boxes, { quit: true, paid: paidRef.current });
    setGained((g) => ({ n: points, id: g.id + 1, quit: true }));
    setScreen("start");
  };

  const tap = (id: ReliefItemId) => {
    if (screen !== "playing" || phase !== "open" || stampOpen) return;
    const r = pack(slip, id);
    if (r.kind !== "in") {
      play(sound.error);
      setShake((s) => ({ id, n: (s?.n ?? 0) + 1 }));
      setNote((n) => ({
        text: r.kind === "not-listed" ? `這箱不用${itemName(id)}` : `${itemName(id)}已經夠了`,
        n: (n?.n ?? 0) + 1,
      }));
      return;
    }
    setSlip(r.slip);
    setInBox((list) => [...list, id]);
    setPieces((n) => n + 1);
    const rushed = r.full && urgentRef.current !== null;
    setScore((s) => s + ITEM_POINTS + (r.full ? BOX_BONUS : 0) + (rushed ? URGENT_BONUS : 0));
    setNote(null);
    if (!r.full) {
      play(sound.click);
      return;
    }
    const wasUrgent = urgentRef.current !== null;
    setRush(null);
    if (rushed) setRushDone((n) => n + 1);
    const done = boxes + 1;
    setBoxes(done);
    // The stamp is saved the moment the goal box is done, so quitting early still counts.
    if (done === RELIEF_GOAL_BOXES && earnStamp("relief")) {
      setNewStamp(true);
      setStampOpen(true);
    }
    setPhase("closing");
    play(rushed ? sound.win : sound.match);
    timers.current.push(
      setTimeout(() => setPhase("shipping"), CLOSE_MS),
      setTimeout(() => {
        const req = pickRequest(request, easy);
        const nextSlip = easy ? easySlip(req) : makeSlip(done, req);
        setRequest(req);
        setSlip(nextSlip);
        setInBox([]);
        setBoxNo((n) => n + 1);
        setPhase("open");
        const restock = !easy && done >= RESTOCK_FROM && done - lastRestock.current >= 3 && Math.random() < RESTOCK_CHANCE;
        setRestockNote(restock);
        if (restock) {
          lastRestock.current = done;
          setShelf((s) => shuffledShelf(s));
          setRestockNo((n) => n + 1);
          timers.current.push(setTimeout(() => setRestockNote(false), 2200));
        }
        if (!easy && done >= URGENT_FROM && !wasUrgent && Math.random() < URGENT_CHANCE) {
          const ms = urgentMs(nextSlip);
          setRush({ ms, total: ms });
        }
      }, SHIP_MS)
    );
  };

  // Keyboard: 1–9 and 0 take the shelf items in the order they stand now.
  const keyActions = useRef({ tap, shelf });
  useEffect(() => {
    keyActions.current = { tap, shelf };
  });
  useEffect(() => {
    if (screen !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || ignoreGameKey(e)) return;
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        e.preventDefault();
        setPaused(true);
        return;
      }
      const i = NUMBER_KEYS.indexOf(e.key);
      const id = keyActions.current.shelf[i];
      if (i < 0 || !id) return;
      e.preventDefault();
      keyActions.current.tap(id);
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
        <span className="flex gap-1.5">
          {(["blanket", "bed", "xiangji", "rice", "water"] as const).map((id) => (
            <ItemArt key={id} id={id} className="h-11 w-11" />
          ))}
        </span>
      )}
    />
  );

  // Phones get one narrow column; on a computer (lg) the page widens per screen.
  const shell = (children: ReactNode, wide: string, bar: ReactNode, sub?: ReactNode) => (
    <div
      data-color-mode={colorMode}
      className="rf-page tc-game min-h-dvh w-full touch-manipulation select-none [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <GamePage width={wide} bar={bar} sub={sub}>
        {children}
      </GamePage>
      {paused && screen === "playing" && !stampOpen && (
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

  const goalLine = `一局打包 ${RELIEF_GOAL_BOXES} 箱，就能蓋物資倉庫的印章。`;

  if (screen === "start") {
    return shell(
      <>
        <div className="rf-start-card lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-10">
        <div className="rf-lg-art lg:flex lg:items-center lg:justify-center">
        <div aria-hidden="true" className="mx-auto w-full max-w-[21rem] pt-4 lg:max-w-none lg:px-6 lg:py-8">
          <div className="flex items-end justify-center gap-1">
            <ItemArt id="bed" className="h-16 w-16 lg:h-24 lg:w-24" />
            <BoxArt items={["blanket", "water", "rice", "xiangji"]} closed={false} className="w-[46%]" />
            <ItemArt id="screen" className="h-16 w-16 lg:h-24 lg:w-24" />
          </div>
          <TruckArt boxes={5} className="mx-auto mt-3 w-[88%] lg:mt-10 lg:w-full" />
        </div>
        </div>
        <div className="relative lg:self-center">
        <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
        <h1 className="tc-title mt-5 text-center text-4xl lg:mt-0 lg:text-6xl">物資打包</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
        <p className="mt-3 text-center text-base lg:text-lg"><Mark>照著清單</Mark>打包慈濟的賑災物資，{seconds} 秒能裝幾箱？</p>
        {best > 0 && <p className="rf-muted mt-1 text-center text-sm">最高分 <span className="tc-num text-base">{best}</span></p>}
        <button data-enter onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
          開始打包
        </button>
        <RankButton game="relief" />
        <div className="rf-note rf-sketch-alt relative mt-8 p-4 pt-6 text-sm leading-relaxed lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            {easy ? (
              <>
                <li>要裝的東西會<Mark>框起來</Mark>，照著點就好。</li>
                <li>東西裝齊，箱子會自己封好送上車。</li>
              </>
            ) : (
              <>
                <li>看清單，點架子上的東西<Mark>放進箱子</Mark>。</li>
                <li>清單上沒有的、或數量已經夠了，就放不進去。</li>
                <li>東西裝齊，箱子會自己封好送上車。</li>
                <li>
                  每放一件 {ITEM_POINTS} 分，裝好一箱再加 {BOX_BONUS} 分。
                </li>
                <li><Mark>每箱有自己的需要</Mark>，像寒流多帶環保毛毯、停水多帶飲用水。</li>
                <li>
                  偶爾來個急件，在小時鐘走完前裝好，多加 {URGENT_BONUS} 分。
                </li>
                <li>物資到貨時，架子上的東西會換位置。</li>
                <li>越後面的清單越長。</li>
              </>
            )}
          </ul>
          <p className="mt-2 text-(--tc-coral)">{goalLine}</p>
          <ul className="rf-muted mt-3 hidden space-y-1.5 pt-1 lg:block">
            <KeyRow keys={["1 – 0"]}>拿架子上的東西</KeyRow>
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
    return shell(
      <div className="rf-lg-card my-auto text-center">
        <p className="tc-title text-3xl lg:text-4xl">時間到！</p>
        <div aria-hidden="true" className="mx-auto mt-2 w-56 lg:w-72">
          <TruckArt boxes={boxes} className="w-full" />
        </div>
        <p className="mt-2 text-lg">
          打包了 <b className="tc-num text-5xl font-normal">{boxes}</b> 箱
        </p>
        <p className="rf-muted mt-1 text-sm">
          得分 {score}・共裝 {pieces} 件{rushDone > 0 ? `・急件 ${rushDone} 箱` : ""}
        </p>
        {newStamp && <StampEarned place="物資倉庫" />}
        {!newStamp && boxes < RELIEF_GOAL_BOXES && <p className="rf-muted mt-2 text-sm">{goalLine}</p>}
        <PointsGained n={gained.n} />
        <GameRank game="relief" score={score} easy={easy} />
        {newBest ? (
          <p className="mt-3"><span className="tc-pill text-sm">新紀錄！</span></p>
        ) : (
          best > 0 && <p className="rf-muted mt-2 text-sm">最高分 {best}</p>
        )}
        <ReviveBox what={`再玩 ${REVIVE_SECONDS} 秒`} onRevive={revive} />
        <button data-enter onClick={start} className="tc-btn mt-4 min-h-12 w-full py-3 text-lg">
          再玩一次
        </button>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <ShareButton path="/relief" className="tc-btn-2 min-h-11 py-2.5" text={boxes > 0 ? `我在慈濟島玩「物資打包」，打包了 ${boxes} 箱！換你來幫忙～` : "我在慈濟島玩「物資打包」，一起來打包物資吧～"} />
          <Link href="/" className="tc-btn-2 min-h-11 py-2.5">
            回慈濟島
          </Link>
        </div>
      </div>,
      "lg:max-w-lg",
      <GameBar left={<BackToIsland />} center={<h1 className="tc-title text-xl">物資打包</h1>} right={barIcons} />
    );
  }

  const shipping = phase === "shipping";
  return shell(
    <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
      <aside className="hidden lg:col-start-2 lg:row-start-1 lg:block">
      <div className="hidden flex-col gap-4 text-base lg:flex">
        <div className="rf-note rf-sketch-alt p-4">
          <p className="flex items-baseline justify-between">
            <span>{RELIEF_GOAL_BOXES} 箱印章</span>
            <span className="tc-num text-lg">
              {Math.min(boxes, RELIEF_GOAL_BOXES)} / {RELIEF_GOAL_BOXES}
            </span>
          </p>
          <TruckArt boxes={boxes} className={`mt-3 w-full ${boxes > 0 && shipping ? "rf-bump" : ""}`} />
          <div className="rf-timer rf-sketch mt-2 h-2.5 overflow-hidden" style={{ background: "var(--rf-paper-2)" }}>
            <div className="rf-timer-fill h-full" style={{ width: `${Math.min(1, boxes / RELIEF_GOAL_BOXES) * 100}%` }} />
          </div>
        </div>
        <div className="rf-note rf-sketch-alt relative mt-2 p-4 pt-6 leading-relaxed">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>看清單，點架子上的東西放進箱子。</li>
            <li>東西裝齊，箱子會自己封好送上車。</li>
          </ul>
          <ul className="rf-muted mt-3 space-y-1.5 pt-1">
            <KeyRow keys={["1 – 0"]}>拿架子上的東西</KeyRow>
            <KeyRow keys={["Esc"]}>暫停</KeyRow>
          </ul>
        </div>
      </div>
      </aside>

      <div className="flex flex-1 flex-col lg:col-start-1 lg:row-start-1">
      {/* What this box is for, large, then the slip beside the box. */}
      <div className="rf-stage flex flex-1 flex-col gap-2.5 p-2.5 lg:gap-3.5 lg:p-4">
        <section aria-label="這一箱的任務" className={`rf-task flex items-center gap-3 px-4 py-2.5 lg:gap-5 lg:px-6 lg:py-3 ${urgent ? "rf-task-urgent" : ""}`}>
          <p className="shrink-0 text-center text-xs leading-tight lg:text-base">
            第 <span className="tc-num block text-2xl leading-none text-white lg:text-4xl" style={{ color: "inherit" }}>{boxes + 1}</span> 箱
          </p>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold lg:text-lg">{request?.tag}</p>
            <p className="text-xl leading-tight font-bold lg:text-[2rem]">{request?.text}</p>
          </div>
          {urgent && (
            <div className="w-20 shrink-0 text-center lg:w-28" aria-label={`急件，剩 ${Math.ceil(urgent.ms / 1000)} 秒`}>
              <span className="text-base font-bold lg:text-xl">急件 +{URGENT_BONUS}</span>
              <div className="rf-urgent-bar mt-1 h-2 overflow-hidden">
                <div className="rf-urgent-fill h-full" style={{ width: `${(urgent.ms / urgent.total) * 100}%` }} />
              </div>
            </div>
          )}
        </section>

        <div className="grid flex-1 grid-cols-[1.12fr_1fr] gap-2 lg:grid-cols-2 lg:gap-5">
          <section aria-label="清單" className="rf-note rf-sketch-alt flex flex-col p-3 lg:px-5 lg:py-4">
            <p className="mb-1 text-sm font-bold lg:text-lg">照這張清單裝箱</p>
            <ul className="flex flex-1 flex-col justify-center gap-1.5 lg:gap-1.5">
              {slip.map((l) => {
                const done = l.have >= l.need;
                return (
                  <li key={l.id} className="flex items-center gap-1.5 lg:gap-3" aria-label={`${itemName(l.id)} ${l.have}/${l.need}`}>
                    <ItemArt id={l.id} className="h-8 w-8 shrink-0 lg:h-11 lg:w-11" />
                    <span className={`min-w-0 flex-1 text-[15px] leading-tight whitespace-nowrap lg:text-xl ${done ? "rf-slip-line-done" : ""}`}>{itemName(l.id)}</span>
                    <span className={`rf-count tc-num shrink-0 px-2 text-base lg:px-3 lg:text-xl ${done ? "rf-count-done" : ""}`} aria-hidden="true">
                      {l.have}/{l.need}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="relative flex flex-col items-center justify-center lg:justify-end">
            <div
              key={boxNo}
              className={`w-full max-w-[11.5rem] lg:max-w-[15rem] ${phase === "open" ? "rf-box-in" : phase === "closing" ? "rf-box-close" : "rf-box-ship"}`}
            >
              <BoxArt items={inBox} closed={phase !== "open"} className="w-full" />
            </div>
            <p className="mt-1 min-h-6 text-center text-sm leading-tight font-bold lg:text-lg" role="status">
              {phase !== "open" ? (
                <span className="rf-note-in inline-block">封箱上車</span>
              ) : restockNote && !note ? (
                <span key={`r${restockNo}`} className="rf-note-in rf-head inline-block">
                  架子換位置了
                </span>
              ) : (
                note && (
                  <span key={note.n} className="rf-note-in rf-head inline-block">
                    {note.text}
                  </span>
                )
              )}
            </p>
          </div>
        </div>

        <TruckArt boxes={boxes} className={`ml-auto w-40 lg:hidden [@media(max-height:760px)]:hidden ${boxes > 0 && shipping ? "rf-bump" : ""}`} />
      </div>

      <section
        key={restockNo}
        aria-label="物資架"
        className={`rf-shelf rf-sketch mt-2 grid grid-cols-5 gap-x-0.5 px-1.5 pt-1.5 lg:gap-x-2 lg:px-4 lg:pt-3 ${restockNo > 0 ? "rf-restock" : ""}`}
      >
        {shelf.map((id, i) => {
          // 長輩模式 lights up what this box still needs.
          const wanted = easy && phase === "open" && slip.some((l) => l.id === id && l.have < l.need);
          return (
          <button
            key={id}
            onClick={() => tap(id)}
            disabled={phase !== "open"}
            className={`rf-btn relative flex min-h-[72px] [@media(min-height:700px)]:min-h-[96px] min-w-0 flex-col items-center justify-end pb-1.5 ${i < 5 ? "rf-plank" : "rf-plank mb-1.5 lg:mb-3"} ${wanted ? "z-10 rounded-2xl ring-4 ring-(--tc-coral)" : easy ? "opacity-45" : ""}`}
          >
            <Kbd className="rf-muted absolute top-1 left-1">{NUMBER_KEYS[i]}</Kbd>
            <span key={shake?.id === id ? shake.n : 0} className={shake?.id === id ? "rf-shake block" : "block"}>
              <ItemArt id={id} className="h-11 w-11 [@media(min-height:700px)]:h-14 [@media(min-height:700px)]:w-14 lg:h-16 lg:w-16 lg:[@media(min-height:700px)]:h-16 lg:[@media(min-height:700px)]:w-16" />
            </span>
            <span className="rf-tag mt-0.5 px-1 text-[13px] leading-tight whitespace-nowrap lg:mt-1 lg:px-3 lg:py-0.5 lg:text-[17px]">{itemName(id)}</span>
          </button>
          );
        })}
      </section>
      </div>
      {stampOpen && <StampPopup id="relief" onContinue={() => setStampOpen(false)} />}
    </div>,
    "lg:max-w-5xl",
    <GameBar
      left={<PauseButton onClick={() => setPaused(true)} disabled={paused || stampOpen} />}
      center={<BarScore value={score} unit="分" sub={`裝好 ${boxes} / ${RELIEF_GOAL_BOXES} 箱`} label={`得分 ${score}，裝好 ${boxes} 箱`} />}
      right={barIcons}
    />,
    <TimeBar
      msLeft={msLeft}
      total={seconds * 1000}
      track={(share, low) => (
        <div className="rf-timer rf-sketch h-3.5 flex-1 overflow-hidden">
          <div className={`rf-timer-fill h-full ${low ? "rf-low" : ""}`} style={{ width: `${share * 100}%` }} />
        </div>
      )}
    />
  );
}
