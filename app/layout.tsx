import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { EasyModeClass } from "./components/EasyMode";
import "./globals.css";
import "./theme.css";
import "./handdrawn.css";
import "./games.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 粉圓 (jf-openhuninn, SIL OFL; licence in app/fonts) — the rounded face the 懶人包 uses.
// A subset of just the characters this site uses; rebuild it after adding new text.
const roundFont = localFont({
  src: "./fonts/huninn-subset.woff2",
  variable: "--font-round",
  display: "swap",
});

const title = "慈濟島";
const description = "在島上走一走，玩六個小遊戲：喜氣對對碰、福氣方塊、環保小達人、竹筒歲月、蔬食便當、物資打包。集章、換衣服，也和島上的人聊聊天。";

/** The live address, as Vercel knows it, so a renamed site needs no change here. */
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://tcisland.vercel.app";

// The preview image comes from app/opengraph-image.png. Each game page sets
// its own title and description.
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  openGraph: { title, description, siteName: title, locale: "zh_TW", type: "website" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} ${roundFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <EasyModeClass />
        {children}
      </body>
    </html>
  );
}
