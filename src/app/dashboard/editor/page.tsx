import { redirect } from "next/navigation";

/** Kept for old links; the editor itself lives outside the dashboard chrome. */
export default function EditorEntry() {
  redirect("/edit");
}
