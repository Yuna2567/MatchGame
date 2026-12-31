"use client";

// What opens at 靜思堂, 長照據點 and 阿福's desk, a visit with an older person,
// and the small building pictures used on cards.

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, type Look } from "./Avatar";
import { PlaceArt, VILLAGERS } from "./islandArt";
import { CORAL, FuCoin, GUIDE_LOOK, RoleChip, Sheet, TitleRule, cardBox, noteBox, primaryBtn, secondaryBtn } from "./islandUi";
import { CARE_AGAIN_POINTS, CARE_MAX, CARE_POINTS, DAILY_ALL_POINTS, DAILY_POINTS, DAILY_TEXT, WORD_POINTS, dailyIds, finishCare, takeWord, wordOfDay, type Daily } from "../lib/daily";
import { GRANDMA, GRANDPA, VISITS } from "../lib/quests";
import { sound } from "../lib/sound";

/** Building i (SITES order) in a small round-cornered scene: sky, a hill and grass. */
export function StageArt({ i, className = "" }: { i: number; className?: string }) {
  return (
    <svg viewBox="-96 -92 192 116" preserveAspectRatio="xMidYMax meet" className={`block w-full rounded-[20px] ${className}`} aria-hidden="true">
      <rect x="-200" y="-200" width="400" height="300" style={{ fill: "var(--isle-window)" }} />
      <path d="M-70 -70q6-8 15-5q7-9 17-3q10-3 12 5q-10 5-22 3q-12 4-22 0zM34 -80q5-6 12-4q6-7 14-2q8-2 10 4q-9 4-18 2q-10 3-18 0z" fill="#ffffff" />
      <path d="M-200 -6Q-120 -34 -52 -14Q10 -36 74 -14Q130 -30 200 -8V100H-200Z" style={{ fill: "var(--isle-hill)" }} />
      <path d="M-200 -4Q0 -14 200 -4V100H-200Z" style={{ fill: "var(--isle-grass)" }} />
      <path d="M-13 0H13L22 60H-22Z" style={{ fill: "var(--isle-path)" }} />
      <PlaceArt i={i} />
    </svg>
  );
}

