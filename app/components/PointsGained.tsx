"use client";

import { useEffect, useState } from "react";

/** "+N 福氣點" on a game's end screen. Nothing when no points were earned. */
export function PointsGained({ n, className = "" }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <p
      className={`hd-font hd-chip bubble-pop mx-auto mt-3 flex w-fit flex-wrap items-center justify-center gap-x-1.5 py-1 pr-3.5 pl-1.5 text-sm text-(--hd-coral-text) tabular-nums ${className}`}
      role="status"
    >
      <span
        className="hd-coin flex h-4.5 w-4.5 shrink-0 items-center justify-center text-[9px] leading-none font-bold"
        aria-hidden="true"
      >
        福
      </span>
      +{n} 福氣點
      <span className="text-xs text-(--hd-text)/70">可以在「換衣服」換新衣</span>
    </p>
  );
}

/** A short "+N 福氣點" note near the top, for points earned when leaving a round early. Give it a new key each time. */
export function PointsToast({ n }: { n: number }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setShown(false), 2400);
    return () => clearTimeout(id);
  }, []);
  if (!shown || n <= 0) return null;
  return (
    <div className="hd-font pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4" role="status">
      <span className="hd-chip bubble-pop flex items-center gap-1.5 py-2 pr-4 pl-2 text-sm text-(--hd-coral-text) tabular-nums">
        <span
          className="hd-coin flex h-4.5 w-4.5 shrink-0 items-center justify-center text-[9px] leading-none font-bold"
          aria-hidden="true"
        >
          福
        </span>
        這局拿到 +{n} 福氣點
      </span>
    </div>
  );
}
