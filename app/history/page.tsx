import type { Metadata } from "next";
import { loadTareekhBookIndex } from "@/lib/history/tareekh-book.server";
import { TareekhOriginalPdfViewer } from "@/components/history/tareekh-book/TareekhOriginalPdfViewer";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Tareekh al-Khulafa | Islamic History",
  description: "Tareekh al-Khulafa — Islamic history of the caliphates.",
};

export default async function HistoryPage() {
  const index = await loadTareekhBookIndex();
  return (
    <div className="min-h-screen">
      <TareekhOriginalPdfViewer embedded hideChapterNav bookTitle={index.title} />
    </div>
  );
}
