import type { Metadata } from "next";
import BambooGame from "../components/BambooGame";

const title = "竹筒歲月";
const description = "左右移動竹筒，接住掉下來的錢幣。45 秒能存多少？";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "慈濟島", locale: "zh_TW", type: "website" },
};

export default function BambooPage() {
  return <BambooGame />;
}
