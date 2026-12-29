import type { ReactNode } from "react";
import type { BinId, ItemId } from "../lib/recycle";

// Flat drawings for 環保小達人, 64×64. The name is always shown beside the
// picture, so the drawings only need to be recognisable, not exact.
const S = { stroke: "#334155", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const ART: Record<ItemId, ReactNode> = {
  pet_bottle: (
    <>
      <rect x="26" y="4" width="12" height="7" rx="1.5" fill="#2563eb" {...S} />
      <path d="M27 11h10v5c6 3 8 7 8 12v28a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V28c0-5 2-9 8-12z" fill="#dbeafe" {...S} />
      <rect x="19" y="32" width="26" height="12" fill="#60a5fa" {...S} />
    </>
  ),
  shampoo: (
    <>
      <path d="M29 4h14v5h-8v7" fill="none" {...S} />
      <rect x="28" y="14" width="10" height="7" fill="#f472b6" {...S} />
      <rect x="18" y="21" width="30" height="39" rx="6" fill="#fbcfe8" {...S} />
      <rect x="24" y="32" width="18" height="14" rx="2" fill="#ffffff" {...S} />
    </>
  ),
  yogurt_bottle: (
    <>
      <rect x="22" y="8" width="20" height="5" rx="1" fill="#ef4444" {...S} />
      <path d="M23 13h18c0 6-4 8-4 14 0 4 6 6 6 16v12a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V43c0-10 6-12 6-16 0-6-4-8-4-14z" fill="#fef3c7" {...S} />
    </>
  ),
  soda_can: (
    <>
      <path d="M18 12h28l-2 4v36l2 4H18l2-4V16z" fill="#e2e8f0" {...S} />
      <rect x="20" y="24" width="24" height="18" fill="#22c55e" {...S} />
      <path d="M28 8h8" {...S} fill="none" />
    </>
  ),
  food_can: (
    <>
      <rect x="14" y="16" width="36" height="36" rx="3" fill="#cbd5e1" {...S} />
      <rect x="14" y="24" width="36" height="20" fill="#f97316" {...S} />
      <path d="M14 20h36M14 48h36" {...S} fill="none" />
    </>
  ),
  soy_bottle: (
    <>
      <rect x="27" y="3" width="10" height="6" rx="1" fill="#dc2626" {...S} />
      <path d="M28 9h8v10c5 3 7 6 7 11v26a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V30c0-5 2-8 7-11z" fill="#78350f" {...S} />
      <rect x="23" y="36" width="18" height="12" rx="1" fill="#fde68a" {...S} />
    </>
  ),
  jam_jar: (
    <>
      <rect x="18" y="10" width="28" height="9" rx="2" fill="#a3a3a3" {...S} />
      <rect x="16" y="19" width="32" height="39" rx="6" fill="#fecaca" {...S} />
      <path d="M16 30h32" stroke="#e11d48" strokeWidth={10} opacity={0.6} />
      <path d="M22 26v22" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
    </>
  ),
  newspaper: (
    <>
      <path d="M10 14h38v38a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#f8fafc" {...S} />
      <path d="M48 22h6v30a4 4 0 0 1-4 4h-6" fill="#e2e8f0" {...S} />
      <rect x="15" y="20" width="28" height="7" fill="#94a3b8" {...S} strokeWidth={1.5} />
      <path d="M15 33h12M15 39h12M15 45h12M31 33h12M31 39h12M31 45h12" {...S} strokeWidth={2} fill="none" />
    </>
  ),
  carton_box: (
    <>
      <path d="M8 24l24-10 24 10v26L32 60 8 50z" fill="#d6a76c" {...S} />
      <path d="M8 24l24 10 24-10M32 34v26" {...S} fill="none" />
      <path d="M20 19l24 10" stroke="#f5deb3" strokeWidth={4} />
    </>
  ),
  notebook: (
    <>
      <rect x="14" y="6" width="38" height="52" rx="3" fill="#a7f3d0" {...S} />
      <path d="M22 6v52" {...S} fill="none" />
      <rect x="28" y="16" width="18" height="9" rx="1" fill="#ffffff" {...S} strokeWidth={1.5} />
    </>
  ),
  tissue: (
    <>
      <path d="M14 38c-4-8 2-18 10-18 2-8 14-10 18-2 8-2 14 6 10 14 6 4 2 16-6 14-2 6-14 8-18 2-8 4-18-2-14-10z" fill="#ffffff" {...S} />
      <path d="M26 32c4 2 8 0 10 4M30 44c4-2 8 0 10-2" {...S} strokeWidth={1.8} fill="none" />
      <circle cx="40" cy="30" r="3" fill="#d6d3d1" />
    </>
  ),
  broken_bowl: (
    <>
      <path d="M6 28h52c0 16-12 26-26 26S6 44 6 28z" fill="#e0f2fe" {...S} />
      <path d="M36 28l-5 8 6 5-5 13" stroke="#334155" strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      <path d="M9 35h46" stroke="#0284c7" strokeWidth={3} fill="none" />
      <path d="M44 12l8-2 2 7-7 3z" fill="#e0f2fe" stroke="#334155" strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
};

export function ItemArt({ id, className }: { id: ItemId; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`recycle-art ${className ?? ""}`} aria-hidden="true">
      {ART[id]}
    </svg>
  );
}

const BIN_MARK: Record<BinId, ReactNode> = {
  paper: <path d="M24 26h16M24 32h16M24 38h10" stroke="#fff" strokeWidth={3} strokeLinecap="round" />,
  plastic: <path d="M29 22h6v4c3 2 4 4 4 7v11H25V33c0-3 1-5 4-7z" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />,
  metal: <rect x="25" y="22" width="14" height="22" rx="2" fill="none" stroke="#fff" strokeWidth={3} />,
  glass: <path d="M30 20h4v6c3 1 5 3 5 7v11H25V33c0-4 2-6 5-7z" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />,
  trash: <path d="M24 24l16 16M40 24L24 40" stroke="#fff" strokeWidth={3} strokeLinecap="round" />,
};

/** A bin outline in its own color with a mark for what goes in it. */
export function BinArt({ id, className }: { id: BinId; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="10" y="8" width="44" height="8" rx="3" style={{ fill: `var(--bin-${id})` }} stroke="#1e293b" strokeWidth={2} />
      <path d="M14 16h36l-3 42a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" style={{ fill: `var(--bin-${id})` }} stroke="#1e293b" strokeWidth={2} />
      {BIN_MARK[id]}
    </svg>
  );
}
