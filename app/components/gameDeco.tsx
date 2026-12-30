import type { ReactNode } from "react";

/**
 * Small 懶人包 decorations for the game screens: the coral asterisk sparkle,
 * the loose coral wavy line, and the tilted coral title pill. All purely
 * decorative (aria-hidden), coloured from the --tc-* tokens via CSS.
 */

/** Coral asterisk sparkle: three crossing strokes with round caps. */
export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`tc-deco ${className}`}>
      <path
        d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Loose hand-drawn wavy line, stretched to the box it sits in. */
export function Wavy({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 300 24"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`tc-wave ${className}`}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M2 14c22-10 40-10 58-2s34 10 54 2 38-12 60-4 36 12 58 4 40-10 66-6"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Tilted coral pill with white text and a little speech-bubble tail. */
export function TitlePill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`tc-pill ${className}`}>{children}</span>;
}

/** Yellow marker highlight behind key words. */
export function Mark({ children }: { children: ReactNode }) {
  return <mark className="tc-mark">{children}</mark>;
}
