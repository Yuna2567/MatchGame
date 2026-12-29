import type { Metadata } from "next";
import MatchGame from "../components/MatchGame";

const title = "喜氣對對碰";
const description = "三個一樣就消除！玩一局小遊戲，收下一句祝福。";

export const metadata: Metadata = {
  title,
  description,
  // Setting openGraph here replaces the layout's, image included, so the
  // challenge-link preview picture is named again.
  openGraph: {
    title,
    description,
    siteName: "新春小遊戲",
    locale: "zh_TW",
    type: "website",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "喜氣對對碰：三個一樣就消除，換你來挑戰！" }],
  },
};

export default function MatchPage() {
  return <MatchGame />;
}
