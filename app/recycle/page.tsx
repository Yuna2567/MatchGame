import type { Metadata } from "next";
import RecycleGame from "../components/RecycleGame";

const title = "環保小達人";
const description = "東西要丟哪一桶？60 秒回收分類小遊戲。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "慈濟島", locale: "zh_TW", type: "website" },
};

export default function RecyclePage() {
  return <RecycleGame />;
}
