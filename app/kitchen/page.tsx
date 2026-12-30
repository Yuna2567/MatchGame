import type { Metadata } from "next";
import KitchenGame from "../components/KitchenGame";

const title = "蔬食便當";
const description = "照點單把蔬食便當裝好，60 秒內做越多越好。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "慈濟島", locale: "zh_TW", type: "website" },
};

export default function KitchenPage() {
  return <KitchenGame />;
}
