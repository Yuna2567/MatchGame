import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "喜氣對對碰";
const description = "三個一樣就消除！玩一局小遊戲，收下一句祝福。";

// The preview image comes from app/opengraph-image.png.
export const metadata: Metadata = {
  metadataBase: new URL("https://matchgame-five.vercel.app"),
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
