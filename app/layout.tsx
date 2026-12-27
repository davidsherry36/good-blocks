import type { Metadata, Viewport } from "next";
import { DM_Sans, EB_Garamond } from "next/font/google";
import { AppearanceSync } from "@/components/AppearanceSync";
import { APPEARANCE_BOOT_SCRIPT, THEME_DARK, THEME_LIGHT } from "@/lib/appearance";
import { APPLE_TOUCH_ICON_DATA_URI, FAVICON_32_DATA_URI } from "@/lib/inline-icons";
import "./globals.css";

const sans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

const serif = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Good Blocks",
  description: "Time blocking for life.",
  applicationName: "Good Blocks",
  manifest: "/manifest.webmanifest?v=3",
  appleWebApp: {
    capable: true,
    title: "Good Blocks",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: FAVICON_32_DATA_URI, sizes: "32x32", type: "image/png" },
      { url: "/favicon-32x32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico?v=3", sizes: "16x16 32x32" },
    ],
    shortcut: "/favicon.ico?v=3",
    apple: [{ url: APPLE_TOUCH_ICON_DATA_URI, sizes: "180x180" }],
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_DARK },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
        <link rel="apple-touch-icon" sizes="180x180" href={APPLE_TOUCH_ICON_DATA_URI} />
        <link rel="apple-touch-icon-precomposed" sizes="180x180" href={APPLE_TOUCH_ICON_DATA_URI} />
        <link rel="icon" type="image/png" href={FAVICON_32_DATA_URI} />
      </head>
      <body>
        <AppearanceSync />
        {children}
      </body>
    </html>
  );
}
