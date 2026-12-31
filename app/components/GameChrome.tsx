"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { Kbd, focusedControl, ignoreGameKey } from "./KeyHint";
import { EyeIcon, SpeakerOffIcon, SpeakerOnIcon } from "./uiIcons";

/**
 * The frame every mini-game shares, so all six behave the same way:
 *
 *   ┌────────────────────────────────────────────┐
 *   │ [← 回慈濟島] / [❚❚ 暫停]   title / score   [?] [眼] [喇叭] │
 *   └────────────────────────────────────────────┘
 *
 * - Top-left is always the way out: 「← 回慈濟島」 on start and result
 *   screens, 「❚❚ 暫停」 during a round. Pausing never loses anything; the
 *   pause sheet holds the exits (重新開始 / 回遊戲首頁 / 回慈濟島).
 * - Top-right holds the secondary icons in one order: any game extras, then
 *   色弱色盲模式, then sound (always last).
 * - Every tap target is 44px tall.
 */

export function BackArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1.6" />
      <rect x="14" y="5" width="4" height="14" rx="1.6" />
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** Enter presses the screen's main button (marked data-enter: 開始遊戲, 再玩一次). */
export function useMainEnter() {
  const main = useRef<{ el: HTMLElement | null; since: number }>({ el: null, since: 0 });
  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-enter]") ?? null;
    if (el !== main.current.el) main.current = { el, since: performance.now() };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.defaultPrevented || ignoreGameKey(e) || focusedControl(e)) return;
      const { el, since } = main.current;
      // Not in the first moment, so an Enter meant for the round doesn't skip the result.
      if (!el?.isConnected || performance.now() - since < 600) return;
      e.preventDefault();
      el.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/**
 * One column for every game screen: the bar on top, the screen below it,
 * centred in the space left. Phones get a narrow column; `width` widens it on
 * a computer. Safe-area insets keep the bar clear of notches and home bars.
 */
export function GamePage({
  bar,
  sub,
  children,
  width = "lg:max-w-5xl",
  className = "",
}: {
  bar: ReactNode;
  /** A line under the bar, e.g. the time left. */
  sub?: ReactNode;
  children: ReactNode;
  width?: string;
  className?: string;
}) {
  useMainEnter();
  return (
    <div
      className={`mx-auto flex min-h-dvh w-full max-w-md flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pt-6 lg:pb-8 ${width}`}
    >
      {bar}
      {sub && <div className="mt-2.5">{sub}</div>}
      <main className={`flex flex-1 flex-col justify-center pt-3 lg:pt-5 ${className}`}>{children}</main>
    </div>
  );
}

/** The top bar: left slot, centred middle, right slot. */
export function GameBar({ left, center, right, className = "" }: { left: ReactNode; center?: ReactNode; right: ReactNode; className?: string }) {
  return (
    <header className={`grid min-h-11 w-full grid-cols-[1fr_auto_1fr] items-center gap-2 ${className}`}>
      <div className="flex min-w-0 justify-self-start">{left}</div>
      <div className="flex min-w-0 justify-center text-center">{center}</div>
      <div className="flex items-center gap-2 justify-self-end">{right}</div>
    </header>
  );
}

const PILL = "tc-btn-2 h-11 shrink-0 gap-1.5 px-4 text-sm";

/** Top-left on start and result screens. */
export function BackToIsland() {
  return (
    <Link href="/" className={PILL} aria-label="回慈濟島">
      <BackArrowIcon className="h-4.5 w-4.5" />
      <span aria-hidden="true">回慈濟島</span>
    </Link>
  );
}

/** Top-left during a round. */
export function PauseButton({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={PILL} aria-label="暫停" aria-keyshortcuts="Escape">
      <PauseIcon className="h-4 w-4" />
      <span aria-hidden="true">暫停</span>
      <Kbd className="ml-0.5">Esc</Kbd>
    </button>
  );
}

