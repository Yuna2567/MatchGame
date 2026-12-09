import { useId, type FC } from "react";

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
  | "heart";

export interface TileDef {
  id: TileType;
  name: string;
}

type IconProps = { className?: string };

function useShadowId() {
  return `shadow-${useId()}`;
}

function ShadowFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.25" />
    </filter>
  );
}

const BambooTubeIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B6E27A" />
          <stop offset="55%" stopColor="#8BC34A" />
          <stop offset="100%" stopColor="#5E9C2E" />
        </linearGradient>
        <linearGradient id={`${uid}-cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9C08E" />
          <stop offset="100%" stopColor="#B88D4F" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <line x1="42" y1="30" x2="38" y2="4" stroke="#D7B377" strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="30" x2="63" y2="2" stroke="#D7B377" strokeWidth="4" strokeLinecap="round" />
        <circle cx="38" cy="4" r="3" fill="#F2544A" />
        <circle cx="63" cy="2" r="3" fill="#F2544A" />
        <rect x="30" y="28" width="40" height="58" rx="10" fill={`url(#${uid}-body)`} stroke="#4C7C25" strokeWidth="3" />
        <rect x="30" y="48" width="40" height="4" fill="#4C7C25" opacity="0.8" />
        <rect x="30" y="68" width="40" height="4" fill="#4C7C25" opacity="0.8" />
        <ellipse cx="50" cy="28" rx="20" ry="6" fill={`url(#${uid}-cap)`} stroke="#8A6632" strokeWidth="3" />
        <ellipse cx="50" cy="28" rx="13" ry="3.5" fill="#33691E" />
        <ellipse cx="40" cy="38" rx="6" ry="12" fill="#ffffff" opacity="0.3" />
      </g>
    </svg>
  );
};

const PrayingHandsIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBDBB2" />
          <stop offset="100%" stopColor="#E8AE72" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path
          d="M50 90 C 34 78 28 58 32 36 C 34 24 40 16 46 14 C 44 30 46 50 50 62 C 54 50 56 30 54 14 C 60 16 66 24 68 36 C 72 58 66 78 50 90 Z"
          fill={`url(#${uid}-skin)`}
          stroke="#C9975A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M46 14 C 44 30 46 50 50 62" fill="none" stroke="#C9975A" strokeWidth="2" />
        <path d="M54 14 C 56 30 54 50 50 62" fill="none" stroke="#C9975A" strokeWidth="2" />
        <path d="M38 30 q -4 4 0 10" fill="none" stroke="#C9975A" strokeWidth="2" />
        <path d="M62 30 q 4 4 0 10" fill="none" stroke="#C9975A" strokeWidth="2" />
        <ellipse cx="42" cy="32" rx="5" ry="14" fill="#ffffff" opacity="0.25" />
        <path d="M70 16 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#FFE082" stroke="#FFC107" strokeWidth="1" />
      </g>
    </svg>
  );
};

const LotusFlowerIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-petal-a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFC2DD" />
          <stop offset="100%" stopColor="#F27FAE" />
        </linearGradient>
        <linearGradient id={`${uid}-petal-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFDCEC" />
          <stop offset="100%" stopColor="#F6A8C9" />
        </linearGradient>
        <radialGradient id={`${uid}-center`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFEE9A" />
          <stop offset="100%" stopColor="#F9A825" />
        </radialGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        {[0, 51.4, 102.8, 154.2, 205.6, 257, 308.4].map((angle, i) => (
          <ellipse
            key={i}
            cx="50"
            cy="40"
            rx="10"
            ry="22"
            fill={i % 2 === 0 ? `url(#${uid}-petal-a)` : `url(#${uid}-petal-b)`}
            stroke="#E07FA8"
            strokeWidth="1.5"
            transform={`rotate(${angle} 50 58)`}
          />
        ))}
        <circle cx="50" cy="58" r="11" fill={`url(#${uid}-center)`} stroke="#F9A825" strokeWidth="2" />
        <circle cx="46" cy="55" r="1.6" fill="#F57F17" />
        <circle cx="54" cy="55" r="1.6" fill="#F57F17" />
        <circle cx="50" cy="61" r="1.6" fill="#F57F17" />
        <ellipse cx="47" cy="55" rx="3" ry="2" fill="#ffffff" opacity="0.5" />
      </g>
    </svg>
  );
};

const CoinIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <radialGradient id={`${uid}-coin`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#FFF3C4" />
          <stop offset="55%" stopColor="#FFCA28" />
          <stop offset="100%" stopColor="#D98E00" />
        </radialGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <circle cx="50" cy="50" r="38" fill={`url(#${uid}-coin)`} stroke="#B87300" strokeWidth="4" />
        <circle cx="50" cy="50" r="28" fill="none" stroke="#FFF3C4" strokeWidth="3" opacity="0.8" />
        <text x="50" y="61" textAnchor="middle" fontSize="32" fontWeight="bold" fill="#A66300" fontFamily="sans-serif">
          5
        </text>
        <ellipse cx="35" cy="32" rx="10" ry="6" fill="#ffffff" opacity="0.45" />
      </g>
    </svg>
  );
};

const LotusLeafIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9CCC65" />
          <stop offset="60%" stopColor="#7CB342" />
          <stop offset="100%" stopColor="#558B2F" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path
          d="M50 14 C 78 14 90 36 90 58 C 90 78 72 90 50 86 C 28 90 10 78 10 58 C 10 36 22 14 50 14 Z"
          fill={`url(#${uid}-leaf)`}
          stroke="#4E7F28"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {[0, 60, 120, 180, 240, 300].map((a, i) => (
          <line key={i} x1="50" y1="50" x2="50" y2="18" stroke="#4E7F28" strokeWidth="2" opacity="0.7" transform={`rotate(${a} 50 50)`} />
        ))}
        <ellipse cx="34" cy="30" rx="10" ry="6" fill="#ffffff" opacity="0.25" />
        <circle cx="62" cy="38" r="6" fill="#BBDEFB" opacity="0.9" />
        <circle cx="60" cy="35" r="2" fill="#ffffff" opacity="0.9" />
      </g>
    </svg>
  );
};

const BuddhaIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-robe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFA671" />
          <stop offset="100%" stopColor="#E8743A" />
        </linearGradient>
        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBDBB2" />
          <stop offset="100%" stopColor="#E8AE72" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <circle cx="50" cy="46" r="34" fill="none" stroke="#FFD54F" strokeWidth="3" />
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="8"
            x2="50"
            y2="2"
            stroke="#FFD54F"
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${i * 30} 50 46)`}
          />
        ))}
        <path d="M28 88 C 28 66 36 54 50 54 C 64 54 72 66 72 88 Z" fill={`url(#${uid}-robe)`} stroke="#D06331" strokeWidth="3" strokeLinejoin="round" />
        <path d="M36 88 C 38 74 44 66 50 66 C 56 66 62 74 64 88" fill="none" stroke="#D06331" strokeWidth="2" opacity="0.6" />
        <circle cx="50" cy="40" r="16" fill={`url(#${uid}-face)`} stroke="#C9975A" strokeWidth="3" />
        <circle cx="50" cy="24" r="5" fill={`url(#${uid}-face)`} stroke="#C9975A" strokeWidth="2.5" />
        <ellipse cx="38" cy="40" rx="3" ry="4" fill="#C9975A" />
        <ellipse cx="62" cy="40" rx="3" ry="4" fill="#C9975A" />
        <path d="M42 44 q 8 6 16 0" fill="none" stroke="#8A5A32" strokeWidth="2" strokeLinecap="round" />
        <circle cx="43" cy="37" r="1.4" fill="#5A3A1E" />
        <circle cx="57" cy="37" r="1.4" fill="#5A3A1E" />
        <ellipse cx="44" cy="34" rx="4" ry="3" fill="#ffffff" opacity="0.3" />
      </g>
    </svg>
  );
};

const BambooIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-a`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#AEDC79" />
          <stop offset="100%" stopColor="#7CA93C" />
        </linearGradient>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C2E593" />
          <stop offset="100%" stopColor="#8BBF4E" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path d="M46 34 Q 30 28 22 14 Q 36 20 46 30 Z" fill="#689F38" />
        <path d="M66 26 Q 82 20 90 6 Q 76 12 66 22 Z" fill="#7CB342" />
        <path d="M46 52 Q 30 46 22 34 Q 36 40 46 48 Z" fill="#689F38" />
        <rect x="34" y="20" width="12" height="70" rx="5" fill={`url(#${uid}-a)`} stroke="#4C7C25" strokeWidth="2.5" />
        <rect x="54" y="10" width="12" height="80" rx="5" fill={`url(#${uid}-b)`} stroke="#4C7C25" strokeWidth="2.5" />
        {[30, 45, 60, 75].map((y, i) => (
          <rect key={`a${i}`} x="34" y={y} width="12" height="3" fill="#4C7C25" opacity="0.85" />
        ))}
        {[22, 38, 54, 70].map((y, i) => (
          <rect key={`b${i}`} x="54" y={y} width="12" height="3" fill="#426A1F" opacity="0.85" />
        ))}
        <ellipse cx="38" cy="30" rx="2.5" ry="10" fill="#ffffff" opacity="0.3" />
        <ellipse cx="58" cy="20" rx="2.5" ry="12" fill="#ffffff" opacity="0.3" />
      </g>
    </svg>
  );
};

const GoatIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-horn`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDBD8B" />
          <stop offset="100%" stopColor="#A9895E" />
        </linearGradient>
        <radialGradient id={`${uid}-wool`} cx="42%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E7DCC4" />
        </radialGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path d="M26 46 C 14 40 14 28 24 26 C 22 36 24 42 30 46 Z" fill={`url(#${uid}-horn)`} stroke="#A9895E" strokeWidth="2" />
        <path d="M74 46 C 86 40 86 28 76 26 C 78 36 76 42 70 46 Z" fill={`url(#${uid}-horn)`} stroke="#A9895E" strokeWidth="2" />
        <path
          d="M30 42 q -12 -10 -2 -20 q 4 -10 14 -4 q 6 -10 16 -8 q 6 -2 10 6 q 10 -4 14 6 q 10 2 6 14 q 8 8 -2 18 q 2 14 -14 18 q -6 8 -18 4 q -10 6 -18 -2 q -12 0 -12 -14 q -8 -6 4 -18 Z"
          fill={`url(#${uid}-wool)`}
          stroke="#D8C9A8"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="38" cy="58" rx="4" ry="5" fill="#5A3A1E" />
        <ellipse cx="62" cy="58" rx="4" ry="5" fill="#5A3A1E" />
        <circle cx="30" cy="66" r="5" fill="#F8B6C3" opacity="0.7" />
        <circle cx="70" cy="66" r="5" fill="#F8B6C3" opacity="0.7" />
        <ellipse cx="50" cy="70" rx="7" ry="5" fill="#F3C08B" stroke="#C9975A" strokeWidth="2" />
        <path d="M44 74 q 6 4 12 0" fill="none" stroke="#8A5A32" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
};

const ZongziIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-wrap`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9BC45C" />
          <stop offset="100%" stopColor="#64842B" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path d="M50 14 L82 76 L18 76 Z" fill={`url(#${uid}-wrap)`} stroke="#45591A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 14 L66 76 L82 76 Z" fill="#5C7A2A" opacity="0.7" />
        <line x1="22" y1="40" x2="78" y2="40" stroke="#8D5A2B" strokeWidth="3" />
        <line x1="26" y1="58" x2="74" y2="58" stroke="#8D5A2B" strokeWidth="3" />
        <line x1="50" y1="14" x2="30" y2="76" stroke="#8D5A2B" strokeWidth="3" />
        <line x1="50" y1="14" x2="70" y2="76" stroke="#8D5A2B" strokeWidth="3" />
        <ellipse cx="38" cy="30" rx="6" ry="10" fill="#ffffff" opacity="0.2" />
        <path d="M46 10 Q 50 2 56 8" fill="none" stroke="#45591A" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
};

const RippleIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <radialGradient id={`${uid}-drop`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#90CAF9" />
          <stop offset="100%" stopColor="#1565C0" />
        </radialGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <circle cx="50" cy="55" r="34" fill="none" stroke="#64B5F6" strokeWidth="3" opacity="0.55" />
        <circle cx="50" cy="55" r="22" fill="none" stroke="#42A5F5" strokeWidth="4" opacity="0.75" />
        <circle cx="50" cy="55" r="10" fill={`url(#${uid}-drop)`} />
        <ellipse cx="50" cy="20" rx="4" ry="6" fill="#64B5F6" />
        <circle cx="50" cy="30" r="3" fill="#90CAF9" />
        <ellipse cx="46" cy="51" rx="2.5" ry="3" fill="#ffffff" opacity="0.6" />
      </g>
    </svg>
  );
};

const HeartIcon: FC<IconProps> = ({ className }) => {
  const shadow = useShadowId();
  const uid = useId();
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <ShadowFilter id={shadow} />
        <linearGradient id={`${uid}-heart`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF93A8" />
          <stop offset="100%" stopColor="#E0435C" />
        </linearGradient>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path
          d="M50 88 C 10 62 10 32 32 20 C 44 13 50 24 50 32 C 50 24 56 13 68 20 C 90 32 90 62 50 88 Z"
          fill={`url(#${uid}-heart)`}
          stroke="#D13154"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="34" cy="30" rx="7" ry="4" fill="#ffffff" opacity="0.55" transform="rotate(-20 34 30)" />
      </g>
    </svg>
  );
};

export const TILE_DEFS: TileDef[] = [
  { id: "bamboo_tube", name: "竹筒" },
  { id: "praying_hands", name: "祈福的手" },
  { id: "lotus_flower", name: "蓮花" },
  { id: "coin", name: "五毛錢" },
  { id: "lotus_leaf", name: "荷葉" },
  { id: "buddha", name: "宇宙大覺者" },
  { id: "bamboo", name: "竹子" },
  { id: "goat", name: "羊年" },
  { id: "zongzi", name: "粽子" },
  { id: "ripple", name: "漣漪" },
  { id: "heart", name: "愛心" },
];

export const ICONS: Record<TileType, FC<IconProps>> = {
  bamboo_tube: BambooTubeIcon,
  praying_hands: PrayingHandsIcon,
  lotus_flower: LotusFlowerIcon,
  coin: CoinIcon,
  lotus_leaf: LotusLeafIcon,
  buddha: BuddhaIcon,
  bamboo: BambooIcon,
  goat: GoatIcon,
  zongzi: ZongziIcon,
  ripple: RippleIcon,
  heart: HeartIcon,
};
