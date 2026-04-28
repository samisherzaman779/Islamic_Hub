import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getHistoryById, loadHistoryRawEntries } from "@/lib/history/load-entries";
import { toReaderPath } from "@/lib/history/book-manifest";
import { getFirstReadableIdForSourceEntry } from "@/lib/history/book-manifest.server";

type Props = { params: Promise<{ id: string }> };

export const revalidate = 3600;

export async function generateStaticParams() {
  const all = await loadHistoryRawEntries();
  return all.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const e = await getHistoryById(id);
  if (!e) return { title: "History" };
  return {
    title: `${e.name} | Islamic History`,
    description: e.summary_en?.slice(0, 160) ?? e.summary_urdu?.slice(0, 160) ?? "Historical entry",
  };
}

/**
 * Legacy figure URLs forward into the book reader (first section for this figure).
 */
export default async function HistoryDetailPage({ params }: Props) {
  const { id } = await params;
  const entry = await getHistoryById(id);
  if (!entry) notFound();
  const nodeId = await getFirstReadableIdForSourceEntry(id);
  if (nodeId) {
    redirect(toReaderPath(nodeId));
  }
  notFound();
}