/** Today's three small goals. */
export function DailyList({ daily }: { daily: Daily }) {
  if (!daily.day) return null;
  const ids = dailyIds(daily.day);
  const all = ids.every((id) => daily.done.includes(id));
  return (
    <>
      <ul className="space-y-1.5">
        {ids.map((id) => {
          const done = daily.done.includes(id);
          return (
            <li key={id} className="flex items-center gap-2 text-[15px] leading-snug text-(--hd-navy)">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${done ? "bg-(--tc-coral)" : "bg-white"}`}
                role="img"
                aria-label={done ? "完成" : "還沒"}
              >
                {done && (
                  <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
                    <path d="M2.4 6.4 5 9l4.6-5.6" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className={`min-w-0 flex-1 ${done ? "opacity-60" : ""}`}>{DAILY_TEXT[id]}</span>
              <span className="shrink-0 text-xs text-(--hd-coral-text) tabular-nums">+{DAILY_POINTS}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-(--hd-text)/70">{all ? "今天三項都完成了，明天會換新的。" : `三項都完成再加 ${DAILY_ALL_POINTS} 點，每天會換。`}</p>
    </>
  );
}

// ---------------------------------------------------------------- 靜思堂

export function HallSheet({ daily, onPoints, onClose }: { daily: Daily; onPoints: (n: number) => void; onClose: () => void }) {
  const [got, setGot] = useState(0);
  const taken = !!daily.word;
  return (
    <Sheet title="靜思堂" onClose={onClose}>
      <StageArt i={7} className="ui-rise mt-3 h-40" />
      <div className={`relative mt-3 px-5 py-5 text-center ${noteBox}`}>
        <p className="text-sm text-(--hd-coral-text)">今天的好話</p>
        <p className="hd-hand mt-2 text-[24px] leading-relaxed text-(--hd-navy)">{wordOfDay()}</p>
        <TitleRule className="mx-auto mt-2 w-36" />
        <p className="mt-2 flex min-h-6 items-center justify-center gap-1.5 text-sm text-(--hd-coral-text) tabular-nums" role="status">
          {got > 0 ? (
            <>
              <FuCoin />+{got} 福氣點
            </>
          ) : taken ? (
            "今天的收好了，明天再來看新的"
          ) : null}
        </p>
      </div>
      <div className={`mt-3 p-4 ${cardBox}`}>
        <p className="hd-hand mb-2.5 text-[18px] text-(--hd-navy)">今天的小任務</p>
        <DailyList daily={daily} />
      </div>
      {taken ? (
        <button data-primary onClick={onClose} className={`mt-4 w-full ${primaryBtn}`}>
          好
        </button>
      ) : (
        <button
          data-primary
          onClick={() => {
            const n = takeWord();
            setGot(n);
            onPoints(n);
          }}
          className={`mt-4 w-full ${primaryBtn}`}
        >
          把好話帶回家 +{WORD_POINTS} 點
        </button>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- 長照據點

const POSES = [
  { id: "up", name: "舉高高" },
  { id: "side", name: "手張開" },
  { id: "hug", name: "抱一抱" },
  { id: "step", name: "踏一步" },
] as const;
type PoseId = (typeof POSES)[number]["id"];

/** Someone holding a pose; standing still when there is none. */
function Posed({ look, pose, className = "" }: { look: Look; pose: PoseId | null; className?: string }) {
  return (
    <svg viewBox="-34 -80 68 84" className={className} aria-hidden="true">
      <g className={`pose ${pose ? `pose-${pose}` : ""}`}>
        <Avatar look={look} hug={pose === "hug"} />
      </g>
    </svg>
  );
}

/** How many moves in each of the three turns of a round. */
const TURNS = [2, 3, 4];
const SHOW_MS = 850;
const GAP_MS = 260;

/** 動一動: 阿嬤 and 阿公 show some moves, the player repeats them in order. A wrong one just shows them again. */
export function CareSheet({ play, onClose }: { play: (fn: () => void) => void; onClose: () => void }) {
  const [stage, setStage] = useState<"intro" | "show" | "copy" | "done">("intro");
  const [turn, setTurn] = useState(0);
  const [moves, setMoves] = useState<PoseId[]>([]);
  const [step, setStep] = useState(0);
  /** The same as `step`, ready at once, so quick taps all count. */
  const stepNow = useRef(0);
  const goStep = (n: number) => {
    stepNow.current = n;
    setStep(n);
  };
  const [pose, setPose] = useState<PoseId | null>(null);
  const [note, setNote] = useState("");
  const [got, setGot] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);
  const after = (ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms));

  const show = (list: PoseId[], text: string) => {
    clear();
    setStage("show");
    goStep(0);
    setPose(null);
    setNote(text);
    list.forEach((p, i) => {
      const at = 700 + i * (SHOW_MS + GAP_MS);
      after(at, () => {
        setPose(p);
        play(sound.click);
      });
      after(at + SHOW_MS, () => setPose(null));
    });
    after(700 + list.length * (SHOW_MS + GAP_MS), () => {
      setStage("copy");
      setNote("換你了，照順序做做看");
    });
  };
  const begin = (n: number) => {
    const list = Array.from({ length: TURNS[n] }, () => POSES[Math.floor(Math.random() * POSES.length)].id);
    setTurn(n);
    setMoves(list);
    show(list, n ? "再來，多一個動作" : "先看阿嬤和阿公做一次");
  };
  const press = (id: PoseId) => {
    const at = stepNow.current;
    if (stage !== "copy" || at >= moves.length) return;
    clear();
    setPose(id);
    if (moves[at] !== id) {
      play(sound.error);
      setStage("show");
      setNote("沒關係，再看一次");
      after(900, () => show(moves, "沒關係，再看一次"));
      return;
    }
    play(sound.match);
    after(500, () => setPose(null));
    goStep(at + 1);
    if (at + 1 < moves.length) return;
    setStage("show");
    setNote("做得真好！");
    after(1000, () => {
      if (turn + 1 < TURNS.length) return begin(turn + 1);
      setGot(finishCare());
      setPose("up");
      setStage("done");
      play(sound.win);
    });
  };
  // On a computer, keys 1 to 4 are the four moves.
  const pressRef = useRef(press);
  useEffect(() => {
    pressRef.current = press;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = ["1", "2", "3", "4"].indexOf(e.key);
      if (i >= 0 && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) pressRef.current(POSES[i].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Sheet title="長照據點" onClose={onClose}>
      <div className={`relative mt-3 flex h-44 items-end justify-center gap-1 overflow-hidden pb-2 ${noteBox}`}>
        <span className="absolute inset-x-0 bottom-0 h-9 bg-(--tc-cream-card)" aria-hidden="true" />
        <Posed look={VILLAGERS[GRANDMA].look} pose={pose} className="relative h-40" />
        <Posed look={VILLAGERS[GRANDPA].look} pose={pose} className="relative h-40" />
      </div>
      {stage === "intro" && (
        <>
          <p className="hd-hand mt-4 text-center text-[24px] text-(--hd-navy)">陪長輩動一動</p>
          <p className="mt-1.5 text-center text-[15px] leading-relaxed text-(--hd-navy)">
            看阿嬤和阿公做動作，記住順序，再跟著做一次。一共三回，做錯了可以再看。
          </p>
          <p className="mt-2 text-center text-xs text-(--hd-text)/75">
            每天第一次 +{CARE_POINTS} 點，之後每次 +{CARE_AGAIN_POINTS} 點，一天算 {CARE_MAX} 次。
          </p>
          <button data-primary onClick={() => begin(0)} className={`mt-4 w-full ${primaryBtn}`}>
            開始
          </button>
        </>
      )}
      {(stage === "show" || stage === "copy") && (
        <>
          <p className="hd-hand mt-3 text-center text-[20px] text-(--hd-navy)" role="status">
            {note}
          </p>
          <p className="mt-2 flex items-center justify-center gap-1.5" aria-label={`第 ${turn + 1} 回，做了 ${step} 個，共 ${moves.length} 個`}>
            {moves.map((_, i) => (
              <span key={i} className={`h-3 w-3 rounded-full ${i < step ? "bg-(--tc-coral)" : "bg-(--tc-pink-card)"}`} />
            ))}
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {POSES.map((p, i) => (
              <button
                key={p.id}
                type="button"
                disabled={stage !== "copy"}
                onClick={() => press(p.id)}
                className="hd-option hd-press flex flex-col items-center rounded-[18px]! px-1 pt-1.5 pb-2 text-[14px] text-(--hd-navy) disabled:opacity-50"
              >
                <Posed look={GUIDE_LOOK_PLAIN} pose={p.id} className="h-20" />
                {p.name}
                <kbd className="mt-0.5 hidden font-sans text-[11px] opacity-60 lg:block" aria-hidden="true">
                  {i + 1}
                </kbd>
              </button>
            ))}
          </div>
        </>
      )}
      {stage === "done" && (
        <>
          <p className="hd-hand mt-4 text-center text-[24px]" style={{ color: CORAL }}>
            三回都做完了！
          </p>
          <p className="mt-1 text-center text-[15px] text-(--hd-navy)">阿嬤說流了一點汗，好舒服。</p>
          {got > 0 && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-(--hd-coral-text) tabular-nums">
              <FuCoin />+{got} 福氣點
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={onClose} className={secondaryBtn}>
              休息一下
            </button>
            <button data-primary onClick={() => begin(0)} className={primaryBtn}>
              再動一次
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
const GUIDE_LOOK_PLAIN: Look = { ...GUIDE_LOOK, accessories: [] };

// ---------------------------------------------------------------- a visit

/** A short chat with 阿嬤 or 阿公: they talk, the player picks a reply. No wrong answers. */
export function VisitSheet({ who, onDone, onClose }: { who: number; onDone: (got: string) => void; onClose: () => void }) {
  const vl = VILLAGERS[who];
  const visit = VISITS[who];
  const [turn, setTurn] = useState(0);
  const [back, setBack] = useState<string | null>(null);
  const over = turn >= visit.turns.length;
  const now = visit.turns[turn];
  const next = () => {
    setBack(null);
    setTurn(turn + 1);
  };
  return (
    <Sheet title={vl.name} onClose={onClose}>
      <div className={`mt-4 flex items-start gap-3 p-4 ${cardBox}`}>
        <svg viewBox="-22 -68 44 42" className="hd-portrait h-16 w-16 shrink-0 bg-white!" aria-hidden="true">
          <Avatar look={vl.look} />
        </svg>
        <div className="min-w-0">
          <RoleChip tag={vl.tag} place={vl.place} />
          <p key={`${turn}${back}`} className="ui-rise mt-1.5 min-h-[3em] text-[17px] leading-relaxed text-(--hd-navy)" aria-live="polite">
            {over ? visit.bye : (back ?? now.says)}
          </p>
        </div>
      </div>
      {over ? (
        <button data-primary onClick={() => onDone(visit.got)} className={`mt-4 w-full ${primaryBtn}`}>
          下次再來看您
        </button>
      ) : back !== null ? (
        <button data-primary onClick={next} className={`mt-4 w-full ${primaryBtn}`}>
          繼續聽
        </button>
      ) : (
        <div className="mt-4 grid gap-2.5">
          {now.replies.map((r, i) => (
            <button key={r.text} data-primary={i === 0 ? true : undefined} onClick={() => setBack(r.back)} className={`w-full ${secondaryBtn}`}>
              {r.text}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- 阿福

/** Something to do next, and a way to be walked there. */
export interface Hint {
  text: string;
  go?: () => void;
}
const HOW_TO = [
  "點地上就會走過去，點招牌會直接走到門口。電腦可以用方向鍵，走近後按 Enter。",
  "六個地方各有一個遊戲，過關就蓋章，也會拿到新衣服或配件。",
  "任選三關過關，就能到靜思精舍領通關賀卡。六關都過，賀卡會換成「全島圓滿」。",
  "靜思堂每天有一句好話，長照據點可以陪長輩動一動。",
  "島民頭上有小對話框，就是需要幫忙。",
  "點左下角的「聊天」參加之後，就看得到同一座島的人說的話，也可以自己打一句。",
  "字太小的話，到「設定」打開長輩模式。",
  "露天電影院可以看影片，走到大書旁邊可以抽靜思語。",
];

/** 阿福's desk. It only opens when the player asks for it. */
export function GuideSheet({ greeting, tips, daily, next, bags, onTour, onClose }: { greeting: string; tips: string[]; daily: Daily; next: Hint; bags: Hint; onTour: () => void; onClose: () => void }) {
  const [topic, setTopic] = useState<"next" | "how" | "daily" | "bags" | "tip" | null>(null);
  const [tip, setTip] = useState(0);
  const topics = [
    { id: "next", name: "接下來去哪裡" },
    { id: "how", name: "怎麼玩" },
    { id: "daily", name: "今天的小任務" },
    { id: "bags", name: "福袋在哪裡" },
  ] as const;
  const go = topic === "next" ? next.go : undefined;
  return (
    <Sheet title="問阿福" onClose={onClose}>
      <div className={`mt-4 flex items-start gap-3 p-4 ${noteBox}`}>
        <svg viewBox="-22 -68 44 42" className="hd-portrait h-14 w-14 shrink-0 bg-white!" aria-hidden="true">
          <Avatar look={GUIDE_LOOK} />
        </svg>
        <div className="min-w-0 flex-1 text-[16px] leading-relaxed text-(--hd-navy)" aria-live="polite">
          {topic === null && `${greeting}想知道什麼？`}
          {topic === "next" && next.text}
          {topic === "bags" && bags.text}
          {topic === "tip" && tips[tip % tips.length]}
          {topic === "daily" && <DailyList daily={daily} />}
          {topic === "how" && (
            <ol className="space-y-1.5 text-[15px]">
              {HOW_TO.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-(--tc-coral)" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      {go && (
        <button
          data-primary
          onClick={() => {
            onClose();
            go();
          }}
          className={`mt-3 w-full ${primaryBtn}`}
        >
          帶我去
        </button>
      )}
      {topic === "how" && (
        <button onClick={onTour} className={`mt-3 w-full ${primaryBtn}`}>
          看一次島上導覽
        </button>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {topics.map((t) => (
          <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)} className={`min-h-12 px-2 text-[15.5px] ${topic === t.id ? "hd-picked" : "hd-option text-(--hd-navy)"}`}>
            {t.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setTip((n) => (topic === "tip" ? n + 1 : n));
          setTopic("tip");
        }}
        className="mt-2 min-h-11 w-full text-[15px] text-(--hd-coral-text) underline decoration-dotted underline-offset-4"
      >
        {topic === "tip" ? "再說一個小提醒" : "說一個小提醒"}
      </button>
    </Sheet>
  );
}
