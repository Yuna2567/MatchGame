"use client";

import { useState, type FormEvent } from "react";
import { CONSENT_VERSION } from "../lib/campaign";
import { register, type BoardData } from "../lib/entries";

const INPUT_CLASS =
  "mt-1 w-full rounded-xl border border-(--g-muted) bg-white px-3 py-2.5 text-base text-(--g-ink) select-text focus:outline-3 focus:outline-(--g-navy)";

export default function RegisterModal({
  cleared,
  score,
  onRegistered,
  onShowPrivacy,
  onClose,
}: {
  cleared: number;
  score: number;
  onRegistered: (board: BoardData) => void;
  onShowPrivacy: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      onRegistered(await register({ name, email, consentVersion: CONSENT_VERSION, cleared, score }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "連線失敗，請稍後再試");
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#303c44]/50 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-title"
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-(--g-card) p-5 text-left"
      >
        <h2 id="register-title" className="text-center tc-title text-2xl">
          留下資料，登上排行榜
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-(--g-text)">
          登錄後才能列入排名，並取得實體獎勵的資格。不留資料也可以繼續玩。
        </p>
        <label className="mt-4 block text-sm font-bold text-(--g-text)">
          姓名
          <input required maxLength={50} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="mt-3 block text-sm font-bold text-(--g-text)">
          Email
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <button type="button" onClick={onShowPrivacy} className="mt-4 text-sm font-bold text-(--g-navy) underline underline-offset-4">
          閱讀個資與活動說明
        </button>
        <label className="mt-2 flex items-start gap-2.5 text-sm leading-relaxed text-(--g-text)">
          <input
            required
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-(--g-navy)"
          />
          我已閱讀並同意上述說明。我已滿 18 歲，或已取得法定代理人同意。
        </label>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-(--g-tint) p-2.5 text-sm font-bold text-(--g-ink)">
            無法送出：{error}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="mt-4 w-full tc-btn py-3 text-base disabled:opacity-60"
        >
          {sending ? "送出中…" : "同意並送出"}
        </button>
        <button type="button" onClick={onClose} className="mt-2 w-full py-2 text-sm font-bold text-(--g-text) hover:text-(--g-text)">
          先不要，繼續玩
        </button>
      </form>
    </div>
  );
}
