import { rankFor } from "../lib/rank";

/** Shows nothing until the first rank is earned. */
export default function RankBadge({ cleared }: { cleared: number }) {
  const { step, name } = rankFor(cleared);
  if (!name) return null;
  return <span className={`rank-${step} inline-block rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap`}>{name}</span>;
}
