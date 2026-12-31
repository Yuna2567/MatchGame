"use client";

import Link from "next/link";
import { ShareButton } from "./ShareDialog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import "../bamboo/bamboo.css";
import ColorModeModal from "./ColorModeModal";
import { PointsGained, PointsToast } from "./PointsGained";
import StampPopup from "./StampPopup";
import { EASY_PACE, useEasy } from "../lib/easy";
import { REVIVE_SECONDS, ReviveBox } from "./Revive";
import { KeyRow, ignoreGameKey } from "./KeyHint";
import { Mark, Sparkle, TitlePill, Wavy } from "./gameDeco";
import { CoinArt, DropArt, GroundArt, LeafArt, PetalArt, RedbagArt, SparkleArt, StalksArt, TubeArt } from "./bambooArt";
import type { ColorMode } from "./icons";
import { BackToIsland, BarIcons, BarScore, GameBar, GamePage, PauseButton, PauseSheet, TimeBar } from "./GameChrome";
import {
  BANNER_SECONDS,
  CATCH_Y,
  COMBO_BONUS,
  COMBO_STEP,
  DROP_SIZE,
  EFFECT_LABEL,
  KEY_SPEED,
  REDBAG_VALUE,
  ROUND_SECONDS,
  TUBE_W,
  clampTube,
  isOver,
  revived,
  newWorld,
  popProgress,
  step,
  tubeWidth,
  type Banner,
  type Drop,
  type Effect,
  type Pop,
  type World,
} from "../lib/bamboo";
import { BAMBOO_GOAL_COINS, earnStamp } from "../lib/island";
import { earnRoundPoints } from "../lib/points";
import { COLOR_MODE_KEY, readColorMode, readPref, writePref } from "../lib/prefs";
import { sound } from "../lib/sound";
import { bestKey } from "../lib/board";
import { GameRank, RankButton } from "./GameBoard";


type Screen = "start" | "playing" | "over";

/** What the play area draws each frame. */
interface View {
  drops: Drop[];
  pops: Pop[];
  tubeX: number;
  saved: number;
  combo: number;
  t: number;
  tubeW: number;
  effects: Effect[];
  banner: Banner | null;
}

interface Result {
  saved: number;
  coins: [number, number, number];
  redbags: number;
  bestCombo: number;
}

/** How the field looks this round: time of day, and maybe a few petals. */
interface Scene {
  sky: "morning" | "noon" | "dusk";
  petals: boolean;
}

const START_VIEW: View = { drops: [], pops: [], tubeX: 0.5, saved: 0, combo: 0, t: 0, tubeW: TUBE_W, effects: [], banner: null };
const SKIES: Scene["sky"][] = ["morning", "noon", "dusk"];
/** Where the petals start (left %, top %), how long they fall (s) and their delay (s). */
const PETALS: [number, number, number, number][] = [
  [22, -4, 9, 0],
  [48, -8, 11, 3],
  [70, -6, 10, 6],
  [35, -10, 12, 8],
  [84, -5, 9.5, 1.5],
];

const noSubscribe = () => () => {};

