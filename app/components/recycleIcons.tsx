import type { ReactNode } from "react";
import type { BinId, ItemId } from "../lib/recycle";

// Flat drawings for 環保小達人, 64×64. The name is always shown beside the
// picture, so the drawings only need to be recognisable, not exact. No ink
// outlines: each shape has a base tone, a darker tone of the same hue on the
// shaded (right / lower) side and a soft highlight at the top left.
const L = { strokeLinejoin: "round" as const, strokeLinecap: "round" as const, fill: "none" };
const HI = "#ffffff";

/** Soft shadow the item sits on. */
const Ground = ({ w = 18 }: { w?: number }) => <ellipse cx={32} cy={60.5} rx={w} ry={2.2} fill="#3f5060" opacity={0.1} />;

const ART: Record<ItemId, ReactNode> = {
  pet_bottle: (
    <>
      <Ground w={14} />
      <rect x={26} y={3} width={12} height={8} rx={2} fill="#4877af" />
      <rect x={33} y={3} width={5} height={8} rx={1.5} fill="#3c6081" />
      <path d="M28.5 5v4M31 5v4" stroke="#8fb2d9" strokeWidth={1.2} {...L} />
      <rect x={25} y={10.5} width={14} height={2.5} rx={1.25} fill="#8fc6de" />
      <path d="M27 13h10v3c6 3 8 7 8 12v28a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V28c0-5 2-9 8-12z" fill="#bfe2ef" />
      <path d="M37 13v3c6 3 8 7 8 12v28a4 4 0 0 1-4 4h-4c3 0 4-2 4-4V28c0-5-1.5-8.5-4-11z" fill="#9fd0e4" />
      <rect x={19} y={31} width={26} height={13} fill="#4877af" />
      <rect x={38} y={31} width={7} height={13} fill="#3c6081" />
      <path d="M24 37.5h11" stroke="#bfe2ef" strokeWidth={2.4} {...L} />
      <path d="M19 49.5h26M19 54h26" stroke="#9fd0e4" strokeWidth={1.4} />
      <path d="M23.5 21v6.5" stroke={HI} strokeWidth={3} opacity={0.85} {...L} />
    </>
  ),
  shampoo: (
    <>
      <Ground w={16} />
      <path d="M30 5h13.5a1.5 1.5 0 0 1 0 3H36v6" stroke="#c8708f" strokeWidth={3.2} {...L} />
      <rect x={27} y={13} width={12} height={8} rx={2} fill="#e88fae" />
      <rect x={34} y={13} width={5} height={8} rx={1.5} fill="#d8789a" />
      <rect x={17} y={20} width={32} height={40} rx={8} fill="#f8cfdb" />
      <path d="M40 20h1a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-1c3 0 5-3 5-8V28c0-5-2-8-5-8z" fill="#efb3c5" />
      <rect x={23} y={31} width={20} height={17} rx={4} fill="#ffffff" />
      <circle cx={29.5} cy={38} r={3} fill="#a8d4e6" />
      <circle cx={34.5} cy={41.5} r={2} fill="#cfe8ef" />
      <path d="M26 44.5h13" stroke="#f1a7a5" strokeWidth={1.8} {...L} />
      <path d="M21.5 25.5v3" stroke={HI} strokeWidth={3} opacity={0.85} {...L} />
    </>
  ),
  yogurt_bottle: (
    <>
      <Ground w={13} />
      <rect x={21.5} y={8} width={21} height={6} rx={2.4} fill="#dd7b7c" />
      <rect x={35} y={8} width={7.5} height={6} rx={2} fill="#c9686a" />
      <path d="M23 14h18c0 6-4 8-4 14c0 4 6 6 6 16v12a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V44c0-10 6-12 6-16c0-6-4-8-4-14z" fill="#fbeed3" />
      <path d="M37 14h4c0 6-4 8-4 14c0 4 6 6 6 16v12a4 4 0 0 1-4 4h-4c2.5 0 4-2 4-4V44c0-8-4-11-4-16c0-6 2-8 2-14z" fill="#f2dcb2" />
      <rect x={21} y={46} width={22} height={7} fill="#f1a7a5" />
      <rect x={37} y={46} width={6} height={7} fill="#e58f8f" />
      <path d="M25.5 31.5c-1 1.5-1.5 3-1.5 4.5" stroke={HI} strokeWidth={2.6} opacity={0.9} {...L} />
      <path d="M25 39v4" stroke={HI} strokeWidth={3} opacity={0.9} {...L} />
    </>
  ),
  soda_can: (
    <>
      <Ground w={15} />
      <path d="M18 13h28l-2 4v35l2 4H18l2-4V17z" fill="#e6ebef" />
      <path d="M38 13h8l-2 4v35l2 4h-8l2-4V17z" fill="#c9d2da" />
      <ellipse cx={32} cy={13} rx={14} ry={3} fill="#c9d2da" />
      <ellipse cx={32} cy={12.5} rx={11} ry={2} fill="#dfe5ea" />
      <path d="M29 12.5h6" stroke="#a9b6c3" strokeWidth={2} {...L} />
      <rect x={20} y={23} width={24} height={21} fill="#86bd6c" />
      <rect x={38} y={23} width={6} height={21} fill="#669f50" />
      <path d="M24 30c3-3 7-3 10 0s7 3 8 1" stroke="#e3f0d6" strokeWidth={2.4} {...L} />
      <circle cx={30} cy={38} r={2.4} fill="#e3f0d6" />
      <path d="M24 18.5v1.5M24 47v3" stroke={HI} strokeWidth={3} opacity={0.85} {...L} />
    </>
  ),
  food_can: (
    <>
      <Ground w={20} />
      <rect x={13} y={15} width={38} height={40} rx={4} fill="#dfe5ea" />
      <path d="M41 15h6a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4h-6z" fill="#c4ced8" />
      <ellipse cx={32} cy={15.5} rx={19} ry={3.6} fill="#c4ced8" />
      <ellipse cx={32} cy={15} rx={15} ry={2.3} fill="#e6ebef" />
      <rect x={13} y={24} width={38} height={22} fill="#f0a062" />
      <rect x={41} y={24} width={10} height={22} fill="#dc7c42" />
      <circle cx={27} cy={35} r={6.5} fill="#fff4e6" />
      <path d="M24 36c1.4-3.6 4.6-3.6 6 0" stroke="#dd7b7c" strokeWidth={2.4} {...L} />
      <path d="M16 20h32M16 50h32" stroke="#a9b6c3" strokeWidth={1.6} {...L} />
      <path d="M17 27v15" stroke={HI} strokeWidth={2.6} opacity={0.5} {...L} />
    </>
  ),
  soy_bottle: (
    <>
      <Ground w={14} />
      <rect x={26.5} y={3} width={11} height={7} rx={2} fill="#dd7b7c" />
      <rect x={33} y={3} width={4.5} height={7} rx={1.5} fill="#c9686a" />
      <path d="M28 10h8v9c5 3 7 6 7 11v26a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V30c0-5 2-8 7-11z" fill="#9c6f58" />
      <path d="M33 10h3v9c5 3 7 6 7 11v26a4 4 0 0 1-4 4h-3.5c2 0 3.5-2 3.5-4V30c0-5-2-8-6-11z" fill="#7f5644" />
      <rect x={22.5} y={34} width={19} height={15} rx={2.5} fill="#fbeed3" />
      <rect x={25.5} y={37} width={6} height={9} rx={1.2} fill="#dd7b7c" />
      <path d="M34 39h5M34 43h4" stroke="#d2baa8" strokeWidth={1.6} {...L} />
      <path d="M25 24c-1 1.4-1.4 3-1.4 5" stroke="#c9a28d" strokeWidth={2.6} {...L} />
      <path d="M24.5 52.5v3" stroke="#c9a28d" strokeWidth={2.6} {...L} />
    </>
  ),
  jam_jar: (
    <>
      <Ground w={17} />
      <rect x={17} y={8} width={30} height={10} rx={3} fill="#c9d2da" />
      <rect x={38} y={8} width={9} height={10} rx={2.5} fill="#a9b6c3" />
      <path d="M21 10v6M25 10v6M29 10v6M33 10v6" stroke="#e6ebef" strokeWidth={1.4} {...L} />
      <rect x={15} y={18} width={34} height={41} rx={8} fill="#fbe3e3" />
      <rect x={17.5} y={28} width={29} height={28.5} rx={6} fill="#e58f8f" />
      <path d="M39 28h1.5a6 6 0 0 1 6 6v16.5a6 6 0 0 1-6 6H39c2.5 0 4-2.5 4-6V34c0-3.5-1.5-6-4-6z" fill="#d4686a" />
      <rect x={21} y={35} width={18} height={12} rx={2.5} fill="#fffff3" />
      <circle cx={27} cy={41} r={2.6} fill="#dd7b7c" />
      <path d="M26 38.5l1.5-1.6" stroke="#8fbf7a" strokeWidth={1.4} {...L} />
      <path d="M32 40h4.5M32 43.5h3" stroke="#f1a7a5" strokeWidth={1.4} {...L} />
      <path d="M20 23v6" stroke={HI} strokeWidth={3} opacity={0.9} {...L} />
    </>
  ),
  newspaper: (
    <>
      <Ground w={22} />
      <path d="M47 21h6.5a2 2 0 0 1 2 2v30a5 5 0 0 1-5 5H46z" fill="#d6dde4" />
      <path d="M9 13a2 2 0 0 1 2-2h35a2 2 0 0 1 2 2v40c0 2.8 2.2 5 5 5H14a5 5 0 0 1-5-5z" fill="#f2f4f6" />
      <path d="M44 11h2a2 2 0 0 1 2 2v40c0 2.8 2.2 5 5 5h-5a4 4 0 0 1-4-4z" fill="#e2e7ec" />
      <rect x={14} y={16} width={28} height={6} rx={1.5} fill="#4877af" />
      <rect x={14} y={26} width={12} height={10} rx={1.5} fill="#f1a7a5" />
      <path d="M29.5 27h12.5M29.5 31h12.5M29.5 35h9M14 41h28M14 45h28M14 49h20" stroke="#b7c2cc" strokeWidth={2} {...L} />
    </>
  ),
  carton_box: (
    <>
      <Ground w={23} />
      <path d="M8 26l24-10l24 10v24L32 60L8 50z" fill="#e6c9a6" />
      <path d="M32 36l24-10v24L32 60z" fill="#d2ad87" />
      <path d="M8 26l24 10l24-10" stroke="#c99f78" strokeWidth={1.4} {...L} />
      <path d="M8 26l-4 7l24 10l4-7z" fill="#f0d9b8" />
      <path d="M56 26l4 7l-24 10l-4-7z" fill="#c99f78" />
      <path d="M20 21l24 10v7" stroke="#cfa77a" strokeWidth={4} fill="none" />
      <path d="M12 39l10 4M12 43.5l6 2.4" stroke="#c99f78" strokeWidth={1.6} {...L} />
      <path d="M42 46.5l3.5-1.5M47.5 44l3.5-1.5" stroke="#b89068" strokeWidth={1.6} {...L} />
    </>
  ),
  notebook: (
    <>
      <Ground w={19} />
      <rect x={18} y={8} width={34} height={50} rx={4} fill="#ffffff" />
      <rect x={13} y={6} width={37} height={51} rx={4} fill="#9ccc8a" />
      <path d="M43 6h3a4 4 0 0 1 4 4v43a4 4 0 0 1-4 4h-3z" fill="#86bd6c" />
      <rect x={13} y={6} width={9} height={51} rx={3.5} fill="#669f50" />
      <path d="M17.5 11v41" stroke="#86bd6c" strokeWidth={1.4} strokeDasharray="2 3" {...L} />
      <rect x={27} y={16} width={17} height={11} rx={2.5} fill="#fffff3" />
      <path d="M30 20h11M30 23.5h7" stroke="#cfe5b4" strokeWidth={1.6} {...L} />
      <rect x={38} y={4} width={5} height={14} fill="#dd7b7c" />
      <path d="M38 18l2.5-2.5L43 18z" fill="#9ccc8a" />
      <path d="M26.5 33v14" stroke={HI} strokeWidth={2.6} opacity={0.4} {...L} />
    </>
  ),
  tissue: (
    <>
      <Ground w={20} />
      <path d="M14 38c-4-8 2-18 10-18c2-8 14-10 18-2c8-2 14 6 10 14c6 4 2 16-6 14c-2 6-14 8-18 2c-8 4-18-2-14-10z" fill="#e8eff4" />
      <path d="M52 32c6 4 2 16-6 14c-2 6-14 8-18 2c6 0 12-3 13-7c6 1 10-4 11-9z" fill="#d1dee7" />
      <path d="M24 20c3 1 4 3 4 5M42 18c-1 2-1 4 0 6M18 33c3-1 6 0 8 2" stroke="#bccbd7" strokeWidth={1.8} {...L} />
      <path d="M27 33c4 2 8 0 10 4M31 44c4-2 8 0 10-2" stroke="#a9bccb" strokeWidth={2} {...L} />
      <circle cx={41} cy={30} r={3} fill="#c3d2dc" />
      <path d="M17 31c1-3 3-5 5-6" stroke={HI} strokeWidth={2.4} opacity={0.9} {...L} />
    </>
  ),
  broken_bowl: (
    <>
      <Ground w={21} />
      <path d="M6 27h52c0 16-12 26-26 26S6 43 6 27z" fill="#c3e2ee" />
      <path d="M44 27h14c0 16-12 26-26 26c10-3 17-11 17-23z" fill="#a8d4e6" />
      <rect x={6} y={25} width={52} height={4} rx={2} fill="#dcecf3" />
      <path d="M9.5 35h45" stroke="#4877af" strokeWidth={2.6} opacity={0.55} />
      <path d="M12 39.5c4 1 6-1 9 0s5 1 7 0" stroke="#dd7b7c" strokeWidth={2} opacity={0.75} {...L} />
      <path d="M36 27l-5 8l6 5l-5 13" stroke="#fffff3" strokeWidth={2.6} {...L} />
      <path d="M43 10l9-2.5l2.5 7.5l-8 3z" fill="#c3e2ee" />
      <path d="M50 8.5l2-.5l2.5 7.5l-2 .8z" fill="#a8d4e6" />
      <path d="M47.5 21l4-1l1 3.5l-4 1z" fill="#a8d4e6" />
      <path d="M12 30c1 4 3 7 5 9" stroke={HI} strokeWidth={2.4} opacity={0.8} {...L} />
    </>
  ),
  dish_soap: (
    <>
      <Ground w={13} />
      <rect x={27.5} y={3} width={9} height={9} rx={2.2} fill="#669f50" />
      <path d="M31 3v-.5" stroke="#669f50" strokeWidth={2} {...L} />
      <path d="M25 12h14l3 6v38a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V18z" fill="#d6ecc6" />
      <path d="M35 12h4l3 6v38a4 4 0 0 1-4 4h-4c2 0 3-2 3-4V18z" fill="#bcdda6" />
      <path d="M22 18h20v4H22z" fill="#bcdda6" opacity={0.7} />
      <rect x={24} y={29} width={16} height={18} rx={3.5} fill="#ffffff" />
      <circle cx={29.5} cy={35.5} r={3} fill="#a8d4e6" />
      <circle cx={35} cy={40} r={2.2} fill="#cfe8ef" />
      <circle cx={30} cy={42} r={1.5} fill="#cfe8ef" />
      <path d="M25.5 51v3.5" stroke={HI} strokeWidth={2.8} opacity={0.85} {...L} />
      <path d="M25.5 21.5v3" stroke={HI} strokeWidth={2.8} opacity={0.85} {...L} />
    </>
  ),
  milk_can: (
    <>
      <Ground w={20} />
      <rect x={13} y={10} width={38} height={8} rx={3} fill="#c4ced8" />
      <rect x={41} y={10} width={10} height={8} rx={2.5} fill="#a9b6c3" />
      <path d="M20 14h24" stroke="#e6ebef" strokeWidth={1.4} {...L} />
      <rect x={14} y={16} width={36} height={42} rx={4} fill="#e6ebef" />
      <path d="M41 16h5a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4h-5z" fill="#c9d2da" />
      <rect x={14} y={26} width={36} height={22} fill="#a8d4e6" />
      <rect x={41} y={26} width={9} height={22} fill="#86b9d1" />
      <circle cx={31} cy={37} r={7} fill="#fffff3" />
      <path d="M27.5 39c0-3 1.5-5 3.5-6c2 1 3.5 3 3.5 6a3.5 3.5 0 0 1-7 0z" fill="#a8d4e6" />
      <path d="M18.5 21v32" stroke={HI} strokeWidth={3} opacity={0.65} {...L} />
    </>
  ),
  glass_bottle: (
    <>
      <Ground w={13} />
      <rect x={27.5} y={2.5} width={9} height={6} rx={1.8} fill="#dd7b7c" />
      <rect x={33} y={2.5} width={3.5} height={6} rx={1.2} fill="#c9686a" />
      <path d="M28 8h8v12c4 4 6 8 6 13v23a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V33c0-5 2-9 6-13z" fill="#a9dcc3" />
      <path d="M33 8h3v12c4 4 6 8 6 13v23a4 4 0 0 1-4 4h-4c2.4 0 4-2 4-4V33c0-5-2-9-5-13z" fill="#86c7a8" />
      <rect x={22} y={37} width={20} height={12} fill="#fbeed3" />
      <rect x={36} y={37} width={6} height={12} fill="#f2dcb2" />
      <circle cx={29} cy={43} r={3} fill="#8fbf7a" />
      <path d="M26 26c-1 2-1.5 4-1.5 6M25 52v3" stroke={HI} strokeWidth={2.8} opacity={0.85} {...L} />
    </>
  ),
  magazine: (
    <>
      <Ground w={20} />
      <rect x={18} y={10} width={34} height={47} rx={3} fill="#f6c6d4" />
      <rect x={12} y={6} width={35} height={47} rx={3} fill="#f2f4f6" />
      <path d="M42 6h2a3 3 0 0 1 3 3v41a3 3 0 0 1-3 3h-2z" fill="#e2e7ec" />
      <rect x={16} y={10} width={27} height={19} rx={2.5} fill="#f0a062" />
      <path d="M16 24l7-6l5 4l6-6l9 8v3a2.5 2.5 0 0 1-2.5 2.5h-22A2.5 2.5 0 0 1 16 27z" fill="#dc7c42" />
      <circle cx={36} cy={15.5} r={3.4} fill="#fbeed3" />
      <path d="M16 34.5h21M16 40h26M16 45.5h16" stroke="#b7c2cc" strokeWidth={2} {...L} />
    </>
  ),
  paper_bag: (
    <>
      <Ground w={22} />
      <path d="M24 21v-5a8 8 0 0 1 16 0v5" stroke="#b89068" strokeWidth={3} {...L} />
      <path d="M14 20h36l3 38H11z" fill="#e6c9a6" />
      <path d="M38 20h12l3 38H40z" fill="#d2ad87" />
      <path d="M14 20l3 6h23l-2-6" fill="#d2ad87" />
      <path d="M11 58l3-38" stroke="#f0d9b8" strokeWidth={2} {...L} />
      <circle cx={25} cy={41} r={6} fill="#9ccc8a" />
      <path d="M25 47v-9M25 41.5l3-3" stroke="#669f50" strokeWidth={1.6} {...L} />
    </>
  ),
  used_mask: (
    <>
      <Ground w={20} />
      <path d="M14 25c-8-2-10 15-1 15M50 25c8-2 10 15 1 15" stroke="#a9bccb" strokeWidth={2.4} {...L} />
      <path d="M14 22c10-4 26-4 36 0v18c-4 8-12 10-18 10s-14-2-18-10z" fill="#d3e3ec" />
      <path d="M40 21v21c-2 5-5 7-8 8c6 0 14-2 18-10V22c-3-.8-6.5-1.2-10-1z" fill="#bcd2df" />
      <path d="M14 22c10-4 26-4 36 0" stroke="#e8f0f5" strokeWidth={2.4} {...L} />
      <path d="M17 30h30M18 36.5h28" stroke="#a9bccb" strokeWidth={1.8} {...L} />
      <circle cx={25} cy={44} r={2.2} fill="#c9b49a" opacity={0.6} />
      <circle cx={37} cy={27} r={1.6} fill="#c9b49a" opacity={0.6} />
    </>
  ),
  milk_jug: (
    <>
      <Ground w={16} />
      <rect x={26} y={5} width={12} height={7} rx={2} fill="#4877af" />
      <path d="M27 12h10v5c7 3 10 8 10 14v25a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V31c0-6 3-11 10-14z" fill="#fbfcfd" />
      <path d="M36 12h1v5c7 3 10 8 10 14v25a4 4 0 0 1-4 4h-5c3 0 4-2 4-4V31c0-6-1-11-6-14z" fill="#dfe7ee" />
      <path d="M39 24c5 1 6 5 6 9s-2 7-6 7" stroke="#c4d2de" strokeWidth={3} {...L} />
      <rect x={17} y={41} width={25} height={12} fill="#a8d4e6" />
      <path d="M22 47h12" stroke={HI} strokeWidth={2.4} {...L} />
    </>
  ),
  lunch_box: (
    <>
      <Ground w={24} />
      <path d="M8 30h48l-4 24a4 4 0 0 1-4 3H16a4 4 0 0 1-4-3z" fill="#f4e3c0" />
      <path d="M46 30h10l-4 24a4 4 0 0 1-4 3h-6c2 0 3-1 3-3z" fill="#e3cd9f" />
      <rect x={5} y={25} width={54} height={7} rx={3} fill="#fbeed3" />
      <path d="M12 25l5-14h36l3 14z" fill="#d6ecf4" opacity={0.85} />
      <path d="M19 15h28" stroke={HI} strokeWidth={2.4} {...L} />
      <path d="M32 33v22" stroke="#e3cd9f" strokeWidth={1.8} />
    </>
  ),
  toy_bucket: (
    <>
      <Ground w={20} />
      <path d="M13 22c0-20 38-20 38 0" stroke="#c4ced8" strokeWidth={2.8} {...L} />
      <path d="M11 22h42l-5 34a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#8fb8e6" />
      <path d="M43 22h10l-5 34a4 4 0 0 1-4 4h-6c2 0 3-2 3-4z" fill="#6f9dd2" />
      <rect x={9} y={19} width={46} height={7} rx={3.5} fill="#b5d2f1" />
      <path d="M19 32l2 18" stroke={HI} strokeWidth={3} opacity={0.6} {...L} />
    </>
  ),
  cookie_tin: (
    <>
      <Ground w={24} />
      <rect x={8} y={25} width={48} height={33} rx={5} fill="#dd7b7c" />
      <path d="M46 25h5a5 5 0 0 1 5 5v23a5 5 0 0 1-5 5h-5z" fill="#c76567" />
      <rect x={6} y={17} width={52} height={11} rx={4} fill="#ed9a94" />
      <path d="M12 21h30" stroke={HI} strokeWidth={2} opacity={0.7} {...L} />
      <circle cx={31} cy={43} r={9.5} fill="#fbeed3" />
      <circle cx={31} cy={43} r={6.5} fill="#d9a970" />
      <path d="M28 41h0M33 40h0M30.5 45.5h0M34.5 45h0" stroke="#8a6242" strokeWidth={2.4} {...L} />
    </>
  ),
  foil_tray: (
    <>
      <Ground w={24} />
      <path d="M9 28h46l-7 24a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3z" fill="#d6dde4" />
      <path d="M44 28h11l-7 24a4 4 0 0 1-4 3h-6c2 0 3-1 4-3z" fill="#b7c2cc" />
      <path d="M4 26q3-4 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t8 0v4H4z" fill="#eef2f5" />
      <path d="M18 34l4 16M27 34l2 16M37 34l-2 16M46 34l-4 16" stroke="#a9b6c3" strokeWidth={1.8} {...L} />
    </>
  ),
  coffee_can: (
    <>
      <Ground w={15} />
      <rect x={18} y={9} width={28} height={50} rx={4} fill="#8a6242" />
      <path d="M38 9h4a4 4 0 0 1 4 4v42a4 4 0 0 1-4 4h-4z" fill="#6f4d33" />
      <ellipse cx={32} cy={11} rx={14} ry={3.4} fill="#dfe5ea" />
      <path d="M29 11h6" stroke="#a9b6c3" strokeWidth={2} {...L} />
      <rect x={18} y={24} width={28} height={20} fill="#fbeed3" />
      <ellipse cx={32} cy={34} rx={5} ry={7} fill="#8a6242" transform="rotate(24 32 34)" />
      <path d="M34 28c-3 4 0 7-4 12" stroke="#fbeed3" strokeWidth={1.6} {...L} />
      <path d="M22 17v3M22 49v4" stroke={HI} strokeWidth={2.6} opacity={0.6} {...L} />
    </>
  ),
  honey_jar: (
    <>
      <Ground w={18} />
      <rect x={18} y={7} width={28} height={10} rx={3} fill="#f4d949" />
      <rect x={38} y={7} width={8} height={10} rx={2.5} fill="#dcbf34" />
      <path d="M15 28c0-7 4-11 9-11h16c5 0 9 4 9 11v23a8 8 0 0 1-8 8H23a8 8 0 0 1-8-8z" fill="#fbe9b8" />
      <path d="M18 31h28v20a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z" fill="#eeb04a" />
      <path d="M39 31h7v20a5 5 0 0 1-5 5h-4c2 0 2-2 2-5z" fill="#d99532" />
      <path d="M32 35l7 4v8l-7 4l-7-4v-8z" fill="#fff8e4" />
      <path d="M20 22v4" stroke={HI} strokeWidth={3} opacity={0.9} {...L} />
    </>
  ),
  vinegar_bottle: (
    <>
      <Ground w={12} />
      <rect x={27.5} y={2.5} width={9} height={8} rx={2} fill="#303c44" />
      <path d="M28.5 10h7v13c5 3 7 6 7 11v22a4 4 0 0 1-4 4h-13a4 4 0 0 1-4-4V34c0-5 2-8 7-11z" fill="#cfe5c4" />
      <path d="M33 10h2.500v13c5 3 7 6 7 11v22a4 4 0 0 1-4 4h-4c2 0 3-2 3-4V34c0-5-1-8-4.500-11z" fill="#aacb9b" />
      <rect x={21.5} y={36} width={21} height={15} fill="#fffff3" />
      <path d="M26 41h12M26 45.500h8" stroke="#dd7b7c" strokeWidth={2.2} {...L} />
      <path d="M25.500 29v4" stroke={HI} strokeWidth={2.6} opacity={0.85} {...L} />
    </>
  ),
  envelope: (
    <>
      <Ground w={23} />
      <rect x={7} y={17} width={50} height={37} rx={4} fill="#fdf6e6" />
      <path d="M8 19l24 20l24-20" stroke="#dcc8a4" strokeWidth={2.4} {...L} />
      <path d="M8 52l17-17M56 52L39 35" stroke="#eadabb" strokeWidth={2} {...L} />
      <rect x={43} y={41} width={9} height={9} rx={1.500} fill="#dd7b7c" />
      <path d="M12 46h12M12 50h8" stroke="#b7c2cc" strokeWidth={2} {...L} />
    </>
  ),
  calendar: (
    <>
      <Ground w={21} />
      <rect x={11} y={11} width={42} height={47} rx={4} fill="#ffffff" />
      <path d="M46 11h3a4 4 0 0 1 4 4v39a4 4 0 0 1-4 4h-3z" fill="#e2e7ec" />
      <path d="M11 15a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v11H11z" fill="#dd7b7c" />
      <path d="M20 6v9M32 6v9M44 6v9" stroke="#8fa0ae" strokeWidth={2.800} {...L} />
      <path d="M18 34h0M27 34h0M36 34h0M45 34h0M18 42h0M27 42h0M45 42h0M18 50h0M27 50h0M36 50h0" stroke="#b7c2cc" strokeWidth={4.600} {...L} />
      <circle cx={36} cy={42} r={4.200} fill="#f4d949" />
    </>
  ),
  egg_tray: (
    <>
      <Ground w={25} />
      <path d="M5 38h54l-4 15a4 4 0 0 1-4 3H13a4 4 0 0 1-4-3z" fill="#c9b9a4" />
      <path d="M47 38h12l-4 15a4 4 0 0 1-4 3h-7z" fill="#b3a28b" />
      <ellipse cx={17} cy={33} rx={7} ry={9} fill="#f6e2c8" />
      <ellipse cx={32} cy={33} rx={7} ry={9} fill="#fbf1e2" />
      <ellipse cx={47} cy={33} rx={7} ry={9} fill="#f0d3b2" />
      <path d="M4 38q6.500 9 13 0q7.500 9 15 0q7.500 9 15 0q6.500 9 13 0v3H4z" fill="#ddcfbc" />
    </>
  ),
  paper_tube: (
    <>
      <Ground w={20} />
      <path d="M17 14v38c0 4 7 7 15 7s15-3 15-7V14z" fill="#d9bd98" />
      <path d="M39 14h8v38c0 3-4 5.500-9 6.500c1-2 1-4 1-6.500z" fill="#c4a47c" />
      <ellipse cx={32} cy={14} rx={15} ry={6.500} fill="#eddabd" />
      <ellipse cx={32} cy={14} rx={10.500} ry={4.200} fill="#a98a64" />
      <path d="M17 30l22-11M17 46l30-16M27 57l20-11" stroke="#c4a47c" strokeWidth={1.800} {...L} />
    </>
  ),
  chopsticks: (
    <>
      <Ground w={20} />
      <path d="M15 8l26 48M24 6l22 49" stroke="#dcb884" strokeWidth={4} {...L} />
      <path d="M34 43l7 13M40.500 42l5.500 13" stroke="#b98e58" strokeWidth={4} {...L} />
      <path d="M9 22l22-10l9 17l-22 10z" fill="#f6f1e6" />
      <path d="M31 12l9 17l-5 2.300l-9-17z" fill="#dfd6c3" />
      <path d="M17 26l8-3.600" stroke="#dd7b7c" strokeWidth={2.400} {...L} />
    </>
  ),
  diaper: (
    <>
      <Ground w={21} />
      <path d="M7 17h50v15c-9 1-13 9-14 21q-11 7-22 0c-1-12-5-20-14-21z" fill="#fbfcfd" />
      <path d="M46 17h11v15c-9 1-13 9-14 21q-3 2-6 2.700c1-14 5-23 9-24z" fill="#dfe7ee" />
      <path d="M7 22h9v6H7zM48 22h9v6h-9z" fill="#a8d4e6" />
      <path d="M22 17q10 7 20 0" stroke="#c4d2de" strokeWidth={2.200} {...L} />
      <path d="M26 34c3 3 9 3 12 0M27 42c3 2 7 2 10 0" stroke="#d9c8a6" strokeWidth={2.400} {...L} />
    </>
  ),
  toothbrush: (
    <>
      <Ground w={18} />
      <path d="M14 56L40 22" stroke="#6fb7a4" strokeWidth={7} {...L} />
      <path d="M18 55L42 23" stroke="#549a88" strokeWidth={2.400} {...L} />
      <path d="M39 24l9-12" stroke="#6fb7a4" strokeWidth={5} {...L} />
      <path d="M35 14l9-9l3 2.500l-8 11z" fill="#ffffff" />
      <path d="M36 15.500l-3-4M39 12.500l-4-4M42 9l-3.500-4.500M38.500 18l-3-2" stroke="#a8d4e6" strokeWidth={2.400} {...L} />
    </>
  ),
  mirror: (
    <>
      <Ground w={16} />
      <path d="M29 42h6v15a3 3 0 0 1-6 0z" fill="#c9686a" />
      <circle cx={32} cy={24} r={20} fill="#dd7b7c" />
      <circle cx={32} cy={24} r={15.500} fill="#d3e8f1" />
      <path d="M32 8.500a15.500 15.500 0 0 1 9 28L34 26z" fill="#b7d6e4" />
      <path d="M36 9.500l-4 13l9 5l-6 11M32 22.500L18 28" stroke="#ffffff" strokeWidth={2} {...L} />
      <path d="M22 16l4-4" stroke={HI} strokeWidth={2.600} {...L} />
    </>
  ),
  greasy_box: (
    <>
      <Ground w={25} />
      <path d="M6 34L12 8h40l6 26z" fill="#eed8b4" />
      <path d="M11 30l4-18h34l4 18z" fill="#f7e8cc" />
      <path d="M4 34h56v17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#e0c394" />
      <path d="M50 34h10v17a4 4 0 0 1-4 4h-6z" fill="#cba974" />
      <path d="M22 17c4-3 9 0 8 4s-8 5-10 2s-1-4 2-6zM38 20c3-1 6 1 5 4s-6 3-7 1s0-4 2-5z" fill="#cf9a4e" opacity={0.700} />
      <circle cx={22} cy={45} r={4} fill="#c08a43" opacity={0.600} />
      <circle cx={35} cy={42} r={2.600} fill="#c08a43" opacity={0.600} />
    </>
  ),
  receipt: (
    <>
      <Ground w={16} />
      <path d="M17 5h30v52l-5-4l-5 4l-5-4l-5 4l-5-4l-5 4z" fill="#ffffff" />
      <path d="M41 5h6v52l-5-4l-1 .800z" fill="#e2e7ec" />
      <path d="M23 13h18" stroke="#dd7b7c" strokeWidth={3.200} {...L} />
      <path d="M23 21h11M23 27h9M23 33h11M39 21h2M39 27h2M39 33h2" stroke="#b7c2cc" strokeWidth={2} {...L} />
      <path d="M23 40v7M26 40v7M29.500 40v7M32 40v7M36 40v7M39 40v7" stroke="#303c44" strokeWidth={1.500} />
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

const MARK = { stroke: "#ffffff", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

const BIN_MARK: Record<BinId, ReactNode> = {
  paper: (
    <>
      <path d="M25 24h11l4 4v14H25z" {...MARK} />
      <path d="M29 31h7M29 36h6" {...MARK} strokeWidth={2.2} />
    </>
  ),
  plastic: <path d="M29.5 22h5v4c3 2 4 4 4 7v11h-13V33c0-3 1-5 4-7z" {...MARK} />,
  metal: (
    <>
      <rect x={25} y={23} width={14} height={21} rx={2.5} {...MARK} />
      <path d="M25 28h14" {...MARK} strokeWidth={2.2} />
    </>
  ),
  glass: <path d="M30.5 21h3v6c3 1 5 3 5 7v10h-13V34c0-4 2-6 5-7z" {...MARK} />,
  trash: <path d="M25.5 26.5l13 13M38.5 26.5l-13 13" {...MARK} />,
};

/** A flat bin in its own color with a mark for what goes in it. */
export function BinArt({ id, className }: { id: BinId; className?: string }) {
  const fill = { fill: `var(--bin-${id})` };
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx={32} cy={60.5} rx={18} ry={2.2} fill="#3f5060" opacity={0.12} />
      {/* Body, with its right side and rim in a darker tone of the bin's own colour. */}
      <path d="M14 17h36l-3 40a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" style={fill} />
      <path d="M41 17h9l-3 40a3 3 0 0 1-3 3h-5c1.6 0 2.4-1.4 2.5-3z" fill="#000000" opacity={0.14} />
      <path d="M14.4 17h35.2l-.3 4H14.7z" fill="#000000" opacity={0.18} />
      <path d="M19 26l1.6 26" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" opacity={0.28} />
      {/* Lid and handle. */}
      <rect x={26} y={4} width={12} height={6} rx={3} style={fill} />
      <rect x={26} y={4} width={12} height={6} rx={3} fill="#000000" opacity={0.22} />
      <rect x={10} y={9} width={44} height={9} rx={4.5} style={fill} />
      <rect x={10} y={9} width={44} height={9} rx={4.5} fill="#000000" opacity={0.1} />
      <path d="M44 9h5.5a4.5 4.5 0 0 1 0 9H44z" fill="#000000" opacity={0.1} />
      <path d="M14.5 12.5h14" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.35} />
      {/* Soft round badge behind the mark. */}
      <circle cx={32} cy={33.5} r={12.5} fill="#ffffff" opacity={0.18} />
      {BIN_MARK[id]}
    </svg>
  );
}
