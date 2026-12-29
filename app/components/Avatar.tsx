// The player's chibi (Q版) character on 慈濟島, drawn with its feet at (0, 0)
// and about 64 units tall. Everything it can wear is listed here.

export interface Look {
  outfit: OutfitId;
  hair: HairId;
  hairColor: string;
  skin: string;
  accessory: AccessoryId;
}

export type OutfitId = "festive" | "volunteer" | "vest" | "tee" | "sport" | "tang";
export type HairId = "short" | "long" | "ponytail" | "bun";
export type AccessoryId = "none" | "strawhat" | "beanie" | "flower" | "lantern" | "ecobag" | "balloon" | "medal";

interface Outfit {
  id: OutfitId;
  name: string;
  top: string;
  sleeve: string;
  pants: string;
  vest?: string;
  trim?: string;
}

export const OUTFITS: Outfit[] = [
  { id: "festive", name: "新年紅衣", top: "#d9433b", sleeve: "#d9433b", pants: "#1f2a44", trim: "#f2b950" },
  { id: "volunteer", name: "藍天白雲", top: "#1f4e9c", sleeve: "#1f4e9c", pants: "#f8fafc" },
  { id: "vest", name: "環保背心", top: "#ffffff", sleeve: "#ffffff", pants: "#a68a64", vest: "#2f8f4f" },
  { id: "tee", name: "休閒 T 恤", top: "#f6c343", sleeve: "#f6c343", pants: "#3a6fb0" },
  { id: "sport", name: "運動服", top: "#4fb3e8", sleeve: "#4fb3e8", pants: "#4fb3e8", trim: "#ffffff" },
  { id: "tang", name: "福氣唐裝", top: "#b91c1c", sleeve: "#b91c1c", pants: "#1f1f1f", trim: "#f2b950" },
];

export const HAIRS: { id: HairId; name: string }[] = [
  { id: "short", name: "短髮" },
  { id: "long", name: "長髮" },
  { id: "ponytail", name: "馬尾" },
  { id: "bun", name: "包包頭" },
];

export const HAIR_COLORS: { color: string; name: string }[] = [
  { color: "#2b2118", name: "黑色" },
  { color: "#7a4a24", name: "棕色" },
  { color: "#c9c4bc", name: "銀白" },
];

export const SKINS: { color: string; name: string }[] = [
  { color: "#ffe0c7", name: "白皙" },
  { color: "#f2c39b", name: "小麥" },
  { color: "#b9805a", name: "古銅" },
];

export const ACCESSORIES: { id: AccessoryId; name: string }[] = [
  { id: "none", name: "不戴" },
  { id: "strawhat", name: "草帽" },
  { id: "beanie", name: "毛線帽" },
  { id: "flower", name: "小花" },
  { id: "lantern", name: "小燈籠" },
  { id: "ecobag", name: "環保袋" },
  { id: "balloon", name: "彩虹氣球" },
  { id: "medal", name: "通關金牌" },
];

export const DEFAULT_LOOK: Look = {
  outfit: "festive",
  hair: "short",
  hairColor: HAIR_COLORS[0].color,
  skin: SKINS[0].color,
  accessory: "none",
};

/** Reads a saved look, ignoring anything that isn't one of the options. */
export function parseLook(text: string | null): Look {
  try {
    const v = JSON.parse(text ?? "");
    return {
      outfit: OUTFITS.some((o) => o.id === v.outfit) ? v.outfit : DEFAULT_LOOK.outfit,
      hair: HAIRS.some((h) => h.id === v.hair) ? v.hair : DEFAULT_LOOK.hair,
      hairColor: HAIR_COLORS.some((h) => h.color === v.hairColor) ? v.hairColor : DEFAULT_LOOK.hairColor,
      skin: SKINS.some((s) => s.color === v.skin) ? v.skin : DEFAULT_LOOK.skin,
      accessory: ACCESSORIES.some((a) => a.id === v.accessory) ? v.accessory : DEFAULT_LOOK.accessory,
    };
  } catch {
    return DEFAULT_LOOK;
  }
}

