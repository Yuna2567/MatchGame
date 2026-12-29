import Link from "next/link";

/** Shown in a game when the player has just earned that game's 慈濟島 stamp. */
export default function StampEarned({ place }: { place: string }) {
  return (
    <div className="stamp-pop mt-3 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-left ring-1 ring-amber-200">
      <span className="flex h-12 w-12 shrink-0 rotate-[-8deg] items-center justify-center rounded-full border-[3px] border-red-500 text-center text-[10px] leading-tight font-extrabold text-red-500">
        {place}
        <br />
        過關
      </span>
      <span className="text-sm leading-snug text-slate-700">
        <b className="text-slate-800">得到慈濟島印章！</b>
        <br />
        <Link href="/" className="font-bold text-sky-800 underline underline-offset-2">
          回慈濟島
        </Link>
        看看下一關
      </span>
    </div>
  );
}
