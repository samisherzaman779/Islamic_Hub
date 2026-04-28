import { Amiri, Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from "next/font/google";

export const fontArabic = Amiri({
  weight: ["400", "700"],
  subsets: ["arabic", "latin"],
  variable: "--font-arabic",
  display: "swap",
});

export const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

/** Urdu body text (Tareekh reader, bilingual blocks). */
export const fontUrdu = Noto_Nastaliq_Urdu({
  weight: "400",
  subsets: ["latin", "arabic"],
  variable: "--font-urdu",
  display: "swap",
});
