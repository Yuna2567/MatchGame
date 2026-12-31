import type { Metadata } from "next";
import ReliefGame from "../components/ReliefGame";
import { PREVIEW_IMAGES } from "../lib/site";

const title = "物資打包";
const description = "照著清單把物資裝進箱子，60 秒能打包幾箱？";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "慈濟島", locale: "zh_TW", type: "website", images: PREVIEW_IMAGES },
};

export default function ReliefPage() {
  return <ReliefGame />;
}
