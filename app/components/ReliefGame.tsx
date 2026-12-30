"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import "../relief/relief.css";
import ColorModeModal from "./ColorModeModal";
import { BoxArt, ItemArt, TruckArt } from "./reliefArt";
import type { ColorMode } from "./icons";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import StampEarned from "./StampEarned";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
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

const BEST_KEY = "reliefgame:best";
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
  const savedBest = useSyncExternalStore(
    noSubscribe,
    () => Number(readPref(BEST_KEY)) || 0,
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
    const previous = Number(readPref(BEST_KEY)) || 0;
    if (score > previous) {
      writePref(BEST_KEY, String(score));
      setNewRecord(score);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
    setGained((g) => ({ n: earnRoundPoints("relief", boxes), id: g.id + 1, quit: false }));
    setScreen("over");
  }, [play, score, boxes]);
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
    if (screen !== "playing" || phase !== "open" || away || stampOpen) return;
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
  }, [screen, phase, away, stampOpen]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setRush = (next: { ms: number; total: number } | null) => {
    urgentRef.current = next;
    setUrgent(next);
  };

  const start = () => {
    clearTimers();
    const req = pickRequest(null);
    setRequest(req);
    setSlip(makeSlip(0, req));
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
    msLeftRef.current = ROUND_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    setNewBest(false);
    setNewStamp(false);
    setStampOpen(false);
    play(sound.click);
    setScreen("playing");
  };

  const quit = () => {
    clearTimers();
    setRush(null);
    setStampOpen(false);
    setGained((g) => ({ n: earnRoundPoints("relief", boxes, { quit: true }), id: g.id + 1, quit: true }));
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
        const req = pickRequest(request);
        const nextSlip = makeSlip(done, req);
        setRequest(req);
        setSlip(nextSlip);
        setInBox([]);
        setBoxNo((n) => n + 1);
        setPhase("open");
        const restock = done >= RESTOCK_FROM && done - lastRestock.current >= 3 && Math.random() < RESTOCK_CHANCE;
        setRestockNote(restock);
        if (restock) {
          lastRestock.current = done;
          setShelf((s) => shuffledShelf(s));
          setRestockNo((n) => n + 1);
          timers.current.push(setTimeout(() => setRestockNote(false), 2200));
        }
        if (done >= URGENT_FROM && !wasUrgent && Math.random() < URGENT_CHANCE) {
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

  const muteButton = (
    <button
      onClick={() => setMuted((m) => !m)}
      aria-label={muted ? "開啟音效" : "關閉音效"}
      className="tc-ico h-11 w-11"
    >
      {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
    </button>
  );

  const colorModeModal = showColorMode && (
    <ColorModeModal
      mode={colorMode}
      onChange={changeColorMode}
      onClose={() => setShowColorMode(false)}
      preview={() => (
        <span className="flex gap-1.5">
          {(["blanket", "water", "med", "coat", "mat"] as const).map((id) => (
            <ItemArt key={id} id={id} className="h-11 w-11" />
          ))}
        </span>
      )}
    />
  );

  // Phones get one narrow column; on a computer (lg) the page widens per screen.
  const shell = (children: ReactNode, wide = "lg:max-w-5xl") => (
    <div
      data-color-mode={colorMode}
      className="rf-page tc-game min-h-dvh w-full touch-manipulation select-none [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <main className={`mx-auto flex min-h-dvh w-full max-w-sm flex-col px-3 py-3 lg:justify-center lg:px-8 lg:py-10 ${wide}`}>{children}</main>
      {colorModeModal}
    </div>
  );

  const goalLine = `一局打包 ${RELIEF_GOAL_BOXES} 箱，就能蓋物資倉庫的印章。`;

  if (screen === "start") {
    return shell(
      <>
        <div className="flex items-center justify-between">
          <Link href="/" className="rf-btn rf-plain rf-sketch flex h-11 items-center px-4 text-sm">
            ← 回慈濟島
          </Link>
          {muteButton}
        </div>
        <div className="rf-start-card lg:mt-5 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-10">
        <div className="rf-lg-art lg:flex lg:items-center lg:justify-center">
        <div aria-hidden="true" className="relative mx-auto mt-4 h-40 w-full max-w-[19rem] lg:mt-0 lg:scale-[1.3]">
          <TruckArt boxes={4} className="absolute right-0 bottom-0 w-[64%]" />
          <BoxArt items={["blanket", "water", "rice", "light"]} closed={false} className="absolute bottom-0 left-0 w-[36%]" />
          <ItemArt id="coat" className="absolute top-0 left-[30%] h-12 w-12 -rotate-12" />
        </div>
        </div>
        <div className="relative lg:self-center">
        <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
        <h1 className="tc-title mt-5 text-center text-4xl lg:mt-0 lg:text-6xl">物資打包</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
        <p className="mt-3 text-center text-base lg:text-lg"><Mark>照著清單</Mark>裝箱，{ROUND_SECONDS} 秒能裝幾箱？</p>
        {best > 0 && <p className="rf-muted mt-1 text-center text-sm">最高分 <span className="tc-num text-base">{best}</span></p>}
        <button onClick={start} className="rf-btn rf-primary rf-sketch mt-6 w-full py-4 text-xl">
          開始打包
        </button>
        <div className="rf-note rf-sketch-alt relative mt-8 p-4 pt-6 text-sm leading-relaxed lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>看清單，點架子上的東西<Mark>放進箱子</Mark>。</li>
            <li>清單上沒有的、或數量已經夠了，就放不進去。</li>
            <li>清單打勾完，箱子會自己封好送上車。</li>
            <li>
              每放一件 {ITEM_POINTS} 分，裝好一箱再加 {BOX_BONUS} 分。
            </li>
            <li><Mark>每箱有自己的需要</Mark>，像寒流多帶毛毯、大雨多帶雨衣。</li>
            <li>
              偶爾來個急件，在小時鐘走完前裝好，多加 {URGENT_BONUS} 分。
            </li>
            <li>物資到貨時，架子上的東西會換位置。</li>
            <li>越後面的清單越長。</li>
          </ul>
          <p className="mt-2 text-(--tc-coral)">{goalLine}</p>
          <ul className="rf-muted mt-3 hidden space-y-1.5 pt-1 lg:block">
            <KeyRow keys={["1 – 0"]}>拿架子上的東西</KeyRow>
          </ul>
        </div>
        <button
          onClick={() => setShowColorMode(true)}
          className="group mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full transition active:scale-95"
        >
          <span className="tc-ico h-9 w-9 group-hover:brightness-110"><EyeIcon className="h-5 w-5" /></span>
          <span className="text-sm">色弱色盲模式</span>
        </button>
        </div>
        </div>
        {gained.quit && <PointsToast key={gained.id} n={gained.n} />}
      </>
    );
  }

  if (screen === "over") {
    return shell(
      <div className="rf-lg-card my-auto text-center">
        <p className="tc-title text-3xl lg:text-4xl">時間到</p>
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
        {newBest ? (
          <p className="mt-3"><span className="tc-pill text-sm">新紀錄！</span></p>
        ) : (
          best > 0 && <p className="rf-muted mt-2 text-sm">最高分 {best}</p>
        )}
        <button onClick={start} className="rf-btn rf-primary rf-sketch mt-6 w-full py-3 text-lg">
          再玩一次
        </button>
        <Link href="/" className="rf-btn rf-secondary rf-sketch-alt mt-3 block w-full py-2.5">
          回慈濟島
        </Link>
      </div>,
      "lg:max-w-lg"
    );
  }

  const seconds = Math.ceil(msLeft / 1000);
  const shipping = phase === "shipping";
  return shell(
    <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
      <aside className="lg:col-start-2 lg:row-start-1">
      <div className="flex items-center justify-between gap-2">
        <button onClick={quit} className="rf-btn rf-plain rf-sketch h-11 px-4 text-sm">
          結束
        </button>
        <p className="text-center leading-tight">
          <span className="tc-num text-2xl">{boxes}</span>
          <span className="text-sm"> 箱</span>
          <span className="rf-muted ml-2 text-sm">{score} 分</span>
        </p>
        {muteButton}
      </div>

      <div className="mt-2 flex items-center gap-2" aria-label={`剩下 ${seconds} 秒`}>
        <div className="rf-timer rf-sketch h-3.5 flex-1 overflow-hidden">
          <div
            className={`rf-timer-fill h-full ${seconds <= 10 ? "rf-low" : ""}`}
            style={{ width: `${(msLeft / (ROUND_SECONDS * 1000)) * 100}%` }}
          />
        </div>
        <span className="tc-num w-12 text-right text-sm">{seconds} 秒</span>
      </div>
      <div className="mt-6 hidden flex-col gap-4 text-sm lg:flex">
        <div className="rf-note rf-sketch-alt p-4">
          <p className="flex items-baseline justify-between">
            <span>{RELIEF_GOAL_BOXES} 箱印章</span>
            <span className="tc-num text-lg">
              {Math.min(boxes, RELIEF_GOAL_BOXES)} / {RELIEF_GOAL_BOXES}
            </span>
          </p>
          <div className="rf-timer rf-sketch mt-2 h-2.5 overflow-hidden" style={{ background: "var(--rf-paper-2)" }}>
            <div className="rf-timer-fill h-full" style={{ width: `${Math.min(1, boxes / RELIEF_GOAL_BOXES) * 100}%` }} />
          </div>
        </div>
        <div className="rf-note rf-sketch-alt relative mt-2 p-4 pt-6 leading-relaxed">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>看清單，點架子上的東西放進箱子。</li>
            <li>清單打勾完，箱子會自己封好送上車。</li>
          </ul>
          <ul className="rf-muted mt-3 space-y-1.5 pt-1">
            <KeyRow keys={["1 – 0"]}>拿架子上的東西</KeyRow>
          </ul>
        </div>
      </div>
      </aside>

      <div className="flex flex-1 flex-col lg:col-start-1 lg:row-start-1">
      {/* Slip, box and truck share the spare height, so tall phones don't get a gap under the shelf. */}
      <div className="rf-stage mt-3 flex flex-1 flex-col justify-center p-2.5 lg:mt-0 lg:p-5">
        <div className="grid grid-cols-[1fr_1fr] gap-2 lg:gap-6">
          <section aria-label="清單" className="rf-note rf-sketch-alt p-2.5 lg:p-5">
            <p className="rf-muted text-xs">第 {boxes + 1} 箱清單</p>
            {urgent ? (
              <div className="mt-1 mb-1.5" aria-label={`急件，剩 ${Math.ceil(urgent.ms / 1000)} 秒`}>
                <span className="rf-urgent inline-block px-2 py-0.5 text-xs">急件 +{URGENT_BONUS}</span>
                <div className="rf-urgent-bar mt-1 h-1.5 overflow-hidden">
                  <div className="rf-urgent-fill h-full" style={{ width: `${(urgent.ms / urgent.total) * 100}%` }} />
                </div>
              </div>
            ) : (
              request && (
                <p className="mt-1 mb-1.5 flex flex-wrap items-center gap-1 text-xs leading-tight font-bold">
                  <span className="rf-req px-1.5 py-0.5">{request.tag}</span>
                  <span>{request.text}</span>
                </p>
              )
            )}
            <ul className="space-y-1 [@media(min-height:700px)]:space-y-2">
              {slip.map((l) => {
                const done = l.have >= l.need;
                return (
                  <li key={l.id} className="flex items-center gap-1" aria-label={`${itemName(l.id)} ${l.have}/${l.need}`}>
                    <ItemArt id={l.id} className="h-6 w-6 shrink-0 [@media(min-height:700px)]:h-8 [@media(min-height:700px)]:w-8" />
                    <span className={`min-w-0 flex-1 truncate text-sm ${done ? "rf-slip-line-done" : ""}`}>{itemName(l.id)}</span>
                    <span className="flex gap-0.5" aria-hidden="true">
                      {Array.from({ length: l.need }, (_, i) => (
                        <span key={i} className={`rf-tick flex h-3.5 w-3.5 items-center justify-center ${i < l.have ? "rf-tick-on" : ""}`}>
                          {i < l.have && (
                            <svg viewBox="0 0 12 12" className="h-2.5 w-2.5">
                              <path
                                d="M2 6.5l2.5 2.5L10 3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="relative flex flex-col items-center justify-end">
            <div
              key={boxNo}
              className={`w-full max-w-[10rem] [@media(min-height:700px)]:max-w-[11.5rem] lg:[@media(min-height:700px)]:max-w-[15rem] ${phase === "open" ? "rf-box-in" : phase === "closing" ? "rf-box-close" : "rf-box-ship"}`}
            >
              <BoxArt items={inBox} closed={phase !== "open"} className="w-full" />
            </div>
            <p className="mt-1 h-5 text-center text-sm font-bold" role="status">
              {phase !== "open" ? (
                <span className="rf-note-in inline-block">封箱上車</span>
              ) : restockNote && !note ? (
                <span key={`r${restockNo}`} className="rf-note-in rf-head inline-block">
                  物資到貨，架子換位置了
                </span>
              ) : (
                note && (
                  <span key={note.n} className="rf-note-in rf-muted inline-block">
                    {note.text}
                  </span>
                )
              )}
            </p>
          </div>
        </div>

        <div className="mt-1 flex items-end justify-end">
          <TruckArt boxes={boxes} className={`w-40 [@media(min-height:700px)]:w-52 lg:[@media(min-height:700px)]:w-60 ${boxes > 0 && shipping ? "rf-bump" : ""}`} />
        </div>
      </div>

      <section
        key={restockNo}
        aria-label="物資架"
        className={`rf-shelf rf-sketch mt-2 grid grid-cols-5 gap-x-0.5 px-1.5 pt-1.5 lg:gap-x-2 lg:px-4 lg:pt-3 ${restockNo > 0 ? "rf-restock" : ""}`}
      >
        {shelf.map((id, i) => (
          <button
            key={id}
            onClick={() => tap(id)}
            disabled={phase !== "open"}
            className={`rf-btn relative flex min-h-[72px] [@media(min-height:700px)]:min-h-[96px] min-w-0 flex-col items-center justify-end pb-1.5 ${i < 5 ? "rf-plank" : "rf-plank mb-1.5 lg:mb-3"}`}
          >
            <Kbd className="rf-muted absolute top-1 left-1">{NUMBER_KEYS[i]}</Kbd>
            <span key={shake?.id === id ? shake.n : 0} className={shake?.id === id ? "rf-shake block" : "block"}>
              <ItemArt id={id} className="h-10 w-10 [@media(min-height:700px)]:h-13 [@media(min-height:700px)]:w-13" />
            </span>
            <span className="rf-tag mt-0.5 px-1.5 text-[12px] leading-tight whitespace-nowrap">{itemName(id)}</span>
          </button>
        ))}
      </section>
      </div>
      {stampOpen && <StampPopup id="relief" onContinue={() => setStampOpen(false)} />}
    </div>
  );
}
