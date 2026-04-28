import { redirect } from "next/navigation";

/** Legacy chapter URLs pointed at structured JSON reader; book UI is the PDF on `/history`. */
export default function LegacyTareekhChapterRedirect() {
  redirect("/history");
}
