"use client";

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ShareDialog } from "./ShareDialog";
import { primaryBtn, secondaryBtn } from "./islandUi";
import { cardImage } from "../lib/cardImage";

const FILE_NAME = "慈濟島通關賀卡.png";

/** 分享 and 下載 under the 通關賀卡. The picture is made as the card opens, so both work at one tap. */
export function CardActions({ card, title, nick, places, date, text }: { title: string; card: RefObject<HTMLElement | null>; nick: string; places: string[]; date: string; text: string }) {
  const [picture, setPicture] = useState<{ file: File; src: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState(false);
  const list = places.join(",");

  useEffect(() => {
    let gone = false;
    (async () => {
      const blob = await cardImage(card.current!, { title, nick, places: list.split(","), date });
      // A data URL, since a long press can't save a blob one in some apps' browsers.
      const src = await new Promise<string>((done, fail) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.onerror = () => fail(reader.error);
        reader.readAsDataURL(blob);
      });
      if (!gone) setPicture({ file: new File([blob], FILE_NAME, { type: "image/png" }), src });
    })().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [card, title, nick, list, date]);

  const url = typeof window === "undefined" ? "" : `${window.location.origin}/`;
  const share = async () => {
    const data = picture && { files: [picture.file], text: `${text}\n${url}` };
    if (!data || !navigator.canShare?.(data)) return setMessage(true);
    try {
      await navigator.share(data);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setMessage(true);
    }
  };
  const download = () => {
    if (!picture) return;
    const a = document.createElement("a");
    const href = URL.createObjectURL(picture.file);
    a.href = href;
    a.download = FILE_NAME;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
    setSaved(true);
  };

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={download} disabled={!picture} className={`${secondaryBtn} disabled:opacity-50`}>
          下載賀卡
        </button>
        <button type="button" data-primary onClick={share} disabled={!picture && !failed} className={`${primaryBtn} disabled:opacity-50`}>
          分享賀卡
        </button>
      </div>
      {failed && <p className="mt-2 text-center text-sm">這個瀏覽器做不出圖片，可以先截圖留念。</p>}
      {saved && picture && (
        <div role="status" className="mt-3 text-center text-sm">
          <p>
            賀卡下載了。
            <span className="hidden pointer-coarse:inline">如果相簿裡找不到，長按下面這張圖也能存。</span>
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise */}
          <img src={picture.src} alt="通關賀卡圖片" className="mx-auto mt-2 hidden w-full max-w-64 rounded-2xl select-auto [-webkit-touch-callout:default] pointer-coarse:block" />
        </div>
      )}
      {message &&
        createPortal(<ShareDialog title="分享賀卡" note="圖片請先按「下載賀卡」，再和這段話一起傳給朋友" text={text} url={url} onClose={() => setMessage(false)} />, document.body)}
    </>
  );
}
