import { permanentRedirect } from "next/navigation";

// The Egypt page moved to /egypt (with live hotel search).
export default function Page() {
  permanentRedirect("/egypt");
}
