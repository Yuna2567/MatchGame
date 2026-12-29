"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { BinArt, ItemArt } from "./recycleIcons";
import type { ColorMode } from "./icons";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";
import { RECYCLE_GOAL_RIGHT, earnStamp } from "../lib/island";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
import {
  BINS,
  POINTS,
  ROUND_SECONDS,
  STREAK,
  STREAK_BONUS,
  binName,
  nextRound,
  type BinId,
  type Item,
} from "../lib/recycle";
import { sound } from "../lib/sound";

const BEST_KEY = "recyclegame:best";
/** How long the answer stays up; the clock stops meanwhile so reading is free. */
const RIGHT_PAUSE_MS = 350;
const WRONG_PAUSE_MS = 2200;

type Screen = "start" | "playing" | "over";

interface Feedback {
  right: boolean;
  item: Item;
  picked: BinId;
  bonus: boolean;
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

  const play = useCallback((fn: () => void) => {
    if (!muted) fn();
  }, [muted]);

  const item = queue[0];

  const finish = useCallback(() => {
    play(sound.win);
    setNewStamp(right >= RECYCLE_GOAL_RIGHT && earnStamp("recycle"));
    const previous = Number(readPref(BEST_KEY)) || 0;
    if (score > previous) {
      writePref(BEST_KEY, String(score));
      setNewRecord(score);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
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
    if (screen !== "playing" || feedback || away) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      msLeftRef.current = Math.max(0, msLeftRef.current - dt);
      setMsLeft(msLeftRef.current);
      if (msLeftRef.current <= 0) {
        clearInterval(id);
        finishRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [screen, feedback, away]);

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
    msLeftRef.current = ROUND_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    setNewBest(false);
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
    setAsked((n) => n + 1);
    let bonus = false;
    if (ok) {
      const nextStreak = streak + 1;
      bonus = nextStreak % STREAK === 0;
      setStreak(nextStreak);
      setRight((n) => n + 1);
      setScore((s) => s + POINTS + (bonus ? STREAK_BONUS : 0));
      play(bonus ? sound.win : sound.match);
    } else {
      setStreak(0);
      setMistakes((list) => (list.some((m) => m.id === item.id) ? list : [...list, item]));
      play(sound.error);
    }
    setFeedback({ right: ok, item, picked: bin, bonus });
    feedbackTimer.current = setTimeout(advance, ok ? (bonus ? 900 : RIGHT_PAUSE_MS) : WRONG_PAUSE_MS);
  };

  const changeColorMode = (mode: ColorMode) => {
    setPickedMode(mode);
    writePref(COLOR_MODE_KEY, mode);
  };

  const muteButton = (
    <button
      onClick={() => setMuted((m) => !m)}
      aria-label={muted ? "開啟音效" : "關閉音效"}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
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

  const shell = (children: ReactNode) => (
    <div data-color-mode={colorMode} className="min-h-dvh w-full touch-manipulation select-none bg-slate-100">
      <main className="flex min-h-dvh w-full items-center justify-center p-2 sm:p-6">
        <div className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:p-5">{children}</div>
      </main>
      {colorModeModal}
    </div>
  );

  if (screen === "start") {
    return shell(
      <>
        <div className="start-panel relative flex h-56 items-center justify-center overflow-hidden rounded-2xl">
          <Link
            href="/"
            className="absolute top-3 left-3 z-20 flex h-9 items-center rounded-full bg-white px-3 text-sm font-bold text-slate-600 shadow-md transition hover:bg-slate-100 active:scale-95"
          >
            ← 回慈濟島
          </Link>
          <div className="absolute top-3 right-3 z-20">{muteButton}</div>
          <div aria-hidden="true" className="mt-8 flex items-end gap-1">
            {BINS.map((b) => (
              <BinArt key={b.id} id={b.id} className="h-14 w-14" />
            ))}
          </div>
          <ItemArt id="pet_bottle" className="absolute top-14 left-[42%] h-12 w-12 -rotate-12" />
        </div>
        <h1 className="mt-6 text-center text-4xl font-extrabold tracking-wide text-slate-800">環保小達人</h1>
        <p className="mt-2 text-center text-base text-slate-600">東西要丟哪一桶？{ROUND_SECONDS} 秒內分越多越好</p>
        {best > 0 && <p className="mt-2 text-center text-sm font-bold text-slate-500">最高分 {best}</p>}
        <button
          onClick={start}
          className="mt-6 w-full rounded-full bg-amber-500 py-4 text-xl font-extrabold text-slate-900 transition hover:bg-amber-400 active:scale-[0.98]"
        >
          開始遊戲
        </button>
        <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p className="mb-1 font-bold text-slate-800">怎麼玩</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>畫面中間會出現一樣東西。</li>
            <li>點下面正確的回收桶，答對一題 {POINTS} 分。</li>
            <li>連續答對 {STREAK} 題，再加 {STREAK_BONUS} 分。</li>
            <li>答錯會告訴你正確答案，看說明的時候不扣時間。</li>
          </ul>
        </div>
        <nav aria-label="其他功能" className="mt-4 border-t border-slate-200 pt-3">
          <button
            onClick={() => setShowColorMode(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-slate-600 transition hover:bg-slate-100 active:scale-95"
          >
            <EyeIcon className="h-6 w-6" />
            <span className="text-sm font-bold">色弱色盲模式</span>
          </button>
        </nav>
      </>
    );
  }

  if (screen === "over") {
    return shell(
      <div className="text-center">
        <p className="text-2xl font-extrabold text-slate-800">時間到！</p>
        <p className="mt-3 text-slate-600">
          得分 <b className="text-4xl text-slate-800">{score}</b>
        </p>
        <p className="mt-1 text-sm text-slate-600">
          答對 {right} 題・共 {asked} 題
        </p>
        {newStamp && <StampEarned place="環保站" />}
        {newBest ? (
          <p className="mx-auto mt-2 w-fit rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-600">新紀錄！</p>
        ) : (
          best > 0 && <p className="mt-2 text-sm text-slate-500">最高分 {best}</p>
        )}
        {mistakes.length > 0 && (
          <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-left">
            <p className="mb-2 text-sm font-bold text-slate-800">這些下次記得</p>
            <ul className="space-y-2">
              {mistakes.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <ItemArt id={m.id} className="h-10 w-10 shrink-0" />
                  <span className="text-sm leading-snug text-slate-700">
                    <b>{m.name}</b> → {binName(m.bin)}
                    <br />
                    <span className="text-slate-500">{m.tip}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          onClick={start}
          className="mt-5 w-full rounded-full bg-amber-500 py-3 text-lg font-extrabold text-slate-900 active:scale-95"
        >
          再玩一次
        </button>
        <Link
          href="/"
          className="mt-3 block w-full rounded-full bg-slate-100 py-2.5 font-bold text-slate-700 active:scale-95"
        >
          回慈濟島
        </Link>
      </div>
    );
  }

  const seconds = Math.ceil(msLeft / 1000);
  return shell(
    <>
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => {
            if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
            setFeedback(null);
            setScreen("start");
          }}
          className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95"
        >
          ✕ 結束
        </button>
        <p className="text-lg font-extrabold text-slate-800">
          {score} <span className="text-sm font-bold text-slate-500">分</span>
        </p>
        {muteButton}
      </div>
      <div className="mt-3 flex items-center gap-2" aria-label={`剩下 ${seconds} 秒`}>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full ${seconds <= 10 ? "bg-rose-500" : "bg-sky-600"}`}
            style={{ width: `${(msLeft / (ROUND_SECONDS * 1000)) * 100}%` }}
          />
        </div>
        <span className="w-12 text-right text-sm font-bold text-slate-700 tabular-nums">{seconds} 秒</span>
      </div>

      <div className="relative mt-4 flex h-[min(16rem,40dvh)] flex-col items-center justify-center rounded-2xl bg-slate-50">
        {item && (
          <>
            <ItemArt
              id={item.id}
              className={`h-32 w-32 transition ${feedback?.right ? "scale-75 opacity-40" : ""} ${feedback && !feedback.right ? "recycle-shake" : ""}`}
            />
            <p className="mt-3 text-2xl font-extrabold text-slate-800">{item.name}</p>
            {streak >= 2 && !feedback && <p className="mt-1 text-sm font-bold text-amber-600">連續答對 {streak} 題</p>}
          </>
        )}
        {feedback?.right && (
          <p className="absolute top-4 rounded-full bg-emerald-600 px-4 py-1.5 text-lg font-extrabold text-white" role="status">
            ✓ 答對了{feedback.bonus ? `！連續 ${STREAK} 題 +${STREAK_BONUS}` : ""}
          </p>
        )}
        {feedback && !feedback.right && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-white p-3 text-center shadow-lg ring-1 ring-slate-200" role="status">
            <p className="font-extrabold text-slate-800">
              要放「<span className="text-sky-700">{binName(feedback.item.bin)}</span>」喔
            </p>
            <p className="mt-1 text-sm text-slate-600">{feedback.item.tip}</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {BINS.map((b) => {
          const isAnswer = feedback && !feedback.right && feedback.item.bin === b.id;
          const isWrongPick = feedback && !feedback.right && feedback.picked === b.id;
          return (
            <button
              key={b.id}
              onClick={() => answer(b.id)}
              disabled={!!feedback}
              className={`flex w-[31%] flex-col items-center rounded-2xl border-2 py-2 transition active:scale-95 ${
                isAnswer ? "border-sky-700 bg-sky-50" : isWrongPick ? "border-slate-300 bg-slate-100 opacity-60" : "border-slate-200 bg-white"
              }`}
            >
              <BinArt id={b.id} className="h-12 w-12" />
              <span className="mt-1 text-sm font-extrabold text-slate-800">{b.name}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
