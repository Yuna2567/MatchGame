import type { Metadata } from "next";
import MatchGame from "../components/MatchGame";

const title = "喜氣對對碰";
const description = "慈濟島上的靜思書軒，三個一樣就消除。玩一局，收下一句祝福。";

export const metadata: Metadata = {
  title,
  description,
  // Setting openGraph here replaces the layout's, image included, so the
  // challenge-link preview picture is named again.
  openGraph: {
    title,
    description,
    siteName: "慈濟島",
    locale: "zh_TW",
    type: "website",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "慈濟島：靜思精舍、靜思堂和長照據點，幾位朋友在島上散步" }],
  },
};

export default function MatchPage() {
  return <MatchGame />;
}
