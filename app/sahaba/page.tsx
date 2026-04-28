import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { SahabaDirectory } from "@/components/sahaba/SahabaDirectory";
import { getAllSahaba } from "@/lib/data/sahaba";
import { PROPHET_MUHAMMAD_EN } from "@/lib/islamic/salawat";

export const metadata: Metadata = {
  title: "Sahaba Karam | Quran & Hadith Platform",
  description: `Explore the lives of the Companions of ${PROPHET_MUHAMMAD_EN}. Learn about the Khulafa Rashideen, Ashra Mubashra, and major hadith narrators.`,
  openGraph: {
    title: "Sahaba Karam | Quran & Hadith Platform",
    description:
      "Discover the companions of the Prophet—their biographies, battles, and contributions to Islam.",
  },
};

export default async function SahabaPage() {
  const sahaba = await getAllSahaba();

  return (
    <Container
      maxWidth="2xl"
      className="py-6 sm:py-8 lg:py-10 min-w-0 overflow-x-hidden"
    >
      {/* Hero */}
      <div className="mb-8 sm:mb-10">
        <h1
          className="font-arabic text-2xl font-bold sm:text-3xl lg:text-4xl break-words"
          dir="rtl"
        >
          الصحابة الكرام
        </h1>
        <h2 className="mt-2 text-xl font-bold sm:text-2xl text-foreground break-words">
          Sahaba Karam (Companions of the Prophet)
        </h2>
        <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
          The companions of {PROPHET_MUHAMMAD_EN} were the first generation of Muslims who witnessed
          revelation, supported the message, and transmitted it to the world. Explore their lives,
          sacrifices, and enduring legacy.
        </p>
      </div>

      <SahabaDirectory sahaba={sahaba} />
    </Container>
  );
}
