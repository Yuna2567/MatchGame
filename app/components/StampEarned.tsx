import Link from "next/link";

/** Shown in a game when the player has just earned that game's 慈濟島 stamp. */
export default function StampEarned({ place }: { place: string }) {
  return (
    <div className="hd-font hd-note stamp-pop mt-3 flex items-center gap-3 p-3.5 text-left">
      <span className="hd-stamp flex h-12 w-12 shrink-0 rotate-[-8deg] items-center justify-center text-center text-[11px] leading-tight">
        {place}
        <br />
        過關
      </span>
      <span className="text-sm leading-snug text-(--hd-navy)">
        <span className="hd-mark">得到慈濟島印章！</span>
        <br />
        <Link href="/" className="hd-btn relative mt-1.5 mr-1 inline-block px-3.5 py-0.5 text-[15px] after:absolute after:-inset-y-2 after:inset-x-0">
          回慈濟島
        </Link>
        看看下一關
      </span>
    </div>
  );
}
