// The "app file" of one voucher: when the phone adds it to the home screen, the icon opens this voucher.
const CODE = /^G-[A-Z0-9]{12}$/i;

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = decodeURIComponent(code).trim().toUpperCase();
  if (!CODE.test(clean)) return new Response("Not found", { status: 404 });

  const manifest = {
    name: "Voucher Kushtrimi NM",
    short_name: "Voucher",
    description: "Voucher dhuratë nga Kushtrimi NM Worldwide",
    id: `/gift/${clean}`,
    start_url: `/gift/${clean}`,
    scope: "/gift/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/klubi-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/klubi-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };

  return new Response(JSON.stringify(manifest), {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=3600",
      "X-Robots-Tag": "noindex",
    },
  });
}
