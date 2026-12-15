import { createContext, useContext, type FC } from "react";

export type TileType =
  | "bamboo_tube"
  | "praying_hands"
  | "lotus_flower"
  | "coin"
  | "lotus_leaf"
  | "buddha"
  | "bamboo"
  | "goat"
  | "zongzi"
  | "ripple"
  | "heart"
  | "scroll"
  | "gift"
  | "book"
  | "sunrise";

export interface TileDef {
  id: TileType;
  name: string;
  /** One unique character, shown on the tile in "mono" mode. */
  mark: string;
}

type IconProps = { className?: string };

// "soft": palette picked to stay distinguishable under simulated protan /
// deutan / tritan vision. "mono": a single dark color plus a text label on
// each tile, so nothing depends on color at all.
export type ColorMode = "normal" | "soft" | "mono";

export const COLOR_MODES: { id: ColorMode; name: string; description: string }[] = [
  { id: "normal", name: "一般", description: "原本的繽紛配色" },
  { id: "soft", name: "色弱友善", description: "換成較容易分辨的配色" },
  { id: "mono", name: "色盲友善", description: "單一深色加上文字標示，不靠顏色辨認" },
];

export const ColorModeContext = createContext<ColorMode>("normal");

export function iconSrc(type: TileType, mode: ColorMode) {
  return mode === "normal" ? `/icons/${type}.svg` : `/icons/${mode}/${type}.svg`;
}

function makeImgIcon(type: TileType): FC<IconProps> {
  const Icon: FC<IconProps> = ({ className }) => {
    const mode = useContext(ColorModeContext);
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={iconSrc(type, mode)} className={className} alt="" draggable={false} />;
  };
  return Icon;
}

export const TILE_DEFS: TileDef[] = [
  { id: "bamboo_tube", name: "笑口常開", mark: "笑" },
  { id: "praying_hands", name: "愛心傳遞", mark: "愛" },
  { id: "lotus_flower", name: "圓滿如意", mark: "圓" },
  { id: "coin", name: "招財進寶", mark: "財" },
  { id: "lotus_leaf", name: "欣欣向榮", mark: "欣" },
  { id: "buddha", name: "闔家平安", mark: "家" },
  { id: "bamboo", name: "薪傳相承", mark: "傳" },
  { id: "goat", name: "平步青雲", mark: "雲" },
  { id: "zongzi", name: "滿載而歸", mark: "滿" },
  { id: "ripple", name: "平安健康", mark: "安" },
  { id: "heart", name: "喜訊傳揚", mark: "喜" },
  { id: "scroll", name: "留住美好", mark: "留" },
  { id: "gift", name: "璀璨奪目", mark: "璀" },
  { id: "book", name: "好運連年", mark: "運" },
  { id: "sunrise", name: "花團錦簇", mark: "花" },
];

export const ICONS: Record<TileType, FC<IconProps>> = {
  bamboo_tube: makeImgIcon("bamboo_tube"),
  praying_hands: makeImgIcon("praying_hands"),
  lotus_flower: makeImgIcon("lotus_flower"),
  coin: makeImgIcon("coin"),
  lotus_leaf: makeImgIcon("lotus_leaf"),
  buddha: makeImgIcon("buddha"),
  bamboo: makeImgIcon("bamboo"),
  goat: makeImgIcon("goat"),
  zongzi: makeImgIcon("zongzi"),
  ripple: makeImgIcon("ripple"),
  heart: makeImgIcon("heart"),
  scroll: makeImgIcon("scroll"),
  gift: makeImgIcon("gift"),
  book: makeImgIcon("book"),
  sunrise: makeImgIcon("sunrise"),
};

const MARKS = Object.fromEntries(TILE_DEFS.map((def) => [def.id, def.mark])) as Record<TileType, string>;

/** A game tile's face: the icon, plus its text mark in "mono" mode. */
export function TileFace({ type, dimmed = false }: { type: TileType; dimmed?: boolean }) {
  const mode = useContext(ColorModeContext);
  const Icon = ICONS[type];
  return (
    <span className={`relative block h-full w-full ${dimmed ? "grayscale opacity-60" : ""}`}>
      <Icon className={`h-full w-full ${mode === "mono" ? "pr-[22%] pb-[22%]" : ""}`} />
      {mode === "mono" && (
        <span className="absolute right-0 bottom-0 flex h-[1.3em] w-[1.3em] items-center justify-center rounded bg-slate-800 text-[11px] leading-none font-bold text-white">
          {MARKS[type]}
        </span>
      )}
    </span>
  );
}
