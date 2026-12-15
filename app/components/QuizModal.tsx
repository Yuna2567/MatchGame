"use client";

import { useState } from "react";
import type { Question } from "../lib/questions";

/** One question. Any answer earns the reward; the right one is then pointed out. */
export default function QuizModal({
  question,
  reward,
  onDone,
  onClose,
}: {
  question: Question;
  /** Label of the button that claims the reward. */
  reward: string;
  onDone: () => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === question.answer;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-question"
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
      >
        <p className="text-center text-sm font-bold text-slate-500">回答就能獲得獎勵，答錯也沒關係</p>
        <h2 id="quiz-question" className="mt-2 text-center text-xl leading-snug font-extrabold text-slate-800">
          {question.question}
        </h2>
        <div className="mt-4 space-y-2.5">
          {question.options.map((option, i) => {
            const mark = !answered ? null : i === question.answer ? "✓ 正確答案" : i === picked ? "✕ 你的答案" : null;
            return (
              <button
                key={option}
                disabled={answered}
                onClick={() => setPicked(i)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-base font-bold text-slate-800 transition ${
                  !answered
                    ? "border-slate-200 bg-white hover:border-slate-400 active:scale-[0.98]"
                    : i === question.answer
                      ? "border-sky-700 bg-sky-50"
                      : "border-slate-200 bg-slate-50"
                }`}
              >
                {option}
                {mark && <span className="shrink-0 text-sm">{mark}</span>}
              </button>
            );
          })}
        </div>
        {answered && (
          <div role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-center">
            <p className="text-lg font-extrabold text-slate-800">{correct ? "答對了！" : `正確答案是「${question.options[question.answer]}」`}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{question.note}</p>
          </div>
        )}
        {answered && (
          <button
            autoFocus
            onClick={onDone}
            className="mt-4 w-full rounded-full bg-amber-500 py-3 text-base font-bold text-slate-900 transition hover:bg-amber-400 active:scale-95"
          >
            {reward}
          </button>
        )}
        {!answered && (
          <button onClick={onClose} className="mt-3 w-full text-sm font-bold text-slate-500 hover:text-slate-700">
            取消
          </button>
        )}
      </div>
    </div>
  );
}
