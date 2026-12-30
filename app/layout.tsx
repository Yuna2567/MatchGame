import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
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
const description = "喜氣對對碰、福氣方塊、環保小達人，來慈濟島玩小遊戲。";

// The preview image comes from app/opengraph-image.png. Each game page sets
// its own title and description.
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
      className={`${geistSans.variable} ${geistMono.variable} ${roundFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
