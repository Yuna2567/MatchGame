"use client";

import { Dialog } from "./GameChrome";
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
    // Once answered the reward is earned, so closing takes it too.
    <Dialog
      onClose={answered ? onDone : onClose}
      labelledBy="quiz-question"
      outerClass="z-50 bg-[#303c44]/70 p-4"
      closeLabel={answered ? reward : "取消"}
      className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-(--g-card) p-5"
    >
        <p className="text-center text-sm font-bold text-(--g-muted)">回答就能獲得獎勵，答錯也沒關係</p>
        <h2 id="quiz-question" className="mt-2 text-center tc-title text-xl leading-snug">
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
                className={`flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left text-base text-(--g-text) transition ${
                  !answered
                    ? "bg-white hover:bg-(--g-tint) active:scale-[0.98]"
                    : i === question.answer
                      ? "bg-white ring-3 ring-(--g-navy)"
                      : "bg-(--g-tint)"
                }`}
              >
                {option}
                {mark && <span className="shrink-0 text-sm">{mark}</span>}
              </button>
            );
          })}
        </div>
        {answered && (
          <div role="status" className="mt-4 rounded-xl bg-(--g-tint) p-3 text-center">
            <p className="text-lg font-extrabold text-(--g-text)">{correct ? "答對了！" : `正確答案是「${question.options[question.answer]}」`}</p>
            <p className="mt-1 text-sm leading-relaxed text-(--g-text)">{question.note}</p>
          </div>
        )}
        {answered && (
          <button
            autoFocus
            onClick={onDone}
            className="mt-4 w-full tc-btn py-3 text-base"
          >
            {reward}
          </button>
        )}
        {!answered && (
          <button onClick={onClose} className="mt-3 w-full text-sm font-bold text-(--g-muted) hover:text-(--g-text)">
            取消
          </button>
        )}
    </Dialog>
  );
}