/** A round blue icon button for the right side of the bar. */
export function BarIcon({ label, onClick, children, ...rest }: { label: string; onClick: () => void; children: ReactNode; "data-tour"?: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} data-tour={rest["data-tour"]} className={`tc-ico h-11 w-11 ${rest.className ?? ""}`}>
      {children}
    </button>
  );
}

/** Right side of the bar: extras, then 色弱色盲模式, then sound. */
export function BarIcons({
  muted,
  onToggleMute,
  onColorMode,
  extra,
  colorTour,
}: {
  muted: boolean;
  onToggleMute: () => void;
  onColorMode: () => void;
  extra?: ReactNode;
  /** Extra classes for the colour button (the 對對碰 tutorial lifts it). */
  colorTour?: string;
}) {
  return (
    <>
      {extra}
      <BarIcon label="色弱色盲模式" onClick={onColorMode} data-tour="display" className={colorTour}>
        <EyeIcon className="h-5 w-5" />
      </BarIcon>
      <BarIcon label={muted ? "開啟音效" : "關閉音效"} onClick={onToggleMute}>
        {muted ? <SpeakerOffIcon className="h-5 w-5" /> : <SpeakerOnIcon className="h-5 w-5" />}
      </BarIcon>
    </>
  );
}

/** The score in the middle of the bar during a round: big number, unit, an optional small line. */
export function BarScore({ value, unit, sub, label }: { value: ReactNode; unit: string; sub?: ReactNode; label: string }) {
  return (
    <p className="leading-tight whitespace-nowrap" aria-label={label}>
      <b className="tc-num text-2xl font-normal lg:text-3xl">{value}</b> <span className="text-sm opacity-75">{unit}</span>
      {sub && (
        <>
          <br />
          <span className="text-xs opacity-75">{sub}</span>
        </>
      )}
    </p>
  );
}

/**
 * Time left, right under the bar in every timed game: the track, then 「N 秒」.
 * `track` lets a game keep its own themed bar; it gets the fill share and
 * whether time is running low (10 s or less).
 */
export function TimeBar({
  msLeft,
  total,
  track,
}: {
  msLeft: number;
  total: number;
  track?: (share: number, low: boolean) => ReactNode;
}) {
  const seconds = Math.ceil(msLeft / 1000);
  const share = Math.max(0, Math.min(1, msLeft / total));
  const low = seconds <= 10;
  return (
    <div className="flex items-center gap-2" role="timer" aria-label={`剩下 ${seconds} 秒`}>
      {track ? (
        track(share, low)
      ) : (
        <div className="tc-track h-3.5 flex-1 overflow-hidden">
          <div className={`h-full rounded-full ${low ? "bg-(--g-coral-dark)" : "bg-(--g-blue)"}`} style={{ width: `${share * 100}%` }} />
        </div>
      )}
      <span className="tc-num w-12 shrink-0 text-right text-sm" aria-hidden="true">
        {seconds} 秒
      </span>
    </div>
  );
}

// ------------------------------------------------------------------ dialogs

// Open dialogs, newest last: only the top one answers Esc and keeps focus.
const stack: symbol[] = [];

/**
 * Shared dialog behaviour: focus moves into the dialog when it opens and back
 * to where it was when it closes, Tab stays inside, Esc closes the top one.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose?: () => void, extraKeys: string[] = []) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const keys = extraKeys.join(",");
  useEffect(() => {
    const me = Symbol("dialog");
    stack.push(me);
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const focusables = () =>
      box
        ? [...box.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
            (el) => el.offsetParent !== null || el === document.activeElement
          )
        : [];
    const first = box?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables().find((el) => !el.hasAttribute("data-close")) ?? box;
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === "Escape" || (keys && keys.split(",").includes(e.key) && !(e.target as HTMLElement)?.closest?.("input, textarea"))) {
        if (!closeRef.current) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !box) return;
      const list = focusables();
      if (list.length === 0) return;
      const i = list.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && (i <= 0)) {
        e.preventDefault();
        list[list.length - 1].focus();
      } else if (!e.shiftKey && (i === list.length - 1 || i < 0)) {
        e.preventDefault();
        list[0].focus();
      }
    };
    // Capture, so a game's own Esc / P handler never sees a key meant for the dialog.
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      const at = stack.indexOf(me);
      if (at >= 0) stack.splice(at, 1);
      if (before && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [ref, keys]);
}

/** The × in a dialog's top-right corner. */
export function CloseButton({ onClick, label = "關閉" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-close
      aria-label={label}
      title={label}
      className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full text-(--tc-blue) transition hover:bg-(--tc-pink-card) focus-visible:outline-3 focus-visible:outline-(--tc-yellow) active:scale-95"
    >
      <CloseIcon className="h-5 w-5" />
    </button>
  );
}