export default function BambooGame() {
  const easy = useEasy();
  const recordKey = bestKey("bamboo", easy);
  const pace = easy ? EASY_PACE : 1;
  const [screen, setScreen] = useState<Screen>("start");
  // Saved settings live in this browser only, so the server renders defaults.
  const savedMode = useSyncExternalStore<ColorMode>(noSubscribe, () => readColorMode() ?? "normal", () => "normal");
  const [pickedMode, setPickedMode] = useState<ColorMode | null>(null);
  const colorMode = pickedMode ?? savedMode;
  const [showColorMode, setShowColorMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const savedBest = useSyncExternalStore(noSubscribe, () => Number(readPref(recordKey)) || 0, () => 0);
  const [newRecord, setNewRecord] = useState<number | null>(null);
  const best = Math.max(savedBest, newRecord ?? 0);
  const [newBest, setNewBest] = useState(false);
  /** True once this round earned the stamp for the first time. */
  const [newStamp, setNewStamp] = useState(false);
  /** The stamp popup is open; the round is frozen behind it. */
  const [stampOpen, setStampOpen] = useState(false);
  /** Set once this round has crossed the goal, so earnStamp runs only once. */
  const goalCheckedRef = useRef(false);
  const [result, setResult] = useState<Result | null>(null);
  /** 福氣點 from the last round; `id` changes so an early-quit note shows again. */
  const [gained, setGained] = useState({ n: 0, id: 0, quit: false });
  /** Score already paid for in this round, when 復活 carries it on. */
  const paidRef = useRef(0);
  const [view, setView] = useState<View>(START_VIEW);
  const [paused, setPaused] = useState(false);
  const [wobble, setWobble] = useState(0);
  const [scene, setScene] = useState<Scene>({ sky: "noon", petals: false });

  const worldRef = useRef<World>(newWorld());
  const tubeRef = useRef(0.5);
  /** Where the finger (or mouse) wants the bank to be; null once keys take over. */
  const targetRef = useRef<number | null>(null);
  const keysRef = useRef({ left: false, right: false });
  const fieldRef = useRef<HTMLDivElement>(null);

  const play = useCallback((fn: () => void) => {
    if (!mutedRef.current) fn();
  }, []);

  const toggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
  };

  const finish = useCallback(() => {
    const w = worldRef.current;
    const reached = w.saved >= BAMBOO_GOAL_COINS;
    play(reached ? sound.win : sound.match);
    const previous = Number(readPref(recordKey)) || 0;
    if (w.saved > previous) {
      writePref(recordKey, String(w.saved));
      setNewRecord(w.saved);
      setNewBest(previous > 0);
    } else {
      setNewBest(false);
    }
    const points = earnRoundPoints("bamboo", w.saved, { paid: paidRef.current });
    paidRef.current = w.saved;
    setGained((g) => ({ n: points, id: g.id + 1, quit: false }));
    setResult({
      saved: w.saved,
      coins: [w.caught.coin1, w.caught.coin5, w.caught.coin10],
      redbags: w.caught.redbag,
      bestCombo: w.bestCombo,
    });
    setScreen("over");
  }, [play, recordKey]);

  // Leaving the tab pauses the round; the player taps to carry on.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  // Arrow keys (and A / D) slide the bank on a keyboard; P or Esc pauses.
  useEffect(() => {
    if (screen !== "playing") return;
    const set = (e: KeyboardEvent, down: boolean) => {
      const k = e.key;
      if (down && (k === "p" || k === "P" || k === "Escape")) {
        if (e.repeat || ignoreGameKey(e)) return;
        e.preventDefault();
        keysRef.current = { left: false, right: false };
        setPaused(true);
        return;
      }
      if (down && ignoreGameKey(e)) return;
      if (k === "ArrowLeft" || k === "a" || k === "A") keysRef.current.left = down;
      else if (k === "ArrowRight" || k === "d" || k === "D") keysRef.current.right = down;
      else return;
      e.preventDefault();
      targetRef.current = null;
    };
    const onDown = (e: KeyboardEvent) => set(e, true);
    const onUp = (e: KeyboardEvent) => set(e, false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      keysRef.current = { left: false, right: false };
    };
  }, [screen]);

  // The game loop: runs only while playing, not paused and no stamp popup.
  useEffect(() => {
    if (screen !== "playing" || paused || stampOpen) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Cap the step so a slow frame can't teleport coins past the bank.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let x = tubeRef.current;
      const keys = keysRef.current;
      const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dir !== 0) x += dir * KEY_SPEED * dt;
      else if (targetRef.current !== null) x += (targetRef.current - x) * Math.min(1, dt * 22);
      x = clampTube(x, tubeWidth(worldRef.current));
      tubeRef.current = x;

      const { world, events } = step(worldRef.current, dt * pace, x);
      worldRef.current = world;
      for (const ev of events) {
        if (ev.type === "coin") play(ev.bonus ? sound.win : ev.value >= 5 ? sound.match : sound.click);
        else if (ev.type === "leaf") setWobble((n) => n + 1);
        else if (ev.type === "power") play(sound.win);
      }
      setView({
        drops: world.drops,
        pops: world.pops,
        tubeX: x,
        saved: world.saved,
        combo: world.combo,
        t: world.t,
        tubeW: tubeWidth(world),
        effects: world.effects,
        banner: world.banner,
      });

      // The stamp is given the moment the goal is reached, not at round end.
      let freeze = false;
      if (!goalCheckedRef.current && world.saved >= BAMBOO_GOAL_COINS) {
        goalCheckedRef.current = true;
        if (earnStamp("bamboo")) {
          freeze = true;
          keysRef.current = { left: false, right: false };
          targetRef.current = null;
          play(sound.win);
          setNewStamp(true);
          setStampOpen(true);
        }
      }

      if (isOver(world)) finish();
      else if (!freeze) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [screen, paused, stampOpen, pace, play, finish]);

  const start = () => {
    paidRef.current = 0;
    worldRef.current = newWorld(Math.random, easy);
    tubeRef.current = 0.5;
    setScene({ sky: SKIES[Math.floor(Math.random() * SKIES.length)], petals: Math.random() < 0.5 });
    targetRef.current = null;
    setView({ ...START_VIEW, tubeW: tubeWidth(worldRef.current) });
    setResult(null);
    setNewBest(false);
    setNewStamp(false);
    setStampOpen(false);
    goalCheckedRef.current = false;
    setPaused(false);
    setWobble(0);
    play(sound.click);
    setScreen("playing");
  };

  // 復活: the same round goes on with a little more time.
  const revive = () => {
    worldRef.current = revived(worldRef.current, REVIVE_SECONDS * pace);
    keysRef.current = { left: false, right: false };
    targetRef.current = null;
    setView((v) => ({ ...v, drops: [], pops: [], effects: [], banner: null, combo: 0, t: worldRef.current.t }));
    setNewBest(false);
    play(sound.click);
    setScreen("playing");
  };

  const aimAt = (clientX: number) => {
    const box = fieldRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    targetRef.current = clampTube((clientX - box.left) / box.width, tubeWidth(worldRef.current));
  };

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
      onToggleMute={toggleMute}
      onColorMode={() => {
        if (screen === "playing") setPaused(true);
        setShowColorMode(true);
      }}
    />
  );

  // Leaving part way keeps a few 福氣點 for the money saved so far.
  const quit = () => {
    keysRef.current = { left: false, right: false };
    setPaused(false);
    const points = earnRoundPoints("bamboo", worldRef.current.saved, { quit: true, paid: paidRef.current });
    setGained((g) => ({ n: points, id: g.id + 1, quit: true }));
    setScreen("start");
  };

  const colorModeModal = showColorMode && (
    <ColorModeModal
      inRound={screen !== "start"}
      mode={colorMode}
      onChange={changeColorMode}
      onClose={() => setShowColorMode(false)}
      preview={() => (
        <span className="flex items-end gap-2">
          <CoinArt kind="coin1" className="h-9 w-9" />
          <CoinArt kind="coin5" className="h-10 w-10" />
          <CoinArt kind="coin10" className="h-11 w-11" />
          <RedbagArt className="h-11 w-11" />
          <LeafArt className="h-11 w-11" />
          <TubeArt className="h-12 w-6" />
        </span>
      )}
    />
  );

  // Phones get one narrow column; on a computer (lg) the page widens per screen.
  const shell = (children: ReactNode, wide: string, bar: ReactNode, sub?: ReactNode) => (
    <div
      data-color-mode={colorMode}
      className="bb-root tc-game min-h-dvh w-full touch-manipulation overflow-x-hidden select-none [&_a]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer"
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
      {stampOpen && <StampPopup id="bamboo" onContinue={() => setStampOpen(false)} />}
      {gained.quit && screen === "start" && <PointsToast key={gained.id} n={gained.n} />}
    </div>
  );

  if (screen === "start") {
    return shell(
      <>
        <div className="bb-lg-card lg:grid lg:grid-cols-[1fr_1fr] lg:items-stretch lg:gap-12">
        <div className="bb-lg-art lg:flex lg:min-h-[30rem] lg:items-end lg:justify-center">
        <div aria-hidden="true" className="relative mx-auto mt-4 h-44 w-full max-w-xs overflow-hidden lg:mt-0 lg:origin-bottom lg:scale-[1.6]">
          <StalksArt className="absolute top-0 left-0 h-full w-12 opacity-90" />
          <StalksArt className="absolute top-0 right-0 h-full w-12 opacity-90" flip />
          <CoinArt kind="coin10" className="absolute top-4 left-[30%] h-11 w-11 -rotate-6" />
          <CoinArt kind="coin1" className="absolute top-12 left-[56%] h-8 w-8 rotate-12" />
          <CoinArt kind="coin5" className="absolute top-1 left-[62%] h-9 w-9" />
          <LeafArt className="absolute top-14 left-[22%] h-9 w-9 rotate-45" />
          <RedbagArt className="absolute top-20 left-[66%] h-9 w-9 rotate-6" />
          <SparkleArt className="absolute top-2 left-[44%] h-7 w-7" />
          <TubeArt className="absolute bottom-0 left-1/2 h-28 w-[3.25rem] -translate-x-1/2" />
          <GroundArt className="absolute bottom-0 left-0 h-6 w-full" />
        </div>
        </div>
        <div className="relative lg:self-center">
        <Sparkle className="absolute top-1 right-4 h-5 w-5 lg:-top-6 lg:right-2 lg:h-7 lg:w-7" />
        <Sparkle className="absolute top-7 right-10 h-3.5 w-3.5 lg:-top-1 lg:right-11 lg:h-4 lg:w-4" />
        <h1 className="tc-title mt-5 text-center text-4xl lg:mt-0 lg:text-6xl">竹筒歲月</h1>
        <Wavy className="mx-auto mt-2 block h-3 w-40 lg:w-56" />
        <p className="mt-3 text-center text-base lg:text-lg">點滴小錢，也能<Mark>聚成大愛</Mark>。</p>
        {best > 0 && <p className="bb-muted mt-1 text-center text-sm">最多存過 <span className="tc-num text-base">{best}</span> 元</p>}
        <button data-enter onClick={start} className="tc-btn mt-6 w-full py-4 text-xl">
          開始存錢
        </button>
        <RankButton game="bamboo" />
        <div className="bb-note relative mt-8 p-4 pt-6 text-sm leading-relaxed lg:p-5 lg:pt-7">
          <TitlePill className="absolute -top-3.5 left-4 text-base">怎麼玩</TitlePill>
          <ul className="tc-list space-y-1">
            <li>手指在畫面上左右滑，竹筒會跟著走；電腦可以用方向鍵。</li>
            <li><Mark>接住掉下來的</Mark> 1 元、5 元、10 元；紅包一個 {REDBAG_VALUE} 元。</li>
            {!easy && (
              <>
                <li>接到亮亮的星星，竹筒會變寬一下，或東西掉得慢一點。</li>
                <li>越到後面掉得越快，中間也可能下錢幣雨、起風。</li>
                <li><Mark>葉子不是錢</Mark>，接到不扣錢，只是連續會斷掉。</li>
                <li>
                  連續接到 {COMBO_STEP} 枚，多存 {COMBO_BONUS} 元。
                </li>
              </>
            )}
            <li>
              {Math.round(ROUND_SECONDS / pace)} 秒內存到 {BAMBOO_GOAL_COINS} 元，就能拿到竹林小屋的印章。
            </li>
          </ul>
          <ul className="bb-muted mt-3 hidden space-y-1.5 pt-1 lg:block">
            <KeyRow keys={["←", "→"]}>移動竹筒（也可以用 A、D）</KeyRow>
            <KeyRow keys={["Esc"]}>暫停（也可以按 P）</KeyRow>
          </ul>
        </div>
        </div>
        </div>
      </>,
      "lg:max-w-5xl",
      <GameBar left={<BackToIsland />} right={barIcons} />
    );
  }

  if (screen === "over" && result) {
    const short = BAMBOO_GOAL_COINS - result.saved;
    return shell(
      <div className="bb-lg-card flex flex-col justify-center text-center lg:mx-auto lg:w-full lg:max-w-md">
        <p className="tc-title text-3xl lg:text-4xl">時間到！</p>
        <div aria-hidden="true" className="relative mx-auto mt-2 h-24 w-24">
          <TubeArt className="absolute bottom-0 left-1/2 h-24 w-11 -translate-x-1/2" />
        </div>
        <p className="mt-2">
          這次存了 <b className="tc-num text-5xl font-normal">{result.saved}</b> 元
        </p>
        <p className="bb-muted mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
          <span className="flex items-center gap-1">
            <CoinArt kind="coin1" className="h-5 w-5" />× {result.coins[0]}
          </span>
          <span className="flex items-center gap-1">
            <CoinArt kind="coin5" className="h-5 w-5" />× {result.coins[1]}
          </span>
          <span className="flex items-center gap-1">
            <CoinArt kind="coin10" className="h-5 w-5" />× {result.coins[2]}
          </span>
          {result.redbags > 0 && (
            <span className="flex items-center gap-1">
              <RedbagArt className="h-5 w-5" />× {result.redbags}
            </span>
          )}
          <span>最多連續 {result.bestCombo} 枚</span>
        </p>
        {newStamp && <p className="bb-bonus mt-3 text-sm">這一局蓋到竹林小屋的章了</p>}
        {short > 0 && <p className="mt-3 text-sm">再多 {short} 元就有 {BAMBOO_GOAL_COINS} 元了。</p>}
        {short <= 0 && !newStamp && <p className="mt-3 text-sm">存到 {BAMBOO_GOAL_COINS} 元了，做得好。</p>}
        <PointsGained n={gained.n} />
        <GameRank game="bamboo" score={result.saved} easy={easy} />
        {newBest ? (
          <p className="mt-3"><span className="tc-pill text-sm">新紀錄！</span></p>
        ) : (
          best > 0 && <p className="bb-muted mt-2 text-sm">最多存過 {best} 元</p>
        )}
        <ReviveBox what={`再玩 ${REVIVE_SECONDS} 秒`} onRevive={revive} />
        <button data-enter onClick={start} className="tc-btn mt-4 min-h-12 w-full py-3 text-lg">
          再玩一次
        </button>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <ShareButton path="/bamboo" className="tc-btn-2 min-h-11 py-2.5" text={result.saved > 0 ? `我在慈濟島玩「竹筒歲月」，存了 ${result.saved} 元！換你來接接看～` : "我在慈濟島玩「竹筒歲月」，一起來接錢幣吧～"} />
          <Link href="/" className="tc-btn-2 min-h-11 py-2.5">
            回慈濟島
          </Link>
        </div>
      </div>,
      "lg:max-w-xl",
      <GameBar left={<BackToIsland />} center={<h1 className="tc-title text-xl">竹筒歲月</h1>} right={barIcons} />
    );
  }

  const msLeft = Math.max(0, ((ROUND_SECONDS - view.t) / pace) * 1000);
  const tubeLeft = (view.tubeX - view.tubeW / 2) * 100;
  const showBanner = view.banner && view.t - view.banner.at < BANNER_SECONDS;
  return shell(
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,36rem)_17rem] lg:grid-rows-[minmax(0,1fr)] lg:justify-center lg:gap-8">
      <aside className="hidden lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:justify-center">
      <div className="hidden flex-col gap-4 text-sm lg:flex">
        <div className="bb-note p-4">
          <p className="flex items-baseline justify-between">
            <span>{BAMBOO_GOAL_COINS} 元印章</span>
            <span className="tc-num text-lg">
              {Math.min(view.saved, BAMBOO_GOAL_COINS)} / {BAMBOO_GOAL_COINS}
            </span>
          </p>
          <div className="bb-timer-track mt-2 h-2.5 overflow-hidden" style={{ background: "var(--bb-paper-deep)" }}>
            <div
              className="h-full"
              style={{ width: `${Math.min(1, view.saved / BAMBOO_GOAL_COINS) * 100}%`, background: "var(--bb-bamboo-dark)" }}
            />
          </div>
          <p className="bb-muted mt-3">連續 <span className="tc-num">{view.combo}</span> 枚</p>
        </div>
        <ul className="bb-note space-y-2 p-4">
          <KeyRow keys={["←", "→"]}>移動竹筒（也可以用 A、D）</KeyRow>
          <KeyRow keys={["Esc"]}>暫停（也可以按 P）</KeyRow>
        </ul>
        {best > 0 && <p className="bb-muted text-center">最多存過 {best} 元</p>}
      </div>
      </aside>

      <div
        ref={fieldRef}
        className={`bb-field bb-sky-${scene.sky} relative min-h-[20rem] flex-1 cursor-grab overflow-hidden lg:col-start-1 lg:row-start-1 lg:mt-0 lg:h-full lg:min-h-0`}
        onPointerDown={(e) => {
          if (paused || stampOpen) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          aimAt(e.clientX);
        }}
        onPointerMove={(e) => {
          // A mouse steers by hovering; a finger or pen only while pressed.
          if (!paused && !stampOpen && (e.pointerType === "mouse" || e.buttons > 0)) aimAt(e.clientX);
        }}
        role="application"
        aria-label="左右滑動或用方向鍵移動竹筒，接住掉下來的錢幣"
      >
        <span
          aria-hidden="true"
          className={`bb-sun pointer-events-none absolute h-16 w-16 opacity-70 ${scene.sky === "morning" ? "top-[6%] left-[20%]" : scene.sky === "dusk" ? "top-[30%] right-[18%]" : "top-[3%] right-[30%]"}`}
        />
        {scene.petals &&
          PETALS.map(([left, top, dur, delay]) => (
            <PetalArt
              key={left}
              className="bb-petal pointer-events-none absolute h-3.5 w-3.5 opacity-80"
              style={{ left: `${left}%`, top: `${top}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
            />
          ))}
        <StalksArt className="pointer-events-none absolute top-0 left-0 h-full w-[16%] opacity-80" />
        <StalksArt className="pointer-events-none absolute top-0 right-0 h-full w-[16%] opacity-80" flip />

        {view.drops.map((d) => (
          <div
            key={d.id}
            className="pointer-events-none absolute"
            style={{
              left: `${d.x * 100}%`,
              top: `${d.y * 100}%`,
              width: `${DROP_SIZE[d.kind] * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <DropArt
              kind={d.kind}
              className={`block h-auto w-full ${d.kind === "sparkle" ? "bb-twinkle" : ""}`}
              style={d.kind === "leaf" ? { transform: `rotate(${Math.sin(d.y * 6 + d.phase) * 35}deg)` } : undefined}
            />
          </div>
        ))}

        <div
          className="bb-tube pointer-events-none absolute"
          style={{ left: `${tubeLeft}%`, top: `${CATCH_Y * 100}%`, width: `${view.tubeW * 100}%`, transform: "translateY(-7%)" }}
        >
          <TubeArt key={wobble} wobble={wobble > 0} className="block h-auto w-full" />
        </div>
        <GroundArt className="pointer-events-none absolute bottom-0 left-0 h-[9%] w-full" />

        {view.pops.map((p) => (
          <span
            key={p.id}
            className={`pointer-events-none absolute -translate-x-1/2 font-extrabold whitespace-nowrap ${p.bonus ? "bb-bonus text-base" : "text-lg"}`}
            style={{
              left: `${Math.min(85, Math.max(15, p.x * 100))}%`,
              top: `${(CATCH_Y - (p.bonus ? 0.2 : 0.1) - popProgress(p) * 0.08) * 100}%`,
              opacity: 1 - popProgress(p),
            }}
          >
            {p.text}
          </span>
        ))}

        {view.effects.length > 0 && (
          <p className="pointer-events-none absolute top-2 left-3 flex flex-col items-start gap-1">
            {view.effects.map((e) => (
              <span key={e.kind} className="bb-chip px-2 py-0.5 text-xs font-bold">
                {EFFECT_LABEL[e.kind]} {Math.max(1, Math.ceil(e.until - view.t))}
              </span>
            ))}
          </p>
        )}

        {showBanner && view.banner && (
          <p
            key={view.banner.id}
            role="status"
            className="bb-banner pointer-events-none absolute top-[12%] left-1/2 px-4 py-1.5 text-sm font-bold whitespace-nowrap"
          >
            {view.banner.text}
          </p>
        )}

        {view.combo >= 2 && (
          <p className="bb-muted pointer-events-none absolute top-2 right-3 text-sm font-bold">連續 {view.combo} 枚</p>
        )}

      </div>
    </div>,
    "lg:max-w-5xl",
    <GameBar
      left={<PauseButton onClick={() => setPaused(true)} disabled={paused || stampOpen} />}
      center={
        <BarScore
          value={
            <span key={view.saved} className="bb-bump inline-block">
              {view.saved}
            </span>
          }
          unit="元"
          sub={`目標 ${BAMBOO_GOAL_COINS} 元`}
          label={`存了 ${view.saved} 元`}
        />
      }
      right={barIcons}
    />,
    <TimeBar
      msLeft={msLeft}
      total={(ROUND_SECONDS / pace) * 1000}
      track={(share, low) => (
        <div className="bb-timer-track h-3.5 flex-1 overflow-hidden">
          <div className="h-full" style={{ width: `${share * 100}%`, background: low ? "var(--bb-timer-low)" : "var(--bb-timer)" }} />
        </div>
      )}
    />
  );
}
