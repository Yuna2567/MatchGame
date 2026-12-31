import type { Metadata } from "next";
import RecycleGame from "../components/RecycleGame";
import { PREVIEW_IMAGES } from "../lib/site";

const title = "環保小達人";
const description = "東西要丟哪一桶？60 秒回收分類小遊戲。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "慈濟島", locale: "zh_TW", type: "website", images: PREVIEW_IMAGES },
};

export default function RecyclePage() {
  return <RecycleGame />;
}
