export const LEVELS_PER_RANK = 5;

// Colors live in globals.css (.rank-1 … .rank-5) so each color mode can restyle them.
export const RANKS = ["銅級", "銀級", "金級", "白金", "鑽石"] as const;

/** No rank until LEVELS_PER_RANK clears; then one rank per further LEVELS_PER_RANK. */
export function rankFor(cleared: number) {
  const step = Math.min(RANKS.length, Math.floor(cleared / LEVELS_PER_RANK));
  const next = step < RANKS.length ? RANKS[step] : null;
  return {
    /** 0 = no rank yet, otherwise 1-based. */
    step,
    name: step > 0 ? RANKS[step - 1] : null,
    next,
    toNext: next ? (step + 1) * LEVELS_PER_RANK - cleared : 0,
    /** True right after the clear that earned this rank. */
    justReached: step > 0 && cleared === step * LEVELS_PER_RANK,
  };
}
