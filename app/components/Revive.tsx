"use client";

// Coming back after a round ends: watch a short video or answer a question
// (a wrong answer counts too), and the same round goes on.

import { useEffect, useState } from "react";
import { Dialog } from "./GameChrome";
import QuizModal from "./QuizModal";
import { readPref, writePref } from "../lib/prefs";
import { QUESTIONS } from "../lib/questions";
import { VIDEO_IDS } from "../lib/videos";

export type RewardMethod = "video" | "quiz";

/** Which question comes next; every game takes them from the same list in turn. */
export const QUESTION_KEY = "matchgame:next-question";

/** Seconds added to a timed round by coming back. */
export const REVIVE_SECONDS = 20;
/** Seconds of video before it can be skipped. */
const VIDEO_SECONDS = 10;

export function RewardButtons({ onChoose }: { onChoose: (method: RewardMethod) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {([["video", "看影片"], ["quiz", "回答問題"]] as const).map(([method, label]) => (
        <button
          key={method}
          onClick={() => onChoose(method)}
          className="tc-btn-2 py-3 text-base"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function RewardedVideoModal({
  message,
  waitSeconds,
  onComplete,
  onClose,
}: {
  message: string;
  waitSeconds: number;
  onComplete: () => void;
  onClose: () => void;
}) {
  // Picked once when the modal opens (not on every re-render from the countdown).
  const [videoId] = useState(() => VIDEO_IDS[Math.floor(Math.random() * VIDEO_IDS.length)]);
  const [secondsLeft, setSecondsLeft] = useState(waitSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const canSkip = secondsLeft <= 0;

  return (
    <Dialog
      onClose={onClose}
      backdropClose={false}
      label="獎勵影片"
      outerClass="z-50 bg-[#303c44]/70 p-4"
      closeLabel="取消"
      className="w-full max-w-xs rounded-[28px] bg-(--g-card) p-4 pt-12 text-center"
    >
        <p className="mb-2 text-sm text-(--g-text)">{message}</p>
        <div className="mx-auto aspect-[9/16] w-full max-w-[220px] overflow-hidden rounded-xl bg-black">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1`}
            title="獎勵影片"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <button
          onClick={() => canSkip && onComplete()}
          disabled={!canSkip}
          className="tc-btn mt-4 w-full py-2.5 text-sm"
        >
          {canSkip ? "跳過並領取獎勵" : `請稍候 ${secondsLeft} 秒…`}
        </button>
        <button onClick={onClose} className="mt-2 w-full text-xs text-(--g-muted) hover:text-(--g-text)">
          取消
        </button>
    </Dialog>
  );
}

/** For the end screen of a game: 復活 by video or question, then onRevive carries the round on. */
export function ReviveBox({ what, onRevive }: { /** What coming back gives, e.g. 再玩 20 秒. */ what: string; onRevive: () => void }) {
  const [method, setMethod] = useState<RewardMethod | null>(null);
  const [question, setQuestion] = useState(0);
  const choose = (next: RewardMethod) => {
    if (next === "quiz") setQuestion((Number(readPref(QUESTION_KEY)) || 0) % QUESTIONS.length);
    setMethod(next);
  };
  const close = () => setMethod(null);
  return (
    <div className="mt-4 w-full rounded-[20px] bg-white p-3 text-center" data-revive>
      <p className="mb-2 text-sm text-(--g-text)">復活，{what}</p>
      <RewardButtons onChoose={choose} />
      {method === "quiz" && (
        <QuizModal
          question={QUESTIONS[question]}
          reward="復活，繼續玩"
          onDone={() => {
            writePref(QUESTION_KEY, String((question + 1) % QUESTIONS.length));
            onRevive();
          }}
          onClose={close}
        />
      )}
      {method === "video" && <RewardedVideoModal message="看完影片，復活繼續玩！" waitSeconds={VIDEO_SECONDS} onComplete={onRevive} onClose={close} />}
    </div>
  );
}
