import type { Metadata } from "next";
import MatchGame from "../components/MatchGame";
import { PREVIEW_IMAGES } from "../lib/site";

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
    images: PREVIEW_IMAGES,
  },
};

export default function MatchPage() {
  return <MatchGame />;
}
