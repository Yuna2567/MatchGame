import type { Metadata } from "next";
import BlockGame from "../components/BlockGame";

const title = "福氣方塊";
const description = "方塊排滿一整行就消除！玩一局小遊戲，收下一句祝福。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "新春小遊戲", locale: "zh_TW", type: "website" },
};

export default function BlocksPage() {
  return <BlockGame />;
}
