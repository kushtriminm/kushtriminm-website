import { redirect } from "next/navigation";

// The moment offers now live at the top of the Offers page.
export default function DealsPage() {
  redirect("/offers");
}