/**
 * The pause sheet, the same in every game. Opening it is the only way out of a
 * round, so leaving is always two deliberate taps and never an accident.
 */
export function PauseSheet({
  onResume,
  onRestart,
  onHome,
  onIsland,
  note,
}: {
  onResume: () => void;
  onRestart?: () => void;
  /** Back to this game's start screen. */
  onHome: () => void;
  /** Runs before going to the island (e.g. to keep the points earned so far). */
  onIsland?: () => void;
  note?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const titleId = useId();
  useDialog(ref, onResume, ["p", "P"]);
  return (
    <div className="ui-fade fixed inset-0 z-50 flex items-center justify-center bg-[#303c44]/40 p-5" onClick={onResume}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs rounded-[28px] bg-(--tc-cream-card) px-5 pt-6 pb-5 text-center text-(--tc-blue) outline-none"
      >
        <CloseButton onClick={onResume} label="繼續玩" />
        <h2 id={titleId} className="tc-title text-3xl">
          暫停中
        </h2>
        {note && <p className="mt-2 text-sm text-(--g-muted)">{note}</p>}
        <div className="mt-5 grid gap-2.5">
          <button type="button" data-autofocus onClick={onResume} className="tc-btn min-h-12 w-full py-3 text-lg">
            繼續 <Kbd className="text-(--tc-blue)">Esc</Kbd>
          </button>
          {onRestart && (
            <button type="button" onClick={onRestart} className="tc-btn-2 min-h-11 w-full py-2.5">
              重新開始
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onHome} className="tc-btn-3 min-h-11 w-full py-2.5 text-sm">
              回遊戲首頁
            </button>
            <button
              type="button"
              onClick={() => {
                onIsland?.();
                router.push("/");
              }}
              className="tc-btn-3 min-h-11 w-full py-2.5 text-sm"
            >
              回慈濟島
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Primary and secondary actions on a start or result screen: one big blue
 * button, then the secondary ones underneath, always in that order.
 */
export function ActionStack({ primary, secondary, className = "" }: { primary: ReactNode; secondary?: ReactNode; className?: string }) {
  return (
    <div className={`grid gap-3 ${className}`}>
      {primary}
      {secondary}
    </div>
  );
}

/**
 * A popup in the shared style of behaviour: dimmed backdrop (tap it to close),
 * × in the top-right, Esc closes, focus moves in and back out.
 * Leave `onClose` out for a popup that must be answered.
 */
export function Dialog({
  onClose,
  backdropClose = true,
  labelledBy,
  label,
  className = "",
  outerClass = "z-50 bg-[#303c44]/50 p-4",
  closeLabel,
  children,
}: {
  onClose?: () => void;
  /** Off for forms, so a stray tap doesn't throw away what was typed. */
  backdropClose?: boolean;
  labelledBy?: string;
  label?: string;
  className?: string;
  /** Layer, tint and padding of the backdrop. */
  outerClass?: string;
  closeLabel?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className={`ui-fade fixed inset-0 flex items-center justify-center ${outerClass}`} onClick={backdropClose ? onClose : undefined}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative outline-none ${className}`}
      >
        {onClose && <CloseButton onClick={onClose} label={closeLabel} />}
        {children}
      </div>
    </div>
  );
}
