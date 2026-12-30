"use client";

import { useState } from "react";
import { deleteEntry, type BoardData } from "../lib/entries";
import RankBadge from "./RankBadge";

export default function LeaderboardModal({
  board,
  onDeleted,
  onShowPrivacy,
  onClose,
}: {
  board: BoardData | null;
  onDeleted: () => void;
  onShowPrivacy: () => void;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");

  async function handleDelete() {
    if (!window.confirm("確定刪除您的姓名、Email 和成績嗎？刪除後會退出排行榜，並失去實體獎勵資格。")) return;
    try {
      await deleteEntry();
      setMessage("已刪除您的資料。");
      onDeleted();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "連線失敗，請稍後再試");
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#303c44]/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-(--g-card) p-5 text-center"
      >
        <h2 id="board-title" className="tc-title text-2xl">
          排行榜
        </h2>
        {!board?.open ? (
          <p className="mt-4 text-sm text-(--g-text)">排行榜尚未開放，敬請期待。</p>
        ) : (
          <>
            {board.mine && (
              <p className="mt-2 rounded-xl bg-(--g-tint) p-2.5 text-sm font-bold text-(--g-text)">
                您目前第 {board.mine.place} 名，破 {board.mine.cleared} 關
              </p>
            )}
            {board.entries.length === 0 ? (
              <p className="mt-4 text-sm text-(--g-text)">還沒有人上榜。破關後留下資料，就能成為第一位！</p>
            ) : (
              <table className="mt-3 w-full text-sm text-(--g-text)">
                <thead>
                  <tr className="border-b border-(--g-line)">
                    <th scope="col" className="py-2">名次</th>
                    <th scope="col">姓名</th>
                    <th scope="col">等級</th>
                    <th scope="col">破關</th>
                    <th scope="col">分數</th>
                  </tr>
                </thead>
                <tbody>
                  {board.entries.map((row) => (
                    <tr key={row.place} className={`border-b border-(--g-line) ${row.mine ? "bg-(--g-tint) font-bold" : ""}`}>
                      <td className="py-2">{row.place}</td>
                      <td>
                        {row.name}
                        {row.mine && "（您）"}
                      </td>
                      <td>{row.cleared >= 5 ? <RankBadge cleared={row.cleared} /> : "—"}</td>
                      <td>{row.cleared}</td>
                      <td>{row.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
        {message && <p role="status" className="mt-3 text-sm font-bold text-(--g-text)">{message}</p>}
        <button
          onClick={onClose}
          className="mt-4 w-full tc-btn py-2.5"
        >
          關閉
        </button>
        <div className="mt-3 flex justify-center gap-5 text-sm font-bold text-(--g-text)">
          <button onClick={onShowPrivacy} className="underline underline-offset-4">個資與活動說明</button>
          {board?.mine && (
            <button onClick={handleDelete} className="underline underline-offset-4">刪除我的資料</button>
          )}
        </div>
      </div>
    </div>
  );
}
