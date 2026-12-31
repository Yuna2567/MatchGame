"use client";

import Link from "next/link";
import { Dialog } from "./GameChrome";
import { ShareButton } from "./ShareDialog";
import { STAGES, cardProgress, readCard, readStamps, type StampId } from "../lib/island";

/** A drawn asterisk sparkle (as on the 懶人包 sheets). */
function Asterisk({ className }: { className: string }) {
  return (
    <svg viewBox="-10 -10 20 20" className={className} aria-hidden="true">
      <path d="M0.4 -8.8L-0.3 8.6M-8.6 0.6L8.8 -0.4M-6.2 -5.9L6.4 6.1M-5.8 6.3L6.1 -6" stroke="var(--tc-coral)" strokeWidth={2.1} strokeLinecap="round" fill="none" />
    </svg>
  );
}

/**
 * Shown the moment a game's island goal is reached (the stamp is already
 * saved). The game pauses while it is open; the player can keep playing or
 * go back to the island.
 */
export default function StampPopup({ id, onContinue }: { id: StampId; onContinue: () => void }) {
  const stage = STAGES.find((s) => s.id === id)!;
  return (
    <Dialog
      onClose={onContinue}
      label="過關了"
      closeLabel="繼續玩"
      outerClass="hd-font z-[60] bg-[#303c44]/30 p-5"
      className="hd-sheet stamp-pop w-full max-w-xs px-5 pt-6 pb-5 text-center text-(--hd-text)"
    >
        <Asterisk className="absolute top-5 left-6 h-4 w-4" />
        <Asterisk className="absolute top-10 left-11 h-2.5 w-2.5" />
        <Asterisk className="absolute top-6 right-16 h-3 w-3" />
        <p className="hd-pill text-[24px]">過關了！</p>
        <div className="stamp-slam mx-auto mt-7 w-fit rounded-full shadow-[0_0_0_12px_var(--tc-pink-card)]">
          <div className="hd-stamp mx-auto flex h-28 w-28 rotate-[-8deg] items-center justify-center text-center text-xl leading-tight">
            {stage.place}
            <br />
            過關
          </div>
        </div>
        <p className="hd-hand mt-6 text-[21px] text-(--tc-coral)">蓋到「{stage.place}」的章了</p>
        <p className="mt-1 text-[15px] text-(--hd-navy)">
          獎勵 <span className="hd-mark">{stage.reward}</span> 已經可以穿戴
        </p>
        <p className="mt-1 text-[15px] text-(--hd-navy)">{cardProgress(readStamps(), readCard())}</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={onContinue} className="hd-btn min-h-12 py-2.5 text-lg">
            繼續玩
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <ShareButton path={`/${id}`} className="hd-btn-2 min-h-12 py-2.5 text-[16px]" text={`我在慈濟島通過「${stage.game}」了，蓋到「${stage.place}」的章！換你來玩玩看～`} />
            <Link href="/" className="hd-btn-2 block min-h-12 py-2.5 text-[16px]">
              回慈濟島
            </Link>
          </div>
        </div>
    </Dialog>
  );
}
