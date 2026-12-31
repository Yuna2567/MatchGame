"use client";

// The open-air cinema, the 靜思語 stand, and the tour of the island for new players.

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "./Avatar";
import { COLOR_MODES, type ColorMode } from "./icons";
import { Bag, Cinema, GivingBox, PlaceArt, VILLAGERS, WordBox } from "./islandArt";
import { EasySwitch } from "./EasyMode";
import { FuCoin, GUIDE_LOOK, Sheet, Stamp, TitleRule, cardBox, noteBox, primaryBtn, secondaryBtn } from "./islandUi";
import { FILM_POINTS, JINGSI_POINTS, takeFirst, type Daily } from "../lib/daily";
import { useEasy } from "../lib/easy";
import { sound } from "../lib/sound";
import { CINEMA_VIDEOS } from "../lib/videos";
import { JINGSI_WORDS } from "../lib/words";

// ---------------------------------------------------------------- 露天電影院

/** Seconds of a film before it counts as watched. */
const FILM_SECONDS = 15;

/** A film's still with a play mark on it; the picture is our own copy, so YouTube is not contacted before a film is chosen. */
function Still({ id, big = false }: { id: string; big?: boolean }) {
  return (
    <span className={`relative block aspect-video overflow-hidden bg-(--tc-navy) ${big ? "rounded-[6px]" : "rounded-[14px]"}`}>
      <Image src={`/films/${id}.jpg`} alt="" width={640} height={360} unoptimized className="h-full w-full object-cover" />
      <span
        className={`absolute flex items-center justify-center rounded-full bg-(--tc-blue) ${big ? "bottom-2.5 left-2.5 h-12 w-12" : "bottom-1.5 left-1.5 h-8 w-8"}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 12 12" className={big ? "h-5 w-5" : "h-3.5 w-3.5"}>
          <path d="M3.4 1.8v8.4L10.4 6z" fill="#ffffff" />
        </svg>
      </span>
    </span>
  );
}

/** The channel writes titles in two halves with a space between: the name, then what it is about. */
function FilmTitle({ title, big = false }: { title: string; big?: boolean }) {
  const [name, ...rest] = title.split(" ");
  return (
    <>
      <span className={`block leading-snug text-(--hd-navy) ${big ? "text-[18px]" : "text-[15.5px]"}`}>{name}</span>
      {rest.length > 0 && <span className={`mt-0.5 block leading-snug text-(--hd-text)/80 ${big ? "text-[15px]" : "text-[13px]"}`}>{rest.join(" ")}</span>}
    </>
  );
}

export function CinemaSheet({ daily, onPoints, onClose }: { daily: Daily; onPoints: (n: number) => void; onClose: () => void }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [got, setGot] = useState(0);
  const pointsRef = useRef(onPoints);
  useEffect(() => {
    pointsRef.current = onPoints;
  });
  useEffect(() => {
    if (playing === null) return;
    const id = setTimeout(() => {
      const n = takeFirst("film");
      if (!n) return;
      setGot(n);
      pointsRef.current(n);
    }, FILM_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [playing]);
  const easy = useEasy();
  const first = CINEMA_VIDEOS[0];
  const film = playing === null ? null : CINEMA_VIDEOS[playing];
  return (
    <Sheet title="露天電影院" onClose={onClose}>
      {film ? (
        <>
          <div className="mx-auto mt-4 aspect-[9/16] max-h-[56dvh] overflow-hidden rounded-[20px] bg-black">
            <iframe
              key={film.id}
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${film.id}?autoplay=1&playsinline=1&rel=0`}
              title={film.title}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
          <p className="mt-3 text-center text-[16px] leading-snug text-(--hd-navy)">{film.title}</p>
          <p className="mt-1 flex min-h-6 items-center justify-center gap-1.5 text-sm text-(--hd-coral-text)" role="status">
            {got > 0 && (
              <>
                <FuCoin />+{got} 福氣點
              </>
            )}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <button onClick={() => setPlaying(null)} className={secondaryBtn}>
              選別部
            </button>
            <button data-primary onClick={() => setPlaying((playing! + 1) % CINEMA_VIDEOS.length)} className={primaryBtn}>
              下一部
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-[16px] leading-relaxed text-(--hd-navy)">
            坐下來看一段慈濟的故事。
            {!daily.film && <span className="block text-sm text-(--hd-coral-text)">今天看第一部，可以得到 {FILM_POINTS} 福氣點</span>}
          </p>
          {/* This week's pick, showing on the cloth under a string of bulbs. */}
          <button type="button" data-primary="" onClick={() => setPlaying(0)} className={`hd-press mt-3 block w-full px-3 pt-1.5 pb-3 text-left ${noteBox}`}>
            <svg viewBox="0 0 320 26" className="block w-full" aria-hidden="true">
              <path d="M0 4Q160 32 320 4" fill="none" stroke="var(--isle-wood-dark)" strokeWidth="1.6" />
              {[28, 72, 116, 160, 204, 248, 292].map((x, k) => (
                <circle key={x} cx={x} cy={4 + 14 * (1 - ((x - 160) / 160) ** 2) + 3} r="4.6" fill={k % 2 ? "var(--tc-coral)" : "var(--tc-yellow)"} />
              ))}
            </svg>
            <span className="block rounded-[10px] bg-white p-2">
              <Still id={first.id} big />
            </span>
            <span className="mt-2.5 block px-1">
              <span className="block text-[13px] text-(--hd-coral-text)">本週推薦</span>
              <FilmTitle title={first.title} big />
            </span>
          </button>
          <h3 className="mt-5 text-[17px] text-(--hd-navy)">其他影片</h3>
          <ul className={`mt-2 grid gap-x-3 gap-y-4 ${easy ? "grid-cols-1" : "grid-cols-2"}`}>
            {CINEMA_VIDEOS.slice(1).map((v, i) => (
              <li key={v.id}>
                <button type="button" onClick={() => setPlaying(i + 1)} className="hd-press block w-full text-left">
                  <Still id={v.id} big={easy} />
                  <span className="mt-1.5 block px-0.5">
                    <FilmTitle title={v.title} big={easy} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-xs text-(--hd-text)/70">影片來自慈濟基金會的 YouTube，按了才會播放。</p>
        </>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- 抽靜思語

export function WordsSheet({ daily, play, onPoints, onClose }: { daily: Daily; play: (s: () => void) => void; onPoints: (n: number) => void; onClose: () => void }) {
  const [drawn, setDrawn] = useState<number | null>(null);
  /** The card just picked, while it lifts out of the row. */
  const [picked, setPicked] = useState<number | null>(null);
  const [got, setGot] = useState(0);
  const lastWord = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const draw = (card: number) => {
    if (picked !== null) return;
    setPicked(card);
    setGot(0);
    play(sound.click);
    timer.current = setTimeout(() => {
      // Never the same one twice in a row.
      const n = JINGSI_WORDS.length;
      const last = lastWord.current;
      const next = last === null ? Math.floor(Math.random() * n) : (last + 1 + Math.floor(Math.random() * (n - 1))) % n;
      lastWord.current = next;
      setDrawn(next);
      setPicked(null);
      const p = takeFirst("jingsi");
      setGot(p);
      if (p) onPoints(p);
      else play(sound.match);
    }, 900);
  };
  return (
    <Sheet title="抽靜思語" onClose={onClose}>
      <div className={`mt-4 flex min-h-64 flex-col items-center justify-center px-5 py-5 text-center ${noteBox}`} aria-live="polite">
        {drawn === null || picked !== null ? (
          <>
            <div className="flex w-full justify-center">
              {[0, 1, 2, 3, 4].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => draw(k)}
                  aria-label={`第 ${k + 1} 張靜思語卡`}
                  className="words-card relative -mx-1.5 flex aspect-[5/8] w-[23%] max-w-20 items-center justify-center rounded-[12px] border-[3px] border-white text-[17px] leading-tight text-white"
                  style={{
                    background: k % 2 ? "var(--tc-coral)" : "var(--tc-blue)",
                    transform: picked === k ? "translateY(-14px) scale(1.12)" : `translateY(${Math.abs(k - 2) * 5}px) rotate(${(k - 2) * 6}deg)`,
                    opacity: picked === null || picked === k ? 1 : 0.45,
                    zIndex: picked === k ? 1 : 0,
                  }}
                >
                  <span className="[writing-mode:vertical-rl] tracking-[0.12em]">靜思語</span>
                </button>
              ))}
            </div>
            <p className="mt-6 text-[16px] text-(--hd-navy)">{picked !== null ? "翻開這一張" : "靜下心，選一張卡片"}</p>
            {picked === null && !daily.jingsi && <p className="mt-1 text-sm text-(--hd-coral-text)">今天第一張，可以得到 {JINGSI_POINTS} 福氣點</p>}
          </>
        ) : (
          <div key={drawn} className="ui-rise w-full rounded-[20px] bg-white px-5 py-6">
            <p className="text-sm text-(--hd-coral-text)">靜思語</p>
            <p className="hd-hand mt-2 text-[23px] leading-relaxed text-(--hd-navy)">{JINGSI_WORDS[drawn].text}</p>
            <TitleRule className="mx-auto mt-2 w-36" />
            <p className="mt-1 text-sm text-(--hd-text)/75">證嚴上人</p>
            {got > 0 && (
              <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-(--hd-coral-text) tabular-nums">
                <FuCoin />+{got} 福氣點
              </p>
            )}
          </div>
        )}
      </div>
      <button data-primary onClick={() => (drawn === null ? draw(2) : setDrawn(null))} disabled={picked !== null} className={`mt-4 w-full ${primaryBtn}`}>
        {drawn === null ? "幫我選一張" : "再選一張"}
      </button>
    </Sheet>
  );
}

// ---------------------------------------------------------------- 進島導覽

const scene = (children: ReactNode, viewBox = "-96 -92 192 116") => (
  <svg viewBox={viewBox} preserveAspectRatio="xMidYMax meet" className="block h-44 w-full rounded-[20px]" aria-hidden="true">
    <rect x="-300" y="-300" width="600" height="400" style={{ fill: "var(--isle-window)" }} />
    <path d="M-300 -10Q-120 -34 -52 -16Q10 -36 74 -16Q130 -30 300 -10V100H-300Z" style={{ fill: "var(--isle-hill)" }} />
    <path d="M-300 -4Q0 -14 300 -4V100H-300Z" style={{ fill: "var(--isle-grass)" }} />
    {children}
  </svg>
);
const Mark = () => (
  <g transform="translate(0 -78)">
    <path d="M-9 -9h18q4 0 4 4v8q0 4 -4 4h-5l-4 5l-4 -5h-5q-4 0 -4 -4v-8q0 -4 4 -4z" fill="#ffffff" />
    <path d="M0 -6v6M0 3.6v0.1" stroke="var(--tc-coral)" strokeWidth={2.6} strokeLinecap="round" />
  </g>
);

/** One line of the 「怎麼操作」 step: what to press, and what happens. */
function HowRow({ act, does, children }: { act: ReactNode; does: string; children: ReactNode }) {
  return (
    <li className={`flex items-center gap-3 px-3 py-2.5 ${cardBox}`}>
      <svg viewBox="-20 -20 40 40" className="h-14 w-14 shrink-0 rounded-2xl bg-white" aria-hidden="true">
        {children}
      </svg>
      <span className="leading-snug">
        <b className="block text-[18px] font-normal text-(--hd-navy)">{act}</b>
        <span className="mt-0.5 block text-[15.5px]">{does}</span>
      </span>
    </li>
  );
}
/** A fingertip touching the screen at (x, y). */
const Tap = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="5.6" fill="none" stroke="var(--tc-coral)" strokeWidth={1.8} />
    <path d="M-2.6 0a2.6 2.6 0 0 1 5.2 0v5.4l4.4 1.2q2.6 0.8 2.2 3.4l-0.8 4.4h-9.6l-4.6 -6.4q-1 -2 0.8 -2.4l2.4 1z" fill="var(--tc-blue)" />
  </g>
);
/** An arrow key, its arrow drawn as a stroke. */
const ArrowKey = ({ x, y, turn }: { x: number; y: number; turn: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-5.5" y="-5.5" width="11" height="11" rx="2.6" fill="var(--tc-blue)" />
    <path transform={`rotate(${turn})`} d="M0 3V-2.6M-2.5 -0.4L0 -3l2.5 2.6" fill="none" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const Key = ({ x, y, w = 11, children }: { x: number; y: number; w?: number; children: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y="-5.5" width={w} height="11" rx="2.6" fill="var(--tc-blue)" />
    <text y="2.9" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">{children}</text>
  </g>
);
const MiniSign = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    <rect x="-14" y="-6" width="28" height="12" rx="6" fill="var(--tc-coral)" />
    <path d="M-8 0h16" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" />
  </g>
);
const Slide = () => <path d="M0 -13V13M-5 -8L0 -13.6L5 -8M-5 8L0 13.6L5 8" fill="none" stroke="var(--tc-blue)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />;

/** How to get about, by touch on a phone and by keyboard or mouse on a computer. */
function HowTo() {
  return (
    <>
      <ul className="mt-3 space-y-2 lg:hidden">
        <HowRow act="點地上" does="走到那裡"><path d="M-20 12Q-4 2 20 8" fill="none" style={{ stroke: "var(--isle-path)" }} strokeWidth={9} /><Tap x={0} y={-3} /></HowRow>
        <HowRow act="點招牌，或島上的人" does="走過去，打開那裡或跟他說話"><MiniSign y={-9} /><Tap x={4} y={-3} /></HowRow>
        <HowRow act="按「要去哪裡？」" does="從清單選，自動走過去"><rect x="-17" y="-8" width="34" height="16" rx="8" fill="var(--tc-yellow)" /><path d="M0 7C-3.4 2.6 -5 0.6 -5 -1.8a5 5 0 0 1 10 0C5 0.6 3.4 2.6 0 7z" fill="var(--tc-coral)" /><circle cy="-1.8" r="1.9" fill="#ffffff" /></HowRow>
        <HowRow act="手指滑動" does="看看島上其他地方"><Slide /></HowRow>
      </ul>
      <ul className="mt-3 hidden space-y-2 lg:block">
        <HowRow act="方向鍵，或 W A S D" does="走路"><ArrowKey x={0} y={-6} turn={0} /><ArrowKey x={-12.4} y={6.4} turn={-90} /><ArrowKey x={0} y={6.4} turn={180} /><ArrowKey x={12.4} y={6.4} turn={90} /></HowRow>
        <HowRow act="走近後按 Enter" does="進門，或跟島上的人說話"><Key x={0} y={0} w={32}>Enter</Key></HowRow>
        <HowRow act="用滑鼠點招牌" does="自動走到門口"><MiniSign y={-7} /><path d="M2 -5l0 16l4 -3.8l3 6l3 -1.4l-3 -5.8h5.4z" fill="var(--tc-blue)" /></HowRow>
        <HowRow act="滾動滑鼠滾輪" does="看看島上其他地方"><Slide /></HowRow>
      </ul>
    </>
  );
}

const TOUR: { title: string; body: string; art: ReactNode }[] = [
  {
    title: "歡迎來到慈濟島",
    body: "我是阿福，帶你認識這座島。先教你怎麼走路，再告訴你島上有什麼好玩的。",
    art: scene(
      <>
        <path d="M-120 14Q-40 -6 0 8T120 4" fill="none" style={{ stroke: "var(--isle-path)" }} strokeWidth={14} strokeLinecap="round" />
        <g transform="translate(0 10)">
          <Avatar look={GUIDE_LOOK} />
        </g>
      </>
    ),
  },
  { title: "怎麼操作", body: "", art: null },
  {
    title: "進房子玩遊戲",
    body: "點招牌就會走到門口。六個地方各有一個遊戲，過關就蓋章。任選三關蓋到章，就能上山到靜思精舍領通關賀卡。",
    art: scene(<PlaceArt i={4} />),
  },
  {
    title: "幫島民一個忙",
    body: "島民頭上有驚嘆號，就是需要幫忙。走過去跟他說話，幫完會有福氣點。",
    art: scene(
      <g transform="translate(0 12)">
        <Avatar look={VILLAGERS[1].look} />
        <Mark />
      </g>
    ),
  },
  {
    title: "福氣點可以做什麼",
    body: "玩遊戲、幫忙、找福袋，都會得到福氣點。可以在「換衣服」換新衣服，也可以投進大竹筒分享出去。",
    art: scene(
      <>
        <g transform="translate(-44 8) scale(2.4)">
          <Bag />
        </g>
        <g transform="translate(36 10) scale(1.75)">
          <GivingBox />
        </g>
      </>
    ),
  },
  {
    title: "累了就休息一下",
    body: "露天電影院可以看慈濟的影片，走到大書旁邊可以抽一張靜思語。長照據點可以陪長輩動一動。",
    art: scene(
      <>
        <g transform="translate(-34 4) scale(1.6)">
          <Cinema />
        </g>
        <g transform="translate(58 10) scale(1.25)">
          <WordBox />
        </g>
      </>
    ),
  },
];

/** The first-visit tour, one step at a time; also reached again from 問阿福. The last step picks a colour mode for the whole island. */
export function TourSheet({ mode, onMode, onClose }: { mode: ColorMode; onMode: (m: ColorMode) => void; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const last = at === TOUR.length;
  const step = TOUR[at];
  return (
    <Sheet title="認識慈濟島" onClose={onClose}>
      <p className="mt-3 flex items-center justify-center gap-1.5" aria-label={`第 ${at + 1} 步，共 ${TOUR.length + 1} 步`}>
        {Array.from({ length: TOUR.length + 1 }, (_, i) => (
          <span key={i} className={`h-2 rounded-full ${i === at ? "w-6 bg-(--tc-coral)" : "w-2 bg-(--tc-pink-card)"}`} />
        ))}
      </p>
      <div key={at} className="ui-rise mt-3" aria-live="polite">
        {last ? (
          <>
            <h3 className="hd-hand text-center text-[24px] text-(--hd-navy)">顏色看得清楚嗎？</h3>
            <p className="mt-1.5 text-center text-[16px] leading-relaxed">這裡選好，整個島和所有遊戲都會一起換。之後在「設定」也能改。</p>
            <div className="mt-3 space-y-2">
              {COLOR_MODES.map((m) => (
                <button key={m.id} type="button" aria-pressed={m.id === mode} onClick={() => onMode(m.id)} className={`hd-press w-full rounded-[20px] px-4 py-2.5 text-left ${m.id === mode ? "bg-(--tc-pink-card)" : "bg-(--tc-cream-card)"}`}>
                  <span className="flex items-center justify-between text-[17px] text-(--tc-blue)">
                    {m.name}
                    {m.id === mode && <span className="rounded-full bg-(--tc-blue) px-2.5 py-0.5 text-xs text-white">使用中</span>}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-(--tc-text)/75">{m.description}</span>
                </button>
              ))}
            </div>
          </>
        ) : at === 1 ? (
          <>
            <h3 className="hd-hand text-center text-[24px] text-(--hd-navy)">{step.title}</h3>
            <HowTo />
          </>
        ) : (
          <>
            <div className="relative">
              {step.art}
              {at === 2 && (
                <span className="absolute top-2 right-2">
                  <Stamp place="香積廚房" size={58} />
                </span>
              )}
            </div>
            <h3 className="hd-hand mt-3 text-center text-[24px] text-(--hd-navy)">{step.title}</h3>
            <p className="mt-1.5 min-h-[5.2rem] text-[16.5px] leading-relaxed">{step.body}</p>
            {at === 0 && <EasySwitch className="mt-2" />}
          </>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={() => (at === 0 ? onClose() : setAt(at - 1))} className={secondaryBtn}>
          {at === 0 ? "跳過導覽" : "上一步"}
        </button>
        <button data-primary onClick={() => (last ? onClose() : setAt(at + 1))} className={primaryBtn}>
          {last ? "開始逛島" : "下一步"}
        </button>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- 要去哪裡

/** 長輩模式: every place on one list, so nobody has to find the way on the map. */
export function PlacesSheet({ places, onGo, onClose }: { places: { id: string; name: string; what: string; go: () => void }[]; onGo: () => void; onClose: () => void }) {
  return (
    <Sheet title="要去哪裡？" onClose={onClose}>
      <ul className="mt-4 grid grid-cols-2 gap-2.5">
        {places.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => {
                onGo();
                p.go();
              }}
              className={`hd-press flex min-h-[4.6rem] w-full flex-col items-center justify-center px-2 py-2 text-center ${cardBox}`}
            >
              <span className="text-[17px] leading-tight text-(--hd-navy)">{p.name}</span>
              <span className="mt-1 text-[13px] leading-tight text-(--hd-text)/75">{p.what}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
