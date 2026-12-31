"use client";

import { useEffect, useState } from "react";
import { Avatar } from "./Avatar";
import { Dialog } from "./GameChrome";
import { TrophyIcon } from "./uiIcons";
import { bestKey, readBest, syncGameBoard, type IslandBoard } from "../lib/board";
import { useEasy } from "../lib/easy";
import { STAGES, type StampId } from "../lib/island";
import { writePref } from "../lib/prefs";

export type BoardState = IslandBoard | "error" | null;
export const scoreUnit = (game: StampId) => (game === "bamboo" ? "元" : "分");

/** The rows of a 排行榜, for the island and for every game. */
export function BoardRows({ board, unit, empty }: { board: BoardState; unit: string; empty: string }) {
  if (board === null) return <p className="py-8 text-center text-sm text-(--hd-text)/75" role="status">讀取中</p>;
  if (board === "error") return <p className="py-8 text-center text-sm text-(--hd-text)/75" role="alert">現在連不上排行榜，等一下再打開看看。</p>;
  if (board.rows.length === 0) return <p className="py-8 text-center text-sm text-(--hd-text)/75">{empty}</p>;
  return (
    <ol className="mt-3 space-y-1.5 text-left">
      {board.rows.map((r) => (
        <li key={r.place} className={`flex items-center gap-2.5 py-1.5 pr-4 pl-2.5 ${r.mine ? "hd-note" : "hd-card"}`}>
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] tabular-nums ${r.place <= 3 ? "bg-(--tc-coral) text-white" : "text-(--hd-navy)"}`}
          >
            {r.place}
          </span>
          <svg viewBox="-22 -72 44 46" className="h-10 w-10 shrink-0" aria-hidden="true">
            <Avatar look={r.look} />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[16px] text-(--hd-navy)">
            {r.nick}
            {r.mine && <span className="ml-1 text-xs text-(--hd-coral-text)">你</span>}
          </span>
          <span className="shrink-0 text-[15px] text-(--hd-navy) tabular-nums">
            {r.points} {unit}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** One game's 排行榜, over that game's start or result screen. */
export function GameBoardModal({ game, onClose }: { game: StampId; onClose: () => void }) {
  const easy = useEasy();
  const [board, setBoard] = useState<BoardState>(null);
  useEffect(() => {
    let gone = false;
    syncGameBoard(game, easy)
      .then((b) => !gone && setBoard(b))
      .catch(() => !gone && setBoard("error"));
    return () => {
      gone = true;
    };
  }, [game, easy]);
  const mine = board && board !== "error" ? board.mine : null;
  return (
    <Dialog
      onClose={onClose}
      labelledBy="game-board-title"
      outerClass="z-[60] bg-[#303c44]/50 p-4"
      className="hd-font max-h-[88dvh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-white p-5 text-center"
    >
      <h2 id="game-board-title" className="tc-title px-10 text-2xl">
        {STAGES.find((s) => s.id === game)!.game}排行榜
      </h2>
      {easy && <p className="mt-1 text-sm text-(--hd-text)/75">長輩模式</p>}
      {mine && mine.points > 0 && (
        <p className="hd-note mt-3 px-4 py-2.5 text-[16px] text-(--hd-navy) tabular-nums">
          你目前第 {mine.place} 名，最高 {mine.points} {scoreUnit(game)}
        </p>
      )}
      <BoardRows board={board} unit={scoreUnit(game)} empty="還沒有人上榜，玩一局就是第一名。" />
      <button type="button" onClick={onClose} className="tc-btn mt-4 min-h-12 w-full py-2.5">
        關閉
      </button>
    </Dialog>
  );
}

/** 「排行榜」 on a game's start screen. */
export function RankButton({ game, className = "" }: { game: StampId; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`tc-btn-2 mt-3 min-h-12 w-full gap-2 py-2.5 text-base ${className}`}>
        <TrophyIcon className="h-5 w-5" />
        排行榜
      </button>
      {open && <GameBoardModal game={game} onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * On a result screen: the place on this game's board, and the way to open it.
 * Only a score that matches or beats this browser's best is sent.
 */
export function GameRank({ game, score, easy }: { game: StampId; score: number; easy: boolean }) {
  const [place, setPlace] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (score <= 0 || score < readBest(game, easy)) return;
    let gone = false;
    writePref(bestKey(game, easy), String(score));
    syncGameBoard(game, easy)
      .then((b) => !gone && setPlace(b.mine?.place ?? null))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [game, score, easy]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="tc-btn-3 mx-auto mt-3 flex min-h-11 items-center justify-center gap-2 px-5 text-base whitespace-nowrap">
        <TrophyIcon className="h-5 w-5" />
        {place ? `第 ${place} 名，看排行榜` : "看排行榜"}
      </button>
      {open && <GameBoardModal game={game} onClose={() => setOpen(false)} />}
    </>
  );
}
