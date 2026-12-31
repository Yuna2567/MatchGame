"use client";

import { useEffect } from "react";
import { setEasy, useEasy } from "../lib/easy";

/** Puts the saved 長輩模式 on the whole page. */
export function EasyModeClass() {
  const easy = useEasy();
  useEffect(() => {
    document.documentElement.classList.toggle("easy", easy);
  }, [easy]);
  return null;
}

/** The switch, the same everywhere it appears. */
export function EasySwitch({ className = "", locked = false }: { className?: string; locked?: boolean }) {
  const easy = useEasy();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={easy}
      disabled={locked}
      onClick={() => setEasy(!easy)}
      className={`hd-press flex min-h-16 w-full items-center gap-3 rounded-[22px] px-4 py-3 text-left ${easy ? "bg-(--tc-pink-card)" : "bg-(--tc-cream-card)"} ${className}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] text-(--tc-blue)">長輩模式</span>
        <span className="mt-0.5 block text-sm leading-snug text-(--tc-text)/75">{locked ? "回到遊戲首頁就可以切換" : "字變大，關卡變簡單，時間也變長"}</span>
      </span>
      <span className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition ${easy ? "justify-end bg-(--tc-blue)" : "justify-start bg-(--tc-text)/30"} ${locked ? "opacity-40" : ""}`} aria-hidden="true">
        <span className="h-6 w-6 rounded-full bg-white" />
      </span>
    </button>
  );
}
