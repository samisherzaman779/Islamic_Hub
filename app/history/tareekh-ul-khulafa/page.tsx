import { redirect } from "next/navigation";

/** Chapter list + PDF viewer live on `/history`; keep this route for old bookmarks. */
export default function TareekhBookIndexRedirectPage() {
  redirect("/history");
}
