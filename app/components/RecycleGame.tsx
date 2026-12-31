"use client";

import Link from "next/link";
import { ShareButton } from "./ShareDialog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import ColorModeModal from "./ColorModeModal";
import { BinArt, ItemArt } from "./recycleIcons";
import type { ColorMode } from "./icons";
import { BackToIsland, BarIcons, BarScore, GameBar, GamePage, PauseButton, PauseSheet, TimeBar } from "./GameChrome";
import { RECYCLE_GOAL_RIGHT, earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import StampEarned from "./StampEarned";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
import { MoveIcon } from "./uiIcons";
import { roundSeconds, useEasy } from "../lib/easy";
import { REVIVE_SECONDS, ReviveBox } from "./Revive";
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
  easyRound,
  nextRound,
  pickPraise,
  rollChallenge,
  rightAnswer,
  rightWords,
  tipOf,
  type BinId,
  type Question,
} from "../lib/recycle";
import { sound } from "../lib/sound";
import { bestKey } from "../lib/board";
import { GameRank, RankButton } from "./GameBoard";

/** What was asked lately, so the next round brings something else. */
const RECENT_KEY = "recyclegame:recent";
function readRecent(): string[] {
  try {
    const v = JSON.parse(readPref(RECENT_KEY) ?? "");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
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
  q: Question;
  picked: string;
  bonus: boolean;
  /** Headline for a right answer, and an extra line for bonuses or a broken 連續題. */
  label: string;
  extra: string | null;
}

const noSubscribe = () => () => {};

export default function RecycleGame() {
  const easy = useEasy();
  const recordKey = bestKey("recycle", easy);
  const seconds = roundSeconds(ROUND_SECONDS, easy);
  const newQuestions = easy ? easyRound : nextRound;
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
  const [newStamp, setNewStamp] = useState(false);
  /** Open the moment the goal is reached; the clock waits while it is up. */
  const [stampPopup, setStampPopup] = useState(false);
  /** 福氣點 from the last round; `id` changes so an early-quit note shows again. */
  const [gained, setGained] = useState({ n: 0, id: 0, quit: false });
  /** Score already paid for in this round, when 復活 carries it on. */
  const paidRef = useRef(0);
  const [queue, setQueue] = useState<Question[]>([]);
  /** Keys of the questions shown, oldest first. */
  const shown = useRef<string[]>([]);
  const [score, setScore] = useState(0);
  const [right, setRight] = useState(0);
  const [asked, setAsked] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msLeft, setMsLeft] = useState(ROUND_SECONDS * 1000);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [mistakes, setMistakes] = useState<Question[]>([]);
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

  const q = queue[0];
  const item = q?.item;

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
    const points = earnRoundPoints("recycle", right, { paid: paidRef.current });
    paidRef.current = right;
    setGained((g) => ({ n: points, id: g.id + 1, quit: false }));
    setScreen("over");
  }, [play, score, right, recordKey]);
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
    if (screen !== "playing" || feedback || away || stampPopup || paused) return;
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
  }, [screen, feedback, away, stampPopup, paused]);

  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    []
  );

  const start = () => {
    paidRef.current = 0;
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    if (!shown.current.length) shown.current = readRecent();
    setQueue(newQuestions(shown.current));
    setScore(0);
    setRight(0);
    setAsked(0);
    setStreak(0);
    setMistakes([]);
    setFeedback(null);
    setEvent(null);
    lastEventAt.current = 0;
    msLeftRef.current = seconds * 1000;
    setMsLeft(msLeftRef.current);
    setNewBest(false);
    setNewStamp(false);
    setPaused(false);
    play(sound.click);
    setScreen("playing");
  };

  // 復活: the same round goes on with a little more time.
  const revive = () => {
    msLeftRef.current = REVIVE_SECONDS * 1000;
    setMsLeft(msLeftRef.current);
    setFeedback(null);
    setEvent(null);
    setNewBest(false);
    play(sound.click);
    setScreen("playing");
  };

  // Leaving part way keeps a few 福氣點 for the answers so far.
  const quit = () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setFeedback(null);
    setEvent(null);
    setPaused(false);
    const points = earnRoundPoints("recycle", right, { quit: true, paid: paidRef.current });
    setGained((g) => ({ n: points, id: g.id + 1, quit: true }));
    setScreen("start");
  };

  const advance = () => {
    setFeedback(null);
    setQueue((list) => (list.length > 1 ? list.slice(1) : newQuestions(shown.current)));
  };

  const answer = (picked: string) => {
    if (!q || feedback || screen !== "playing") return;
    const ok = rightAnswer(q) === picked;
    shown.current = [...shown.current, q.key].slice(-40);
    writePref(RECENT_KEY, JSON.stringify(shown.current));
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
      setMistakes((list) => (list.some((m) => m.key === q.key) ? list : [...list, q]));
      play(sound.error);
    }
    // Maybe start a short challenge for the next few items.
    const challenge =
      !easy && !eventRef.current && count >= EVENT_FROM && count - lastEventAt.current >= EVENT_GAP ? rollChallenge(EVENT_CHANCE) : null;
    if (challenge) {
      lastEventAt.current = count;
      setEvent(challenge === "chain" ? { kind: "chain", done: 0 } : { kind: "speed", ms: SPEED_MS });
    }
    const label = pickPraise();
    const extra = extras.length ? extras.join("・") : null;
    const big = bonus || extraPoints >= CHAIN_BONUS;
    setFeedback({ right: ok, q, picked, bonus, label, extra });
    feedbackTimer.current = setTimeout(advance, ok ? (big ? 900 : extra ? 600 : RIGHT_PAUSE_MS) : easy ? WRONG_PAUSE_MS * 1.6 : WRONG_PAUSE_MS);
  };

  /** What can be picked for this question, in order. */
  const choices = !q ? [] : q.kind === "bin" ? (q.bins ?? BINS.map((b) => b.id)).map((id) => id as string) : q.kind === "find" ? q.options.map((o) => o.id as string) : q.kind === "yesno" ? ["對", "不對"] : q.options;

  // Number keys pick the choices in order, on a computer keyboard.
  const answerRef = useRef((i: number) => void i);
  useEffect(() => {
    answerRef.current = (i) => {
      if (i < choices.length) answer(choices[i]);
    };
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
      if (i < 0 || i >= BINS.length) return;
      e.preventDefault();
      answerRef.current(i);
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
        <span className="flex gap-2">
          {BINS.map((b) => (
            <BinArt key={b.id} id={b.id} className="h-11 w-11" />
          ))}
        </span>
      )}
    />
  );

  // Phones get one narrow card; on a computer (lg) the card widens per screen.
  const shell = (children: ReactNode, wide: string, bar: ReactNode, sub?: ReactNode) => (
    <div
      data-color-mode={colorMode}
      className="tc-game min-h-dvh w-full touch-manipulation select-none bg-(--g-page) [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
    >
      <GamePage width={wide} bar={bar} sub={sub}>
        <div className="w-full rounded-[28px] bg-(--g-card) p-4 sm:p-5 lg:p-8">{children}</div>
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
      {stampPopup && <StampPopup id="recycle" onContinue={() => setStampPopup(false)} />}
      {gained.quit && screen === "start" && <PointsToast key={gained.id} n={gained.n} />}
    </div>
  );

  if (screen === "start") {
    return shell(
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10">
        <div className="start-panel relative flex h-56 items-center justify-center overflow-hidden rounded-2xl lg:h-full lg:min-h-[30rem]">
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
        <p className="mt-3 text-center text-base text-(--g-text) lg:text-lg">東西要丟<Mark>哪一桶</Mark>？{seconds} 秒內分越多越好</p>
        {best > 0 && <p className="mt-2 text-center text-sm text-(--g-muted)">最高分 <span className="tc-num text-base">{best}</span></p>}
        <button data-enter onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
          開始遊戲
        </button>
        <RankButton game="recycle" />
        <div className="relative mt-8 rounded-3xl bg-(--g-tint) p-4 pt-6 text-sm leading-relaxed text-(--g-text) lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            {easy ? (
              <>
                <li>看畫面上是什麼東西。</li>
                <li>下面有兩個桶子，點<Mark>對的那一個</Mark>。</li>
                <li>答錯沒關係，會告訴你正確答案。</li>
              </>
            ) : (
              <>
                <li>題目有四種：丟哪一桶、找出來、對不對、先做什麼。</li>
                <li>看清楚題目，點下面<Mark>正確的答案</Mark>，答對一題 {POINTS} 分。</li>
                <li>連續答對 {STREAK} 題，再加 {STREAK_BONUS} 分。</li>
                <li>
                  偶爾會有「連續題」：接下來 {CHAIN_LEN} 題全對，加 {CHAIN_BONUS} 分。
                </li>
                <li>還有「快問快答」：{SPEED_MS / 1000} 秒內答對的題目<Mark>分數加倍</Mark>。</li>
                <li>答錯會告訴你正確答案，看說明的時候不扣時間。</li>
              </>
            )}
          </ul>
          <p className="mt-2 hidden items-center gap-1.5 text-(--g-muted) lg:flex">
            電腦可以按 <Kbd>1</Kbd>–<Kbd>5</Kbd> 選答案，<Kbd>Esc</Kbd> 暫停
          </p>
        </div>
        </div>
      </div>,
      "lg:max-w-5xl",
      <GameBar left={<BackToIsland />} right={barIcons} />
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
        <GameRank game="recycle" score={score} easy={easy} />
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
                <li key={m.key} className="flex items-center gap-3">
                  <ItemArt id={m.item.id} className="h-10 w-10 shrink-0" />
                  <span className="text-sm leading-snug text-(--g-text)">
                    {m.kind === "yesno" || m.kind === "first" ? (
                      <b>
                        {m.text}
                        {m.kind === "yesno" ? "：" : ""}
                        {rightAnswer(m)}
                      </b>
                    ) : (
                      <>
                        <b>{m.item.name}</b>要放{binName(m.item.bin)}
                      </>
                    )}
                    <br />
                    <span className="text-(--g-muted)">{tipOf(m)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
        <ReviveBox what={`再玩 ${REVIVE_SECONDS} 秒`} onRevive={revive} />
        <button data-enter onClick={start} className="tc-btn mt-4 min-h-12 w-full py-3 text-lg">
          再玩一次
        </button>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <ShareButton path="/recycle" className="tc-btn-2 min-h-11 py-2.5" text={right > 0 ? `我在慈濟島玩「環保小達人」，答對 ${right} 題！換你來分類看看～` : "我在慈濟島玩「環保小達人」，一起來分類回收吧～"} />
          <Link href="/" className="tc-btn-2 min-h-11 py-2.5">
            回慈濟島
          </Link>
        </div>
        </div>
      </div>,
      twoCols ? "lg:max-w-4xl" : "lg:max-w-md",
      <GameBar left={<BackToIsland />} center={<h1 className="tc-title text-xl">環保小達人</h1>} right={barIcons} />
    );
  }

  return shell(
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
      <aside className="hidden lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col">
      <div className="hidden flex-1 flex-col gap-4 text-sm text-(--g-text) lg:flex">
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
            <li>點下面正確的答案，答對一題 {POINTS} 分。</li>
            <li>連續答對 {STREAK} 題，再加 {STREAK_BONUS} 分。</li>
          </ul>
        </div>
        <ul className="space-y-1.5 rounded-3xl bg-white p-4">
          {choices.map((c, i) => (
            <KeyRow key={c} keys={[NUMBER_KEYS[i]]}>
              {q.kind === "bin" ? binName(c as BinId) : q.kind === "find" ? q.options[i].name : c}
            </KeyRow>
          ))}
        </ul>
      </div>
      </aside>

      <div className="lg:col-start-1 lg:row-start-1">
      <div className="relative flex h-[min(16rem,40dvh)] flex-col lg:mt-0 lg:h-[min(26rem,52dvh)] items-center justify-center rounded-3xl bg-(--g-tint)">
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
        {q && item && (
          <>
            {q.kind !== "bin" && (
              <p className={`px-5 text-center text-lg leading-snug text-(--g-text) lg:text-2xl ${feedback ? "invisible" : ""}`}>
                {q.kind === "find" ? (
                  <>
                    哪一樣要放「<mark className="tc-mark">{binName(q.bin)}</mark>」？
                  </>
                ) : (
                  q.text
                )}
              </p>
            )}
            {q.kind === "find" ? (
              <BinArt id={q.bin} className={`mt-2 h-24 w-24 transition lg:h-40 lg:w-40 ${feedback && !feedback.right ? "recycle-shake" : ""}`} />
            ) : (
              <ItemArt
                id={item.id}
                className={`${q.kind !== "bin" ? "mt-2 h-24 w-24 lg:h-40 lg:w-40" : event && !feedback ? "h-28 w-28 lg:h-40 lg:w-40" : "h-32 w-32 lg:h-48 lg:w-48"} transition ${feedback?.right ? "scale-75 opacity-40" : ""} ${feedback && !feedback.right ? "recycle-shake" : ""}`}
              />
            )}
            {q.kind === "bin" && <p className="tc-head mt-3 text-2xl lg:text-4xl">{item.name}</p>}
            {q.kind === "bin" && streak >= 2 && !feedback && <p className="mt-1 text-sm font-bold text-(--g-coral-dark)">連續答對 {streak} 題</p>}
          </>
        )}
        {feedback?.right && (
          <div className="absolute top-3 flex flex-col items-center gap-1" role="status">
            <p className="rounded-full bg-(--g-navy) px-4 py-1.5 text-lg text-(--g-on-navy) flex items-center gap-1.5"><MoveIcon id="tick" className="h-5 w-5" />{feedback.label}</p>
            {feedback.extra && (
              <p className="rounded-full bg-white px-3 py-0.5 text-sm text-(--g-coral)">{feedback.extra}</p>
            )}
          </div>
        )}
        {feedback && !feedback.right && (
          <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-white p-3 text-center" role="status">
            <p className="text-lg text-(--g-text)">
              {feedback.q.kind === "bin" ? "要放" : "答案是"}「<mark className="tc-mark">{rightWords(feedback.q)}</mark>」{feedback.q.kind === "bin" ? "喔" : ""}
            </p>
            <p className="mt-1 text-sm text-(--g-text)">{tipOf(feedback.q)}</p>
            {feedback.extra && <p className="mt-1 text-xs font-bold text-(--g-muted)">{feedback.extra}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2 lg:mt-5 lg:flex-nowrap lg:gap-3">
        {choices.map((c, i) => {
          const isAnswer = feedback && !feedback.right && rightAnswer(feedback.q) === c;
          const isWrongPick = feedback && !feedback.right && feedback.picked === c;
          const words = q.kind === "yesno" || q.kind === "first";
          const bin = q.kind === "bin" ? BINS.find((b) => b.id === c)! : null;
          const thing = q.kind === "find" ? q.options[i] : null;
          return (
            <button
              key={c}
              onClick={() => answer(c)}
              disabled={!!feedback}
              className={`relative flex flex-col items-center justify-center rounded-3xl transition active:scale-95 lg:flex-1 lg:py-4 ${
                easy ? "w-[47%] py-5" : q.kind === "first" ? "min-h-13 w-full px-9 py-3 lg:min-h-28" : words ? "min-h-20 w-[47%] py-3 lg:min-h-28" : "w-[31%] py-2 lg:w-auto"
              } ${
                isAnswer
                  ? "bg-white ring-4 ring-(--g-navy)"
                  : isWrongPick
                    ? "bg-(--g-tint) opacity-60"
                    : "bg-white enabled:hover:-translate-y-0.5 enabled:hover:bg-(--g-tint)"
              }`}
            >
              <Kbd className="absolute top-1.5 left-1.5 text-(--g-muted)">{NUMBER_KEYS[i]}</Kbd>
              {bin && <BinArt id={bin.id} className={easy ? "h-24 w-24" : "h-12 w-12 [@media(min-height:700px)]:h-16 [@media(min-height:700px)]:w-16 lg:h-20 lg:w-20"} />}
              {thing && <ItemArt id={thing.id} className="h-16 w-16 lg:h-24 lg:w-24" />}
              <span className={words ? `text-lg text-(--g-text) ${q.kind === "yesno" ? "text-2xl" : ""}` : easy ? "mt-2 text-xl text-(--g-text)" : "mt-1 text-sm text-(--g-text) lg:text-base"}>
                {bin?.name ?? thing?.name ?? c}
              </span>
            </button>
          );
        })}
      </div>
      </div>
    </div>,
    "lg:max-w-6xl",
    <GameBar
      left={<PauseButton onClick={() => setPaused(true)} disabled={paused || !!stampPopup} />}
      center={<BarScore value={score} unit="分" label={`得分 ${score}`} />}
      right={barIcons}
    />,
    <TimeBar msLeft={msLeft} total={seconds * 1000} />
  );
}
