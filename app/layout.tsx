import type { Metadata, Viewport } from "next";
import { AppProviders } from "./providers";
import { fontArabic, fontSans, fontUrdu } from "@/lib/fonts";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Quran & Hadith Platform",
  description: "Explore Quran and Hadith with AI-powered assistance",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
(function() {
  var k = 'quran-hadees-theme';
  var s = typeof localStorage !== 'undefined' && localStorage.getItem(k);
  var d = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var t = s === 'dark' || s === 'light' ? s : (d ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', t === 'dark');
})();
`,
          }}
        />
      </head>
      <body className={`${fontSans.variable} ${fontArabic.variable} ${fontUrdu.variable} min-h-0 font-sans`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
