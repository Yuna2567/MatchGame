/** Line icons for buttons, shared between screens. */
export function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.5 1-1.5 2.2" />
      <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SpeakerOnIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor">
      <path d="M4 9v6h4l5 4V5L8 9H4z" strokeWidth={1.5} strokeLinejoin="round" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" strokeWidth={2} strokeLinecap="round" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

export function SpeakerOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor">
      <path d="M4 9v6h4l5 4V5L8 9H4z" strokeWidth={1.5} strokeLinejoin="round" fill="currentColor" />
      <line x1="16" y1="9" x2="21" y2="14" strokeWidth={2} strokeLinecap="round" />
      <line x1="21" y1="9" x2="16" y2="14" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

export function EyeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function GearIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <g fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
        <circle cx="12" cy="12" r="6.4" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 5.4V3" transform="rotate(0 12 12)" /><path d="M12 5.4V3" transform="rotate(45 12 12)" /><path d="M12 5.4V3" transform="rotate(90 12 12)" /><path d="M12 5.4V3" transform="rotate(135 12 12)" /><path d="M12 5.4V3" transform="rotate(180 12 12)" /><path d="M12 5.4V3" transform="rotate(225 12 12)" /><path d="M12 5.4V3" transform="rotate(270 12 12)" /><path d="M12 5.4V3" transform="rotate(315 12 12)" />
      </g>
    </svg>
  );
}

export function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H3.5v1.5A3.5 3.5 0 0 0 7 11M17 6h3.5v1.5A3.5 3.5 0 0 1 17 11M12 15v5M8 20h8" />
    </svg>
  );
}

export function InfoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M9 11h6M9 15h6" />
    </svg>
  );
}
