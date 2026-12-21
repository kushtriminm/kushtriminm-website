import { permanentRedirect } from "next/navigation";

// The Egypt page moved to /egypt (charter packages with live prices).
export default function Page() {
  permanentRedirect("/egypt");
}