const INK = "#2d2a32";
const ink = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function Avatar({ look, walking = false, facing = 1 }: { look: Look; walking?: boolean; facing?: 1 | -1 }) {
  const outfit = OUTFITS.find((o) => o.id === look.outfit) ?? OUTFITS[0];
  const hair = look.hairColor;
  const hy = -42; // head centre
  return (
    <g className={walking ? "avatar-walk" : "avatar-idle"}>
      <ellipse cx="0" cy="0.5" rx="11" ry="3.2" fill="rgb(0 0 0 / 0.18)" />
      <g transform={`scale(${facing} 1)`}>
        {/* Hair that hangs behind the head. */}
        {look.hair === "long" && <path d={`M-15 ${hy}c-2 14 0 22 4 26h22c4-4 6-12 4-26z`} fill={hair} {...ink} />}
        {look.hair === "ponytail" && <path d={`M10 ${hy - 6}c10 2 12 12 8 22-2-6-6-10-10-12z`} fill={hair} {...ink} />}

        {/* Legs and shoes. */}
        <g className="avatar-leg-l">
          <rect x="-6.5" y="-15" width="5.5" height="13" rx="2" fill={outfit.pants} {...ink} />
          <ellipse cx="-4" cy="-1.5" rx="4" ry="2.2" fill="#3b2f2f" {...ink} strokeWidth={1.2} />
        </g>
        <g className="avatar-leg-r">
          <rect x="1" y="-15" width="5.5" height="13" rx="2" fill={outfit.pants} {...ink} />
          <ellipse cx="4" cy="-1.5" rx="4" ry="2.2" fill="#3b2f2f" {...ink} strokeWidth={1.2} />
        </g>

        {/* Arms behind the body. */}
        <g className="avatar-arm-l">
          <rect x="-15" y="-27" width="6" height="12" rx="3" fill={outfit.sleeve} {...ink} />
          <circle cx="-12" cy="-14" r="2.8" fill={look.skin} {...ink} strokeWidth={1.2} />
        </g>
        <g className="avatar-arm-r">
          <rect x="9" y="-27" width="6" height="12" rx="3" fill={outfit.sleeve} {...ink} />
          <circle cx="12" cy="-14" r="2.8" fill={look.skin} {...ink} strokeWidth={1.2} />
        </g>

        {/* Body. */}
        <path d="M-10 -28h20l1 15h-22z" fill={outfit.top} {...ink} />
        {outfit.vest && (
          <>
            <path d="M-10.5 -28h6l1 15h-8zM10.5 -28h-6l-1 15h8z" fill={outfit.vest} {...ink} strokeWidth={1.2} />
            <rect x="-9" y="-21" width="4" height="3" rx="0.5" fill="#fef08a" />
          </>
        )}
        {outfit.trim && <path d="M-10 -15h20" stroke={outfit.trim} strokeWidth={2.2} />}
        {outfit.id === "festive" && <circle cx="0" cy="-22" r="2" fill={outfit.trim} />}
        {outfit.id === "sport" && <path d="M-3 -28v13M3 -28v13" stroke="#ffffff" strokeWidth={1.4} />}
        {outfit.id === "tang" && (
          <>
            <path d="M-4 -28l4 4 4-4" fill="none" stroke="#f2b950" strokeWidth={1.6} />
            <path d="M0 -24v9" stroke="#f2b950" strokeWidth={1} />
            {[-21, -18].map((y) => (
              <path key={y} d={`M-3 ${y}h6`} stroke="#f2b950" strokeWidth={1.4} strokeLinecap="round" />
            ))}
          </>
        )}
        {look.accessory === "medal" && (
          <>
            <path d="M-4 -28l4 8 4-8" fill="none" stroke="#2563eb" strokeWidth={1.8} />
            <circle cx="0" cy="-19" r="3.6" fill="#facc15" stroke="#a16207" strokeWidth={1} />
            <path d="M-1.2 -19.5l1.2-1.4v3.4" fill="none" stroke="#a16207" strokeWidth={0.9} />
          </>
        )}
        {look.accessory === "ecobag" && (
          <>
            <path d="M-8 -28c4 6 10 10 14 14" fill="none" stroke="#166534" strokeWidth={1.6} />
            <path d="M3 -17h11l-1 11h-9z" fill="#4ade80" {...ink} strokeWidth={1.2} />
            <path d="M6 -12l2 2 3-4" fill="none" stroke="#14532d" strokeWidth={1.1} />
          </>
        )}

        {/* Head. */}
        <circle cx="0" cy={hy} r="15" fill={look.skin} {...ink} />
        <ellipse cx="-5" cy={hy + 2} rx="1.8" ry="2.4" fill={INK} />
        <ellipse cx="5" cy={hy + 2} rx="1.8" ry="2.4" fill={INK} />
        <circle cx="-4.4" cy={hy + 1.2} r="0.6" fill="#fff" />
        <circle cx="5.6" cy={hy + 1.2} r="0.6" fill="#fff" />
        <ellipse cx="-9" cy={hy + 6} rx="2.6" ry="1.6" fill="#f59ab0" opacity={0.7} />
        <ellipse cx="9" cy={hy + 6} rx="2.6" ry="1.6" fill="#f59ab0" opacity={0.7} />
        <path d={`M-2.5 ${hy + 7}q2.5 2.5 5 0`} fill="none" {...ink} strokeWidth={1.3} />

        {/* Hair on top of the head. */}
        <path d={`M-15.5 ${hy + 1}c-1-12 7-17 15.5-17s16.5 5 15.5 17c-4-5-8-7-12-6 1 3 0 4 0 4-4-4-11-6-19 2z`} fill={hair} {...ink} />
        {look.hair === "bun" && <circle cx="0" cy={hy - 17} r="6" fill={hair} {...ink} />}
        {look.hair === "ponytail" && <circle cx="11" cy={hy - 7} r="2.5" fill="#e0457b" {...ink} strokeWidth={1} />}

        {look.accessory === "strawhat" && (
          <>
            <ellipse cx="0" cy={hy - 8} rx="22" ry="5" fill="#f2d28b" {...ink} />
            <path d={`M-11 ${hy - 9}c0-10 22-10 22 0z`} fill="#f2d28b" {...ink} />
            <path d={`M-11 ${hy - 10}h22`} stroke="#d9433b" strokeWidth={2.4} />
          </>
        )}
        {look.accessory === "beanie" && (
          <>
            <path d={`M-15 ${hy - 4}c0-14 30-14 30 0z`} fill="#d9433b" {...ink} />
            <rect x="-15.5" y={hy - 6} width="31" height="5" rx="2.5" fill="#f8fafc" {...ink} strokeWidth={1.2} />
            <circle cx="0" cy={hy - 17} r="3.5" fill="#f8fafc" {...ink} strokeWidth={1.2} />
          </>
        )}
        {look.accessory === "flower" && (
          <g transform={`translate(-11 ${hy - 9})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3} cy={Math.sin((a * Math.PI) / 180) * 3} r="2.6" fill="#f9a8d4" {...ink} strokeWidth={0.8} />
            ))}
            <circle r="1.8" fill="#facc15" />
          </g>
        )}
        {look.accessory === "lantern" && (
          <g className="avatar-hold">
            <path d="M12 -14v4" stroke={INK} strokeWidth={1.2} />
            <rect x="9.5" y="-10.5" width="5" height="1.6" rx="0.5" fill="#f2b950" />
            <ellipse cx="12" cy="-5.5" rx="5" ry="4.2" fill="#dc2626" {...ink} strokeWidth={1.1} />
            <path d="M12 -9.6v8.2" stroke="#f2b950" strokeWidth={0.9} />
            <rect x="9.5" y="-1.6" width="5" height="1.6" rx="0.5" fill="#f2b950" />
            <path d="M12 0v3" stroke="#f2b950" strokeWidth={1.2} />
          </g>
        )}
        {look.accessory === "balloon" && (
          <g className="avatar-hold">
            <path d="M12 -14c3 -10 -2 -20 6 -34" fill="none" stroke={INK} strokeWidth={0.9} />
            <ellipse cx="18" cy="-56" rx="8" ry="9.5" fill="#f472b6" {...ink} strokeWidth={1.2} />
            <path d="M11 -58a8 9 0 0 1 4 -7" fill="none" stroke="#facc15" strokeWidth={2.2} />
            <path d="M12 -52a8 9 0 0 0 10 4" fill="none" stroke="#60a5fa" strokeWidth={2.2} />
            <path d="M16.5 -46.5l3 0-1.5 2z" fill="#f472b6" {...ink} strokeWidth={0.8} />
          </g>
        )}
      </g>
    </g>
  );
}
