"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./GameChrome";
import { accentOf, type Presence } from "./OtherPlayers";
import { CHAT_MAX, chatProblem, tidyChat } from "../lib/names";
import { GREETING_GROUPS, SAY_MS } from "../lib/presence";

/** How far the phone's keyboard covers the bottom of the page. */
function useKeyboardLift(on: boolean) {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const measure = () => {
      const covered = window.innerHeight - view.height - view.offsetTop;
      setLift(covered > 80 && view.scale < 1.05 ? Math.round(covered) : 0);
    };
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
      setLift(0);
    };
  }, [on]);
  return lift;
}

/**
 * 島上聊天, bottom left. A button until the player joins; then a small window
 * with what people on the same island say from that moment on.
 */
export function ChatBox({ friends, nick, hidden, easy }: { friends: Presence; nick: string; hidden: boolean; easy: boolean }) {
  const { chat, others, quiet, toggleQuiet, canType, total, online, room, wave, openChat, foldChat, leaveChat } = friends;
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [tab, setTab] = useState<"log" | "words" | "people">("log");
  /** A short rest after each line, so nobody floods the island. */
  const [resting, setResting] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const showing = chat.open && !hidden;
  const lift = useKeyboardLift(showing);
  const lines = chat.lines.filter((l) => l.mine || !quiet.includes(l.who));

  useEffect(() => {
    if (!resting) return;
    const id = setTimeout(() => {
      setResting(false);
      setProblem(null);
    }, SAY_MS);
    return () => clearTimeout(id);
  }, [resting]);
  // Keep the newest line in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [lines.length, showing, tab, lift]);

  if (hidden || !nick) return null;

  const speak = (line: string) => {
    if (resting) return setProblem("等一下再說下一句");
    wave(line);
    setResting(true);
    setProblem(null);
    setTab("log");
  };
  const send = () => {
    const line = tidyChat(text);
    const wrong = chatProblem(line);
    if (wrong) return setProblem(wrong);
    speak(line);
    if (!resting) setText("");
  };

  if (!chat.open) {
    return (
      <button
        type="button"
        onClick={openChat}
        aria-label={chat.joined ? `打開聊天${chat.unread ? `，${chat.unread} 句沒看` : ""}` : "參加聊天"}
        className={`hd-font hd-press fixed left-3 z-20 flex min-h-14 items-center gap-1.5 rounded-full border-4 border-white bg-(--tc-blue) px-3.5 text-[16px] whitespace-nowrap text-white shadow-[0_4px_14px_rgb(48_60_68/0.3)] lg:bottom-[76px] lg:left-5 lg:min-h-12 lg:px-4 ${
          easy ? "bottom-[calc(11.2rem+env(safe-area-inset-bottom))] text-[20px]" : "bottom-[calc(6.2rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <span className="lg:hidden">聊天</span>
        <span className="hidden lg:inline">{chat.joined ? "聊天" : "參加聊天"}</span>
        {chat.unread > 0 && (
          <span className="absolute -top-2 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-(--hd-coral-text) px-1.5 text-[13px] tabular-nums">{Math.min(chat.unread, 99)}</span>
        )}
      </button>
    );
  }

  const tabBtn = (id: "words" | "people", label: string) => (
    <button
      type="button"
      aria-pressed={tab === id}
      onClick={() => setTab(tab === id ? "log" : id)}
      className={`min-h-9 rounded-full px-3 text-[13px] text-(--hd-navy) transition duration-150 active:scale-95 ${tab === id ? "bg-(--tc-yellow)" : "bg-(--tc-cream-card)"}`}
    >
      {label}
    </button>
  );

  return (
    <section
      aria-label="島上聊天"
      style={lift ? { bottom: lift + 8 } : undefined}
      className="hd-paper hd-font bubble-pop fixed inset-x-2.5 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md origin-bottom-left flex-col p-3 lg:inset-x-auto lg:bottom-[76px] lg:left-5 lg:w-[330px]"
    >
      <div className="flex items-start justify-between pl-1.5">
        <h2 className="text-[17px] leading-snug text-(--hd-navy)">
          島上聊天
          <span className="block text-xs text-(--hd-text)/70 tabular-nums">
            {!online ? "連不上其他朋友" : `${room > 0 ? `${room} 號島・` : ""}${total > 0 ? `還有 ${total} 位朋友` : "目前只有你"}`}
          </span>
        </h2>
        <button type="button" onClick={foldChat} aria-label="收起聊天" className="-mt-1 -mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-(--tc-blue) hover:bg-(--tc-cream-card) active:scale-95">
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <div ref={logRef} className={`mt-2 overflow-y-auto overscroll-contain rounded-2xl bg-(--tc-cream-card) px-3 py-2.5 ${lift ? "h-24" : "h-[min(26dvh,190px)]"}`}>
        {tab === "log" && (
          <div role="log" aria-label="大家說的話" className="space-y-1.5">
            {lines.length === 0 && <p className="text-[13.5px] leading-relaxed text-(--hd-text)/75">從現在開始，島上的人說的話會出現在這裡。</p>}
            {lines.map((l) => (
              <p key={l.key} className={`leading-snug break-words text-(--hd-text) ${easy ? "text-[19px]" : "text-[15px]"}`}>
                <span className="mr-1.5" style={{ color: l.mine ? "var(--hd-coral-text)" : accentOf(l.who) }}>
                  {l.mine ? "你" : l.nick}
                </span>
                {l.text}
              </p>
            ))}
          </div>
        )}
        {tab === "words" &&
          GREETING_GROUPS.map((group) => (
            <div key={group.name} className="pb-2">
              <p className="pb-1 text-xs text-(--hd-coral-text)">{group.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((g) => (
                  <button key={g} type="button" onClick={() => speak(g)} className="min-h-10 rounded-full bg-white px-3 text-sm text-(--hd-navy) active:scale-95">
                    {g}
                  </button>
                ))}
              </div>
            </div>
          ))}
        {tab === "people" &&
          (others.length === 0 ? (
            <p className="text-[13.5px] text-(--hd-text)/75">現在島上沒有其他人。</p>
          ) : (
            <ul className="space-y-1.5">
              {others.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 text-[15px]">
                  <span className="min-w-0 truncate" style={{ color: accentOf(o.id) }}>
                    {o.nick}
                  </span>
                  <button type="button" aria-pressed={quiet.includes(o.id)} aria-label={quiet.includes(o.id) ? `再看「${o.nick}」說的話` : `不看「${o.nick}」說的話`} onClick={() => toggleQuiet(o.id)} className="min-h-9 shrink-0 rounded-full bg-white px-3 text-xs text-(--hd-navy) active:scale-95">
                    {quiet.includes(o.id) ? "再看這個人說話" : "不看這個人說話"}
                  </button>
                </li>
              ))}
            </ul>
          ))}
      </div>

      {canType && (
        <form
          className="mt-2 flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setProblem(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !e.nativeEvent.isComposing) foldChat();
            }}
            placeholder={`說句話，最多 ${CHAT_MAX} 個字`}
            aria-label="自己打字說句話"
            autoComplete="off"
            enterKeyHint="send"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-(--tc-cream-card) px-4 text-[16px] text-(--hd-navy) outline-none focus-visible:ring-2 focus-visible:ring-(--tc-blue)"
          />
          <button type="submit" className="hd-btn min-h-11 shrink-0 px-4 text-[15px]">
            說
          </button>
        </form>
      )}
      <p role="status" className={`mt-1.5 px-1.5 text-xs ${problem ? "text-(--hd-coral-text)" : "text-(--hd-text)/75"}`}>
        {problem ?? "有參加聊天的人看得到，請不要說個人資料。"}
      </p>
      <div className="mt-1.5 flex items-center gap-1.5">
        {tabBtn("words", "常用的話")}
        {tabBtn("people", "島上的人")}
        <button type="button" onClick={leaveChat} className="ml-auto min-h-9 px-2 text-[13px] text-(--hd-text)/75 underline underline-offset-4">
          離開聊天
        </button>
      </div>
    </section>
  );
}
