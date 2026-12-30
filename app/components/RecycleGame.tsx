"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { BinArt, ItemArt } from "./recycleIcons";
import type { ColorMode } from "./icons";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import { RECYCLE_GOAL_RIGHT, earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { Kbd, KeyRow, NUMBER_KEYS, ignoreGameKey } from "./KeyHint";
import {
  BINS,
  CHAIN_BONUS,
  CHAIN_LEN,
  POINTS,
  SPEED_MS,
  ROUND_SECONDS,
  STREAK,
  STREAK_BONUS,
  binName,
  nextRound,
  pickPraise,
  rollChallenge,
  type BinId,
  type Item,
} from "../lib/recycle";
import { sound } from "../lib/sound";

const BEST_KEY = "recyclegame:best";
/** How long the answer stays up; the clock stops meanwhile so reading is free. */
const RIGHT_PAUSE_MS = 350;
const WRONG_PAUSE_MS = 2200;
/** Now and then a short challenge turns up: not before this many answers, and with a gap between. */
const EVENT_FROM = 4;
const EVENT_GAP = 6;
const EVENT_CHANCE = 0.3;

type RoundEvent = { kind: "chain"; done: number } | { kind: "speed"; ms: number };

type Screen = "start" | "playing" | "over";

interface Feedback {
  right: boolean;
  item: Item;
  picked: BinId;
  bonus: boolean;
  /** Headline for a right answer, and an extra line for bonuses or a broken 連續題. */
  label: string;
  extra: string | null;
}

const noSubscribe = () => () => {};

export default function RecycleGame() {
  const [screen, setScreen] = useState<Screen>("start");
  // Saved settings live in this browser only, so the server renders defaults.
  const savedMode = useSyncExternalStore<ColorMode>(noSubscribe, () => readColorMode() ?? "normal", () => "normal");
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;
  const [showColorMode, setShowColorMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const savedBest = useSyncExternalStore(noSubscribe, () => Number(readPref(BEST_KEY)) || 0, () => 0);
  const [newRecord, setNewRecord] = useState<number | null>(null);
  const best = Math.max(savedBest, newRecord ?? 0);
  const [newBest, setNewBest] = useState(false);
  const [newStamp, setNewStamp] = useState(false);
  /** Open the moment the goal is reached; the clock waits while it is up. */
  const [stampPopup, setStampPopup] = useState(false);
  /** 福氣點 from the last round; `id` changes so an early-quit note shows again. */
  const [gained, setGained] = useState({ n: 0, id: 0, quit: false });
  const [queue, setQueue] = useState<Item[]>([]);
  const [score, setScore] = useState(0);
  const [right, setRight] = useState(0);
  const [asked, setAsked] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msLeft, setMsLeft] = useState(ROUND_SECONDS * 1000);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [mistakes, setMistakes] = useState<Item[]>([]);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msLeftRef = useRef(ROUND_SECONDS * 1000);
  const [event, setEventState] = useState<RoundEvent | null>(null);
  const eventRef = useRef<RoundEvent | null>(null);
  const lastEventAt = useRef(0);
  const setEvent = (next: RoundEvent | null) => {
    eventRef.current = next;
    setEventState(next);
  };

  const play = useCallback((fn: () => void) => {
    if (!muted) fn();
  }, [muted]);

  const item = queue[0];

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
    setGained((g) => ({ n: earnRoundPoints("recycle", right), id: g.id + 1, quit: false }));
    setScreen("over");
  }, [play, score, right]);
  // The clock calls the latest finish(), which knows the final score.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // The clock runs only while an item is waiting for an answer and the page
  // is in view, so switching apps doesn't eat the player's time.
  const [away, setAway] = useState(false);
  useEffect(() => {
    const onHide = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    if (screen !== "playing" || feedback || away || stampPopup) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      msLeftRef.current = Math.max(0, msLeftRef.current - dt);
      setMsLeft(msLeftRef.current);
      const ev = eventRef.current;
      if (ev?.kind === "speed") {
        eventRef.current = ev.ms - dt > 0 ? { kind: "speed", ms: ev.ms - dt } : null;
        setEventState(eventRef.current);
      }
      if (msLeftRef.current <= 0) {
        clearInterval(id);
        finishRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [screen, feedback, away, stampPopup]);

  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    []
  );

  const start = () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setQueue(nextRound(null));
    setScore(0);
    setRight(0);
    setAsked(0);
    setStreak(0);
    setMistakes([]);
    setFeedback(null);
    setEvent(null);
    lastEventAt.current = 0;
    msLeftRef.current = ROUND_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    setNewBest(false);
    setNewStamp(false);
    play(sound.click);
    setScreen("playing");
  };

  const advance = () => {
    setFeedback(null);
    setQueue((q) => (q.length > 1 ? q.slice(1) : nextRound(q[0].id)));
  };

  const answer = (bin: BinId) => {
    if (!item || feedback || screen !== "playing") return;
    const ok = item.bin === bin;
    const count = asked + 1;
    setAsked(count);
    let bonus = false;
    const ev = eventRef.current;
    let extraPoints = 0;
    const extras: string[] = [];
    if (ev?.kind === "speed" && ok) {
      extraPoints += POINTS;
      extras.push(`快問快答 +${POINTS * 2}`);
    }
    if (ev?.kind === "chain") {
      if (!ok) {
        setEvent(null);
        extras.push("連續題斷了，下次再來");
      } else if (ev.done + 1 >= CHAIN_LEN) {
        setEvent(null);
        extraPoints += CHAIN_BONUS;
        extras.push(`連續題全對 +${CHAIN_BONUS}`);
      } else {
        setEvent({ kind: "chain", done: ev.done + 1 });
      }
    }
    if (ok) {
      const nextStreak = streak + 1;
      bonus = nextStreak % STREAK === 0;
      setStreak(nextStreak);
      setRight((n) => n + 1);
      if (right + 1 >= RECYCLE_GOAL_RIGHT && earnStamp("recycle")) {
        setNewStamp(true);
        setStampPopup(true);
      }
      if (bonus) extras.unshift(`連續 ${STREAK} 題 +${STREAK_BONUS}`);
      setScore((s) => s + POINTS + (bonus ? STREAK_BONUS : 0) + extraPoints);
      play(bonus || extraPoints >= CHAIN_BONUS ? sound.win : sound.match);
    } else {
      setStreak(0);
      setMistakes((list) => (list.some((m) => m.id === item.id) ? list : [...list, item]));
      play(sound.error);
    }
    // Maybe start a short challenge for the next few items.
    const challenge =
      !eventRef.current && count >= EVENT_FROM && count - lastEventAt.current >= EVENT_GAP ? rollChallenge(EVENT_CHANCE) : null;
    if (challenge) {
      lastEventAt.current = count;
      setEvent(challenge === "chain" ? { kind: "chain", done: 0 } : { kind: "speed", ms: SPEED_MS });
    }
    const label = pickPraise();
    const extra = extras.length ? extras.join("・") : null;
    const big = bonus || extraPoints >= CHAIN_BONUS;
    setFeedback({ right: ok, item, picked: bin, bonus, label, extra });
    feedbackTimer.current = setTimeout(advance, ok ? (big ? 900 : extra ? 600 : RIGHT_PAUSE_MS) : WRONG_PAUSE_MS);
  };

  // Number keys 1–5 pick the bins in order, on a computer keyboard.
  const answerRef = useRef(answer);
  useEffect(() => {
    answerRef.current = answer;
  });
  useEffect(() => {
    if (screen !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || ignoreGameKey(e)) return;
      const i = NUMBER_KEYS.indexOf(e.key);
      if (i < 0 || i >= BINS.length) return;
      e.preventDefault();
      answerRef.current(BINS[i].id);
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
      className="tc-ico h-9 w-9 cursor-pointer"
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
        <span className="flex gap-2">
          {BINS.map((b) => (
            <BinArt key={b.id} id={b.id} className="h-11 w-11" />
          ))}
        </span>
      )}
    />
  );

  // Phones get one narrow card; on a computer (lg) the card widens per screen.
  const shell = (children: ReactNode, wide = "") => (
    <div
      data-color-mode={colorMode}
      className="tc-game min-h-dvh w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <main className="flex min-h-dvh w-full items-center justify-center p-2 sm:p-6 lg:p-10">
        <div className={`w-full max-w-sm rounded-[28px] bg-(--g-card) p-4 sm:p-5 lg:p-8 ${wide}`}>{children}</div>
      </main>
      {colorModeModal}
      {stampPopup && <StampPopup id="recycle" onContinue={() => setStampPopup(false)} />}
      {gained.quit && screen === "start" && <PointsToast key={gained.id} n={gained.n} />}
    </div>
  );

  if (screen === "start") {
    return shell(
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10">
        <div className="start-panel relative flex h-56 items-center justify-center overflow-hidden rounded-2xl lg:h-full lg:min-h-[30rem]">
          <Link
            href="/"
            className="tc-btn-3 absolute top-3 left-3 z-20 h-9 px-3.5 text-sm"
          >
            ← 回慈濟島
          </Link>
          <div className="absolute top-3 right-3 z-20">{muteButton}</div>
          <div aria-hidden="true" className="mt-8 flex items-end gap-1 lg:mt-24 lg:gap-2">
            {BINS.map((b) => (
              <BinArt key={b.id} id={b.id} className="h-14 w-14 lg:h-20 lg:w-20" />
            ))}
          </div>
          <ItemArt id="pet_bottle" className="absolute top-14 left-[42%] h-12 w-12 -rotate-12 lg:top-[28%] lg:h-20 lg:w-20" />
        </div>
        <div className="relative">
        <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
        <h1 className="tc-title mt-6 text-center text-4xl lg:mt-0 lg:text-6xl">環保小達人</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
        <p className="mt-3 text-center text-base text-(--g-text) lg:text-lg">東西要丟<Mark>哪一桶</Mark>？{ROUND_SECONDS} 秒內分越多越好</p>
        {best > 0 && <p className="mt-2 text-center text-sm text-(--g-muted)">最高分 <span className="tc-num text-base">{best}</span></p>}
        <button onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
          開始遊戲
        </button>
        <div className="relative mt-8 rounded-3xl bg-(--g-tint) p-4 pt-6 text-sm leading-relaxed text-(--g-text) lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>畫面中間會出現一樣東西。</li>
            <li>點下面<Mark>正確的回收桶</Mark>，答對一題 {POINTS} 分。</li>
            <li>連續答對 {STREAK} 題，再加 {STREAK_BONUS} 分。</li>
            <li>
              偶爾會有「連續題」：接下來 {CHAIN_LEN} 題全對，加 {CHAIN_BONUS} 分。
            </li>
            <li>還有「快問快答」：{SPEED_MS / 1000} 秒內答對的題目<Mark>分數加倍</Mark>。</li>
            <li>答錯會告訴你正確答案，看說明的時候不扣時間。</li>
          </ul>
          <p className="mt-2 hidden items-center gap-1.5 text-(--g-muted) lg:flex">
            電腦可以按 <Kbd>1</Kbd>–<Kbd>5</Kbd> 選回收桶
          </p>
        </div>
        <nav aria-label="其他功能" className="mt-4">
          <button
            onClick={() => setShowColorMode(true)}
            className="group flex w-full items-center justify-center gap-2 rounded-full py-1.5 text-(--g-text) transition active:scale-95"
          >
            <span className="tc-ico h-9 w-9 group-hover:brightness-110"><EyeIcon className="h-5 w-5" /></span>
            <span className="text-sm">色弱色盲模式</span>
          </button>
        </nav>
        </div>
      </div>,
      "lg:max-w-5xl"
    );
  }

  if (screen === "over") {
    const twoCols = mistakes.length > 0;
    return shell(
      <div className={`text-center ${twoCols ? "lg:grid lg:grid-cols-2 lg:gap-x-10" : ""}`}>
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
        <p className="tc-title text-3xl lg:text-4xl">時間到！</p>
        <p className="mt-3 text-(--g-text)">
          得分 <b className="tc-num text-5xl font-normal">{score}</b>
        </p>
        <p className="mt-1 text-sm text-(--g-text)">
          答對 {right} 題・共 {asked} 題
        </p>
        {newStamp && <StampEarned place="環保站" />}
        <PointsGained n={gained.n} />
        {newBest ? (
          <p className="mx-auto mt-3 w-fit"><span className="tc-pill text-sm">新紀錄！</span></p>
        ) : (
          best > 0 && <p className="mt-2 text-sm text-(--g-muted)">最高分 {best}</p>
        )}
        </div>
        {mistakes.length > 0 && (
          <div className="mt-4 rounded-3xl bg-(--g-tint) p-4 text-left lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center lg:max-h-[70dvh] lg:overflow-y-auto lg:p-5">
            <p className="mb-3"><span className="tc-pill text-sm">這些下次記得</span></p>
            <ul className="space-y-2">
              {mistakes.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <ItemArt id={m.id} className="h-10 w-10 shrink-0" />
                  <span className="text-sm leading-snug text-(--g-text)">
                    <b>{m.name}</b> → {binName(m.bin)}
                    <br />
                    <span className="text-(--g-muted)">{m.tip}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
        <button
          onClick={start}
          className="tc-btn mt-5 w-full py-3 text-lg"
        >
          再玩一次
        </button>
        <Link
          href="/"
          className="tc-btn-2 mt-3 flex w-full py-2.5"
        >
          回慈濟島
        </Link>
        </div>
      </div>,
      twoCols ? "lg:max-w-4xl" : "lg:max-w-md"
    );
  }

  const seconds = Math.ceil(msLeft / 1000);
  return shell(
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
      <aside className="lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => {
            if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
            setFeedback(null);
            setEvent(null);
            setGained((g) => ({ n: earnRoundPoints("recycle", right, { quit: true }), id: g.id + 1, quit: true }));
            setScreen("start");
          }}
          className="tc-btn-2 h-9 px-3 text-sm"
        >
          ✕ 結束
        </button>
        <p className="tc-num text-2xl lg:text-3xl">
          {score} <span className="text-sm text-(--g-muted)">分</span>
        </p>
        {muteButton}
      </div>
      <div className="mt-3 flex items-center gap-2" aria-label={`剩下 ${seconds} 秒`}>
        <div className="tc-track h-3 flex-1 overflow-hidden">
          <div
            className={`h-full rounded-full ${seconds <= 10 ? "bg-(--g-coral-dark)" : "bg-(--g-blue)"}`}
            style={{ width: `${(msLeft / (ROUND_SECONDS * 1000)) * 100}%` }}
          />
        </div>
        <span className="tc-num w-12 text-right text-sm">{seconds} 秒</span>
      </div>
      <div className="mt-6 hidden flex-1 flex-col gap-4 text-sm text-(--g-text) lg:flex">
        <div className="grid grid-cols-2 gap-2 text-center">
          <p className="rounded-3xl bg-(--g-tint) py-3">
            <span className="block text-xs text-(--g-muted)">答對</span>
            <b className="tc-num text-3xl font-normal">{right}</b>
          </p>
          <p className="rounded-3xl bg-(--g-tint) py-3">
            <span className="block text-xs text-(--g-muted)">連續答對</span>
            <b className="tc-num text-3xl font-normal">{streak}</b>
          </p>
        </div>
        <div className="relative mt-2 rounded-3xl bg-(--g-tint) p-4 pt-6 leading-relaxed">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>點下面正確的回收桶，答對一題 {POINTS} 分。</li>
            <li>連續答對 {STREAK} 題，再加 {STREAK_BONUS} 分。</li>
          </ul>
        </div>
        <ul className="space-y-1.5 rounded-3xl bg-white p-4">
          {BINS.map((b, i) => (
            <KeyRow key={b.id} keys={[NUMBER_KEYS[i]]}>
              {b.name}
            </KeyRow>
          ))}
        </ul>
      </div>
      </aside>

      <div className="lg:col-start-1 lg:row-start-1">
      <div className="relative mt-4 flex h-[min(16rem,40dvh)] flex-col lg:mt-0 lg:h-[min(26rem,52dvh)] items-center justify-center rounded-3xl bg-(--g-tint)">
        {event && !feedback && (
          <div className="mb-2 flex items-center justify-center gap-2" role="status">
            {event.kind === "chain" ? (
              <>
                <span className="tc-pill text-sm">連續題</span>
                <span className="flex gap-1" aria-label={`第 ${event.done + 1} 題，共 ${CHAIN_LEN} 題`}>
                  {Array.from({ length: CHAIN_LEN }, (_, i) => (
                    <span
                      key={i}
                      className={`h-3 w-3 rounded-full border-2 border-(--g-navy) ${i < event.done ? "bg-(--g-navy)" : "bg-white"}`}
                    />
                  ))}
                </span>
                <span className="text-xs font-bold text-(--g-text)">全對 +{CHAIN_BONUS}</span>
              </>
            ) : (
              <>
                <span className="tc-pill text-sm">快問快答</span>
                <span className="text-sm font-extrabold text-(--g-text) tabular-nums">{Math.ceil(event.ms / 1000)} 秒</span>
                <span className="text-xs font-bold text-(--g-text)">分數加倍</span>
              </>
            )}
          </div>
        )}
        {item && (
          <>
            <ItemArt
              id={item.id}
              className={`${event && !feedback ? "h-28 w-28 lg:h-40 lg:w-40" : "h-32 w-32 lg:h-48 lg:w-48"} transition ${feedback?.right ? "scale-75 opacity-40" : ""} ${feedback && !feedback.right ? "recycle-shake" : ""}`}
            />
            <p className="tc-head mt-3 text-2xl lg:text-4xl">{item.name}</p>
            {streak >= 2 && !feedback && <p className="mt-1 text-sm font-bold text-(--g-coral-dark)">連續答對 {streak} 題</p>}
          </>
        )}
        {feedback?.right && (
          <div className="absolute top-3 flex flex-col items-center gap-1" role="status">
            <p className="rounded-full bg-(--g-navy) px-4 py-1.5 text-lg text-(--g-on-navy)">✓ {feedback.label}</p>
            {feedback.extra && (
              <p className="rounded-full bg-white px-3 py-0.5 text-sm text-(--g-coral)">{feedback.extra}</p>
            )}
          </div>
        )}
        {feedback && !feedback.right && (
          <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-white p-3 text-center" role="status">
            <p className="text-lg text-(--g-text)">
              要放「<mark className="tc-mark">{binName(feedback.item.bin)}</mark>」喔
            </p>
            <p className="mt-1 text-sm text-(--g-text)">{feedback.item.tip}</p>
            {feedback.extra && <p className="mt-1 text-xs font-bold text-(--g-muted)">{feedback.extra}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2 lg:mt-5 lg:flex-nowrap lg:gap-3">
        {BINS.map((b, i) => {
          const isAnswer = feedback && !feedback.right && feedback.item.bin === b.id;
          const isWrongPick = feedback && !feedback.right && feedback.picked === b.id;
          return (
            <button
              key={b.id}
              onClick={() => answer(b.id)}
              disabled={!!feedback}
              className={`relative flex w-[31%] flex-col items-center rounded-3xl py-2 transition active:scale-95 lg:w-auto lg:flex-1 lg:py-4 ${
                isAnswer
                  ? "bg-white ring-4 ring-(--g-navy)"
                  : isWrongPick
                    ? "bg-(--g-tint) opacity-60"
                    : "bg-white enabled:hover:-translate-y-0.5 enabled:hover:bg-(--g-tint)"
              }`}
            >
              <Kbd className="absolute top-1.5 left-1.5 text-(--g-muted)">{NUMBER_KEYS[i]}</Kbd>
              <BinArt id={b.id} className="h-12 w-12 lg:h-20 lg:w-20" />
              <span className="mt-1 text-sm text-(--g-text) lg:text-base">{b.name}</span>
            </button>
          );
        })}
      </div>
      </div>
    </div>,
    "lg:max-w-6xl"
  );
}
