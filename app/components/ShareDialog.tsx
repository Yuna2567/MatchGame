"use client";

import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "./GameChrome";

/** The message going out, with the phone's own share menu if it has one, and a copy button. */
export function ShareDialog({ title, note, text, url, children, onClose }: { title: string; note?: string; text: string; url: string; children?: ReactNode; onClose: () => void }) {
  const message = `${text}\n${url}`;
  /** The message that was copied, so a changed one can be copied again. */
  const [copied, setCopied] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const canShare = typeof navigator.share === "function";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(message);
      setManual(false);
    } catch {
      setManual(true);
    }
  }
  async function handleShare() {
    try {
      await navigator.share({ text, url });
    } catch (e) {
      // Closing the share sheet also rejects; only real failures fall back.
      if (!(e instanceof DOMException && e.name === "AbortError")) await handleCopy();
    }
  }

  return (
    <Dialog onClose={onClose} labelledBy="share-title" outerClass="z-[70] bg-[#303c44]/50 p-6" className="max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-(--g-card) p-5 text-center">
      <h2 id="share-title" className="tc-title text-2xl">
        {title}
      </h2>
      {note && <p className="mt-1 text-sm text-(--g-text)">{note}</p>}
      {children}
      <p className="mt-3 rounded-xl bg-(--g-tint) p-3 text-left text-sm leading-relaxed break-words text-(--g-text)">{text}</p>
      {canShare && (
        <button type="button" onClick={handleShare} className="tc-btn mt-4 w-full py-3 text-base">
          選擇 App 分享
        </button>
      )}
      <button type="button" onClick={handleCopy} className={`w-full py-3 text-base ${canShare ? "tc-btn-3 mt-2" : "tc-btn mt-4"}`}>
        {copied === message ? "已複製，貼給朋友吧" : "複製訊息和連結"}
      </button>
      {manual && (
        <textarea
          readOnly
          rows={4}
          value={message}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="無法自動複製，請長按選取文字"
          className="mt-2 w-full rounded-lg border border-(--g-line) p-2 text-sm text-(--g-text) select-text"
        />
      )}
      <button type="button" onClick={onClose} className="mt-3 min-h-10 px-4 text-sm font-bold text-(--g-muted) hover:text-(--g-text)">
        關閉
      </button>
    </Dialog>
  );
}

/** 分享給朋友: opens the message for one game. `path` is the page the friend lands on. */
export function ShareButton({ text, path, title = "分享給朋友", className }: { text: string; path: string; title?: string; className: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  /** On top of everything, but inside the game's own colour mode. */
  const [host, setHost] = useState<Element | null>(null);
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => {
          setHost(button.current?.closest("[data-color-mode]") ?? document.body);
          setOpen(true);
        }}
        className={className}
      >
        分享給朋友
      </button>
      {open && host && createPortal(<ShareDialog title={title} text={text} url={`${window.location.origin}${path}`} onClose={() => setOpen(false)} />, host)}
    </>
  );
}
