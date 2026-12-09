import type { FC } from "react";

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
}

type IconProps = { className?: string };

function makeImgIcon(src: string): FC<IconProps> {
  const Icon: FC<IconProps> = ({ className }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} className={className} alt="" draggable={false} />
  );
  return Icon;
}

export const TILE_DEFS: TileDef[] = [
  { id: "bamboo_tube", name: "笑口常開" },
  { id: "praying_hands", name: "愛心傳遞" },
  { id: "lotus_flower", name: "圓滿如意" },
  { id: "coin", name: "招財進寶" },
  { id: "lotus_leaf", name: "欣欣向榮" },
  { id: "buddha", name: "闔家平安" },
  { id: "bamboo", name: "薪傳相承" },
  { id: "goat", name: "平步青雲" },
  { id: "zongzi", name: "滿載而歸" },
  { id: "ripple", name: "平安健康" },
  { id: "heart", name: "喜訊傳揚" },
  { id: "scroll", name: "留住美好" },
  { id: "gift", name: "璀璨奪目" },
  { id: "book", name: "好運連年" },
  { id: "sunrise", name: "花團錦簇" },
];

export const ICONS: Record<TileType, FC<IconProps>> = {
  bamboo_tube: makeImgIcon("/icons/bamboo_tube.svg"),
  praying_hands: makeImgIcon("/icons/praying_hands.svg"),
  lotus_flower: makeImgIcon("/icons/lotus_flower.svg"),
  coin: makeImgIcon("/icons/coin.svg"),
  lotus_leaf: makeImgIcon("/icons/lotus_leaf.svg"),
  buddha: makeImgIcon("/icons/buddha.svg"),
  bamboo: makeImgIcon("/icons/bamboo.svg"),
  goat: makeImgIcon("/icons/goat.svg"),
  zongzi: makeImgIcon("/icons/zongzi.svg"),
  ripple: makeImgIcon("/icons/ripple.svg"),
  heart: makeImgIcon("/icons/heart.svg"),
  scroll: makeImgIcon("/icons/scroll.svg"),
  gift: makeImgIcon("/icons/gift.svg"),
  book: makeImgIcon("/icons/book.svg"),
  sunrise: makeImgIcon("/icons/sunrise.svg"),
};
