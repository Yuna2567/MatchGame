"use client";

import { useEffect, useState } from "react";
import { TileFace } from "./icons";

export type TourTarget = "board" | "tray" | "powers" | "display";

const STEPS: { target: TourTarget | null; title: string; body: string; demo?: boolean }[] = [
  { target: null, title: "歡迎來到喜氣對對碰", body: "把盤面上的方塊全部消除，就能過關！破 5 關就有銅級。花 30 秒認識玩法吧。" },
  { target: "board", title: "點選方塊", body: "白色的方塊可以點。灰色的被壓住了，要先移開上面的方塊。" },
  { target: "tray", title: "湊滿 3 個就消除", body: "點選的方塊會收進這裡。共有 7 格，放滿還沒消除就挑戰失敗。", demo: true },
  {
    target: "powers",
    title: "卡住時用道具",
    body: "回上一步：把剛剛點的方塊放回去。洗牌：重排盤面圖案。保管：把收集欄最前面的方塊先移開。提示：告訴你該點哪裡。每關各 3 次，用完可看影片或回答問題補充。",
  },
  { target: "display", title: "看不清楚顏色？", body: "點這裡可切換色弱、色盲友善模式。想重看教學，請點「？」。" },
];

export default function Tutorial({
  onTargetChange,
  onFinish,
}: {
  onTargetChange: (target: TourTarget | null) => void;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  // Keep the card on the opposite side of the screen from what it describes.
  const position =
    step.target === null ? "items-center" : step.target === "tray" || step.target === "powers" ? "items-start" : "items-end";

  function goTo(next: number) {
    setIndex(next);
    onTargetChange(STEPS[next].target);
  }

  useEffect(() => {
    if (!step.target) return;
    document
      .querySelector(`[data-tour="${step.target}"]`)
      ?.scrollIntoView({ block: step.target === "tray" || step.target === "powers" ? "end" : "start" });
  }, [step.target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFinish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onFinish]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" />
      <div className={`pointer-events-none fixed inset-0 z-[60] flex justify-center p-4 ${position}`}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorial-title"
          aria-describedby="tutorial-body"
          className="pointer-events-auto w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
        >
          <p className="text-sm font-bold text-slate-500">
            {index + 1} / {STEPS.length}
          </p>
          <h2 id="tutorial-title" className="mt-1 text-xl font-extrabold text-slate-800">
            {step.title}
          </h2>
          <p id="tutorial-body" className="mt-2 text-base leading-relaxed text-slate-700">
            {step.body}
          </p>
          {step.demo && (
            <div className="mt-3 flex items-center gap-2" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-11 w-11 rounded-lg border border-slate-300 bg-white p-1">
                  <TileFace type="praying_hands" />
                </span>
              ))}
              <span className="ml-1 text-base font-bold text-slate-800">→ 消除，+30 分</span>
            </div>
          )}
          <div className="mt-4 flex items-center gap-2">
            {!isLast && (
              <button onClick={onFinish} className="mr-auto px-2 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700">
                跳過教學
              </button>
            )}
            {index > 0 && (
              <button
                onClick={() => goTo(index - 1)}
                className={`rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95 ${isLast ? "ml-auto" : ""}`}
              >
                上一步
              </button>
            )}
            <button
              autoFocus
              onClick={() => (isLast ? onFinish() : goTo(index + 1))}
              className="rounded-full bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-amber-400 active:scale-95"
            >
              {isLast ? "開始玩" : "下一步"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
